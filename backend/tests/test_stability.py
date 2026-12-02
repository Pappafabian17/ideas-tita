import asyncio
import os
import time
from io import BytesIO
from pathlib import Path
from unittest.mock import AsyncMock, Mock
from uuid import uuid4

import pytest
from bson import ObjectId
from fastapi import HTTPException
from jose import jwt
from PIL import Image
from pymongo import MongoClient
from pymongo.errors import ConfigurationError, OperationFailure, ServerSelectionTimeoutError

from app import db
from app.bootstrap import create_admin
from app.config import BACKEND_DIR, get_settings
from app.images import MAX_BYTES, validate_image
from app.main import create_app
from app.migrate_uploads import copy_uploads
from app.security import create_access_token

PRODUCT = {'name': ' Budín de limón ', 'category': 'budin', 'price': 1200}


def image_bytes(format='PNG'):
    stream = BytesIO()
    Image.new('RGB', (12, 12), 'red').save(stream, format=format)
    return stream.getvalue()


def create(client, auth, **extra):
    result = client.post('/api/products/', json={**PRODUCT, **extra}, headers=auth)
    assert result.status_code == 200, result.text
    return result.json()


@pytest.mark.parametrize('secret', ['', 'NO HAY SECRET', 'CAMBIAR_POR_UN_SECRETO_ALEATORIO'])
def test_missing_secret(monkeypatch, secret):
    monkeypatch.setenv('JWT_SECRET', secret)
    with pytest.raises(RuntimeError, match='JWT_SECRET'):
        create_app()


def test_unavailable_db_has_safe_diagnostic(monkeypatch):
    monkeypatch.setenv('MONGO_URI', 'mongodb://private-user:private-password@127.0.0.1:1')
    with pytest.raises(RuntimeError) as error:
        asyncio.run(db.connect_db())
    assert 'MongoDB' in str(error.value)
    assert 'private-password' not in str(error.value)


@pytest.mark.parametrize('failure, detail', [
    (OperationFailure('bad auth: private-password', code=8000), 'rechazó la autenticación'),
    (ConfigurationError('DNS failure: private-password'), 'resolución DNS'),
    (ServerSelectionTimeoutError('private-password'), 'No se alcanzó el clúster'),
])
def test_atlas_startup_diagnostic_omits_driver_message(monkeypatch, failure, detail):
    connection = Mock()
    connection.admin.command = AsyncMock(side_effect=failure)
    monkeypatch.setattr(db, 'AsyncIOMotorClient', lambda *args, **kwargs: connection)
    with pytest.raises(RuntimeError, match=detail) as error:
        asyncio.run(db.connect_db())
    assert 'private-password' not in str(error.value)
    assert error.value.__suppress_context__
    connection.close.assert_called_once()


def test_upload_directory_is_independent_of_cwd(monkeypatch, tmp_path):
    monkeypatch.delenv('UPLOADS_DIR', raising=False)
    expected = get_settings().uploads_dir
    monkeypatch.chdir(tmp_path)
    assert get_settings().uploads_dir == expected == BACKEND_DIR / 'uploads'


def test_session_contract(client, auth):
    assert client.get('/api/auth/me', headers=auth).json() == {'username': 'tester'}
    assert client.get('/api/auth/me').status_code == 401
    for token in ['invalid', create_access_token('missing'),
                  jwt.encode({'sub': 'tester', 'exp': int(time.time()) - 10},
                             get_settings().secret, algorithm='HS256')]:
        assert client.get('/api/auth/me', headers={'Authorization': 'Bearer ' + token}).status_code == 401
    assert client.post('/api/auth/signup', json={'username': 'other', 'password': 'testing-password'}).status_code == 404
    assert client.post('/api/auth/login', data={'username': 'tester', 'password': 'wrong'}).status_code == 400


