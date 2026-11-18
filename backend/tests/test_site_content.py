import asyncio
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from uuid import uuid4
from unittest.mock import AsyncMock

import pytest
from bson.json_util import dumps, loads
from fastapi.testclient import TestClient
from pydantic import ValidationError
from pymongo import MongoClient
from pymongo.errors import OperationFailure

from app import db
from app.config import get_settings
from app.main import create_app
from app.site_content import SiteContent, default_content, initialize_content

BASE = '/api/site-content'


def document(client, auth):
    response = client.get(BASE + '/', headers=auth)
    assert response.status_code == 200
    return response.json()


def publish(client, auth, section, data, revision=None):
    if revision is None:
        revision = document(client, auth)['revision']
    return client.put(BASE + '/sections/' + section, json={'revision': revision, 'data': data}, headers=auth)


def test_defaults_and_contract(client, auth):
    current = document(client, auth)
    assert len(current['content']) == 9
    assert current['revision'] == 1
    public = client.get(BASE + '/public')
    assert set(public.json()) == {'content'}
    assert public.headers['cache-control'] == 'no-store'
    assert client.get(BASE + '/').status_code == 401
    assert client.put(BASE + '/sections/brand', json={}).status_code == 401
    assert publish(client, auth, 'unknown', {}).status_code == 404
    assert public.json()['content']['contact']['whatsappNumber'] == '5491140000000'


def test_initialize_once_concurrently_and_reject_bad_version(client, auth):
    async def exercise():
        database = db.get_db()
        await database.site_content.delete_many({})
        values = await asyncio.gather(initialize_content(database), initialize_content(database))
        assert all(item['revision'] == 1 for item in values)
        assert await database.site_content.count_documents({}) == 1
        await database.site_content.update_one({}, {'$set': {'content.brand.name': 'Nombre guardado', 'revision': 4}})
        assert (await initialize_content(database))['content']['brand']['name'] == 'Nombre guardado'
        await database.site_content.update_one({}, {'$set': {'schema_version': 99}})
        with pytest.raises(RuntimeError, match='versión'):
            await initialize_content(database)
        assert (await database.site_content.find_one({}))['schema_version'] == 99
        await database.site_content.update_one({}, {'$set': {'schema_version': 1}})
    client.portal.call(exercise)


@pytest.mark.parametrize('section,field,value', [
    ('brand', 'name', ''), ('brand', 'name', ' '), ('brand', 'name', 'x' * 81),
    ('hero', 'description', 'x' * 2001), ('hero', 'testimonial', 'x' * 1001),
    ('announcement', 'text', 'x' * 201), ('brand', 'logoAlt', 'x' * 201),
    ('brand', 'homeLabel', 'x' * 81), ('ordering', 'steps', []),
    ('history', 'pillars', []), ('announcement', 'enabled', 'true'),
    ('contact', 'whatsappNumber', '123'), ('contact', 'whatsappNumber', '0' * 10),
    ('contact', 'whatsappNumber', '5' * 16), ('contact', 'whatsappNumber', '54+91140000000'),
    ('contact', 'email', 'email-invalid'), ('contact', 'email', 'a@b'),
    ('contact', 'instagram', 'https://instagram.com/example'),
    ('contact', 'productMessage', 'Sin producto'), ('contact', 'productMessage', '{producto} {producto}'),
    ('contact', 'productMessage', '{producto} {precio}'),
])
def test_invalid_fields_do_not_publish(client, auth, section, field, value):
    original = document(client, auth)
    data = deepcopy(original['content'][section])
    data[field] = value
    result = publish(client, auth, section, data, original['revision'])
    assert result.status_code == 422, result.text
    assert result.json()['detail'][0]['loc'][:2] == ['body', 'data']
    assert document(client, auth) == original


def test_unknown_fields_empty_title_and_lengths(client, auth):
    hero = deepcopy(default_content()['hero'])
    hero.update(titleBefore='', titleEmphasis='', titleAfter='')
    assert publish(client, auth, 'hero', hero).status_code == 422
    hero = deepcopy(default_content()['hero'])
    hero['unknown'] = 'value'
    assert publish(client, auth, 'hero', hero).status_code == 422
    for section, fields in [('brand', {'name': 'x' * 80}), ('hero', {'description': 'x' * 2000, 'testimonial': 'x' * 1000,
                                                                                'titleBefore': '', 'titleAfter': '', 'imageAlt': 'x' * 200}),
                            ('announcement', {'text': 'x' * 200, 'extra': ''})]:
        data = deepcopy(default_content()[section])
        data.update(fields)
        assert publish(client, auth, section, data).status_code == 200


def test_phone_optional_contact_and_safe_text(client, auth):
    contact = deepcopy(default_content()['contact'])
    contact.update(whatsappNumber='+54 (9) 11-4000 0000', email='', instagram='@ideas.tita')
    result = publish(client, auth, 'contact', contact)
    assert result.status_code == 200
    actual = result.json()['content']['contact']
    assert actual['whatsappNumber'] == '5491140000000'
    assert actual['instagram'] == 'ideas.tita' and actual['email'] == ''
    announcement = default_content()['announcement']
    announcement['text'] = '<script>alert("literal")</script>'
    assert publish(client, auth, 'announcement', announcement).status_code == 200
    assert client.get(BASE + '/public').json()['content']['announcement']['text'] == announcement['text']


def test_atomic_revision_and_other_sections(client, auth):
    before = document(client, auth)
    first = {**before['content']['brand'], 'name': 'Primera'}
    second = {**before['content']['brand'], 'name': 'Segunda'}
    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [executor.submit(publish, client, auth, 'brand', value, before['revision']) for value in [first, second]]
        results = [future.result() for future in futures]
    assert sorted(item.status_code for item in results) == [200, 409]
    after = document(client, auth)
    assert after['revision'] == before['revision'] + 1
    assert after['content']['brand']['name'] in {'Primera', 'Segunda'}
    for section in before['content']:
        if section != 'brand':
            assert after['content'][section] == before['content'][section]


def test_database_error_has_no_write(client, auth, monkeypatch):
    original = document(client, auth)
    with monkeypatch.context() as patch:
        patch.setattr('motor.motor_asyncio.AsyncIOMotorCollection.find_one_and_update', AsyncMock(side_effect=OperationFailure('failed')))
        assert publish(client, auth, 'brand', original['content']['brand'], original['revision']).status_code == 503
    assert document(client, auth) == original


def test_content_survives_restart_and_backup_restore(client, auth, tmp_path):
    brand = {**default_content()['brand'], 'name': 'Persistente'}
    assert publish(client, auth, 'brand', brand).status_code == 200
    settings = get_settings()
    target = 'ideastita_test_restore_content_' + uuid4().hex
    with MongoClient(settings.mongo_uri) as connection:
        source = connection[settings.mongo_db]
        before_users = list(source.users.find())
        before_products = list(source.products.find())
        backup = tmp_path / 'site_content.json'
        backup.write_text(dumps(list(source.site_content.find())), encoding='utf-8')
        try:
            connection[target].site_content.insert_many(loads(backup.read_text(encoding='utf-8')))
            assert connection[target].site_content.find_one({})['content']['brand']['name'] == 'Persistente'
            assert list(source.users.find()) == before_users
            assert list(source.products.find()) == before_products
        finally:
            connection.drop_database(target)
    with TestClient(create_app()) as restarted:
        assert restarted.get(BASE + '/public').json()['content']['brand']['name'] == 'Persistente'