def test_bootstrap_concurrent_and_existing(client):
    async def run():
        database = db.get_db()
        await database.users.delete_many({})
        outcomes = await asyncio.gather(create_admin(database, 'first', 'testing-password'),
                                        create_admin(database, 'second', 'testing-password'), return_exceptions=True)
        assert sum(result is None for result in outcomes) == 1
        assert await database.users.count_documents({'role': 'admin'}) == 1
        previous = await database.users.find_one({})
        with pytest.raises(RuntimeError, match='ya existe'):
            await create_admin(database, 'third', 'another-password')
        assert await database.users.find_one({}) == previous
        await database.users.drop_index('single_admin')
        await database.users.insert_one({'username': 'legacy', 'role': 'admin', 'password': 'untouched'})
        with pytest.raises(RuntimeError, match='históricas'):
            await create_admin(database, 'third', 'another-password')
        assert await database.users.count_documents({'role': 'admin'}) == 2
    client.portal.call(run)


@pytest.mark.parametrize('invalid', [{'name': ''}, {'name': '   '}, {'price': -1},
                                    {'price': 'no'}, {'price': 'NaN'}, {'price': 'Infinity'}, {'price': True}])
def test_validation_no_writes(client, auth, invalid):
    product = create(client, auth)
    assert client.post('/api/products/', json={**PRODUCT, **invalid}, headers=auth).status_code == 422
    assert client.put('/api/products/' + product['id'], json={**PRODUCT, **invalid}, headers=auth).status_code == 422
    listed = client.get('/api/products/', headers=auth).json()
    assert len(listed) == 1 and listed[0]['price'] == 1200
    assert listed[0]['name'] == 'Budín de limón'


def test_zero_and_omitted_or_null_image(client, auth):
    product = create(client, auth, price=0, image_url='https://example.com/image.jpg')
    path = '/api/products/' + product['id']
    assert client.put(path, json=PRODUCT, headers=auth).json()['image_url'] == product['image_url']
    assert client.put(path, json={**PRODUCT, 'image_url': None}, headers=auth).json()['image_url'] is None


@pytest.mark.parametrize('format', ['PNG', 'JPEG', 'WEBP'])
@pytest.mark.parametrize('client', ['local', 'mongo'], indirect=True)
def test_upload_real_formats_and_external_replacement(client, auth, format):
    product = create(client, auth, image_url='https://example.com/external.jpg')
    data = image_bytes(format)
    result = client.post('/api/products/' + product['id'] + '/image',
                         files={'file': ('misleading.exe', data, 'application/octet-stream')}, headers=auth)
    assert result.status_code == 200, result.text
    assert result.json()['image_url'] is None
    public = client.get('/api/products/public').json()[0]
    assert 'image_path' not in public
    assert client.get(public['image_url']).content == data
    assert client.delete('/api/products/' + product['id'], headers=auth).status_code == 200
    assert client.get(public['image_url']).status_code == 404


@pytest.mark.parametrize('data,status', [(b'', 422), (b'not an image', 422), (b'GIF89a broken', 422),
                                       (b'x' * (MAX_BYTES + 1), 413)])
def test_bad_image_preserves_previous(client, auth, data, status):
    product = create(client, auth, image_url='https://example.com/previous.jpg')
    response = client.post('/api/products/' + product['id'] + '/image',
                           files={'file': ('fake.png', data, 'image/png')}, headers=auth)
    assert response.status_code == status
    assert client.get('/api/products/public').json()[0]['image_url'] == product['image_url']
    assert list(get_settings().uploads_dir.iterdir()) == []


def test_exact_limit_pixels_and_corrupt_images(client, auth):
    data = image_bytes()
    product = create(client, auth)
    path = '/api/products/' + product['id'] + '/image'
    exact = data + b'\0' * (MAX_BYTES - len(data))
    assert client.post(path, files={'file': ('limit.png', exact)}, headers=auth).status_code == 200
    with pytest.raises(HTTPException):
        validate_image(data[:24])
    output = BytesIO()
    Image.new('RGB', (5001, 5000)).save(output, format='PNG')
    with pytest.raises(HTTPException):
        validate_image(output.getvalue())


def test_missing_and_failed_storage_leave_no_new_files(client, auth, monkeypatch):
    directory = get_settings().uploads_dir
    response = client.post('/api/products/' + str(ObjectId()) + '/image',
                           files={'file': ('image.png', image_bytes())}, headers=auth)
    assert response.status_code == 404 and list(directory.iterdir()) == []
    product = create(client, auth, image_url='https://example.com/old.jpg')
    path = '/api/products/' + product['id'] + '/image'
    with monkeypatch.context() as patch:
        patch.setattr('app.images.os.replace', lambda *args: (_ for _ in ()).throw(OSError('disk')))
        with pytest.raises(OSError):
            client.post(path, files={'file': ('image.png', image_bytes())}, headers=auth)
    assert list(directory.iterdir()) == []
    with monkeypatch.context() as patch:
        patch.setattr('motor.motor_asyncio.AsyncIOMotorCollection.find_one_and_update',
                      AsyncMock(side_effect=OperationFailure('write failed')))
        assert client.post(path, files={'file': ('image.png', image_bytes())}, headers=auth).status_code == 503
    assert list(directory.iterdir()) == []
    assert client.get('/api/products/public').json()[0]['image_url'] == product['image_url']


def test_copy_collision_and_backup_restore(tmp_path):
    first, second, destination, backup = [tmp_path / part for part in ['one', 'two', 'uploads', 'backup']]
    first.mkdir()
    second.mkdir()
    (first / 'photo.png').write_bytes(image_bytes())
    (second / 'photo.png').write_bytes(b'collision')
    with pytest.raises(RuntimeError, match='Colisión'):
        copy_uploads([first, second], destination, backup)
    assert not destination.exists()
    (second / 'photo.png').unlink()
    assert copy_uploads([first, second], destination, backup) == 1
    assert (backup / 'uploads-0/photo.png').read_bytes() == (destination / 'photo.png').read_bytes()
    assert (first / 'photo.png').exists()


def test_persistence_across_app_restart(client, auth):
    product = create(client, auth)
    client.post('/api/products/' + product['id'] + '/image', files={'file': ('a.png', image_bytes())}, headers=auth)
    from fastapi.testclient import TestClient
    # Dos aplicaciones independientes usando la misma base y directorio.
    with TestClient(create_app()) as restarted:
        listed = restarted.get('/api/products/public').json()
        assert len(listed) == 1 and listed[0]['name'] == product['name']
        assert restarted.get(listed[0]['image_url']).status_code == 200


def test_backup_data_restore_in_separate_database(client, auth, tmp_path):
    from bson.json_util import dumps, loads
    from shutil import copy2
    product = create(client, auth)
    client.post('/api/products/' + product['id'] + '/image', files={'file': ('a.png', image_bytes())}, headers=auth)
    name = 'ideastita_test_restore_' + uuid4().hex
    source = get_settings()
    restored_files = tmp_path / 'restored'
    restored_files.mkdir()
    with MongoClient(source.mongo_uri) as connection:
        try:
            for collection in ['products', 'users']:
                snapshot = dumps(list(connection[source.mongo_db][collection].find()))
                records = loads(snapshot)
                if records:
                    connection[name][collection].insert_many(records)
            restored = connection[name].products.find_one({'_id': ObjectId(product['id'])})
            filename = restored['image_path']
            copy2(source.uploads_dir / filename, restored_files / filename)
            assert (restored_files / filename).read_bytes() == image_bytes()
            assert connection[name].users.count_documents({'role': 'admin'}) == 1
            assert restored['created_at'] == connection[source.mongo_db].products.find_one({'_id': ObjectId(product['id'])})['created_at']
        finally:
            connection.drop_database(name)
