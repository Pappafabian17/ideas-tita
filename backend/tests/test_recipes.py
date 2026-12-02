from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from unittest.mock import AsyncMock
from pathlib import Path
import pytest
from PIL import Image
from fastapi.testclient import TestClient
from pymongo.errors import OperationFailure
from app import db
from app.config import get_settings
from app.main import create_app

BASE = '/api/recipes'
def photo(color='red', format='PNG'):
    stream = BytesIO(); Image.new('RGB', (10, 10), color).save(stream, format=format)
    return stream.getvalue()
def create(client, auth, **values):
    response = client.post(BASE+'/', json={'title': 'Budín de limón', **values}, headers=auth)
    assert response.status_code == 201, response.text
    return response.json()
def update(client, auth, recipe, **values):
    body = {key: value for key, value in recipe['working'].items() if key != 'image_url'}
    return client.put(BASE+'/'+recipe['id'], json={**body, 'revision': recipe['revision'], **values}, headers=auth)
def upload(client, auth, recipe, data=None):
    return client.post(BASE+'/'+recipe['id']+'/image', headers=auth, data={'revision': recipe['revision']}, files={'file': ('foto.png', data or photo(), 'image/png')})
def action(client, auth, recipe, operation):
    return client.post(BASE+'/'+recipe['id']+'/'+operation, json={'revision': recipe['revision']}, headers=auth)

@pytest.mark.parametrize('values', [{'title': ''}, {'title': ' '*5}, {'title': 'x'*161}, {'description': 'x'*2001}, {'ingredients': [' ']}, {'ingredients': ['x'*401]}, {'ingredients': ['x']*101}, {'steps': ['x'*4001]}, {'steps': ['x']*101}, {'tags': ['x'*51]}, {'tags': ['x']*13}, {'position': -1}, {'position': True}, {'position': 1.2}, {'unknown': 1}, {'steps': ['x'*4000]*26}])
def test_validation(client, auth, values):
    assert client.post(BASE+'/', json={'title': 'Receta', **values}, headers=auth).status_code == 422
    assert client.get(BASE+'/', headers=auth).json() == []

def test_private_draft_and_errors(client, auth, monkeypatch):
    saved = create(client, auth, tags=[' Para EL mate ', 'para el mate'])
    assert saved['state']=='draft' and len(saved['working']['tags'])==1
    assert client.get(BASE+'/public').json()==[]
    assert client.get(BASE+'/public/tags').json()==[]
    assert client.get(BASE+'/'+saved['id']).status_code==401
    assert client.get(BASE+'/'+saved['id']).headers['cache-control']=='no-store'
    assert client.get(BASE+'/'+saved['id']+'/image').status_code==401
    assert client.post(BASE+'/', json={'title':'x'}).status_code==401
    assert client.get(BASE+'/public/'+saved['id']).status_code==404
    assert client.get(BASE+'/public/'+saved['id']).headers['cache-control']=='no-store'
    assert client.get(BASE+'/public/'+saved['id']+'/image').status_code==404
    assert client.get(BASE+'/bad',headers=auth).status_code==422
    assert client.get(BASE+'/'+'a'*32,headers=auth).status_code==404
    assert action(client, auth, saved, 'publish').status_code==422
    assert update(client, auth, saved, title='Corregida').status_code==200
    assert update(client, auth, saved, title='Vieja').status_code==409
    with monkeypatch.context() as patch:
        patch.setattr('motor.motor_asyncio.AsyncIOMotorCollection.insert_one',AsyncMock(side_effect=OperationFailure('failed')))
        assert client.post(BASE+'/',json={'title':'x'},headers=auth).status_code==503

@pytest.mark.parametrize('client', ['local', 'mongo'], indirect=True)
def test_publication_photo_snapshots_and_restart(client, auth):
    original_content=client.get('/api/site-content/',headers=auth).json()
    saved=create(client,auth,ingredients=['200 g harina','2 huevos'],steps=['Mezclar','Hornear'],tags=['Para el mate'])
    saved=upload(client,auth,saved).json()
    path=BASE+'/'+saved['id']
    assert client.get('/uploads/'+Path(saved['working']['image_url']).name).status_code==404
    saved=action(client,auth,saved,'publish').json()
    before=client.get(BASE+'/public/'+saved['id']).json()
    assert 'working' not in before and 'revision' not in before
    assert client.get(before['image_url']).content==photo()
    saved=update(client,auth,saved,title='<script>literal</script>').json()
    saved=upload(client,auth,saved,photo('blue')).json()
    assert saved['state']=='changes'
    assert client.get(BASE+'/public/'+saved['id']).json()==before
    assert client.get(before['image_url']).content==photo()
    assert client.get(path+'/image',headers=auth).content==photo('blue')
    assert client.get(BASE+'/public',params={'tag':' PARA EL MATE '}).json()[0]['title']==before['title']
    assert client.get(BASE+'/public',params={'tag':'nada'}).json()==[]
    assert client.get(BASE+'/public/tags').json()==[{'key':'para el mate','label':'Para el mate','count':1}]
    saved=action(client,auth,saved,'publish').json()
    with TestClient(create_app()) as restarted:
        assert restarted.get(BASE+'/public/'+saved['id']).json()['title']=='<script>literal</script>'
        assert restarted.get(before['image_url']).content==photo('blue')
        assert restarted.get('/api/site-content/',headers=auth).json()==original_content
        saved=action(restarted,auth,saved,'unpublish').json()
        assert saved['state']=='draft'
        assert restarted.get(BASE+'/public/'+saved['id']).status_code==404
        assert restarted.get(before['image_url']).status_code==404
        assert restarted.get(path+'/image',headers=auth).content==photo('blue')

def test_concurrency_and_bad_images(client,auth,monkeypatch):
    saved=create(client,auth)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(lambda title:update(client,auth,saved,title=title),['Uno','Dos']))
    assert sorted(result.status_code for result in results)==[200,409]
    saved=next(result.json() for result in results if result.status_code==200)
    assert upload(client,auth,saved,b'invalid').status_code==422
    assert upload(client,auth,saved,b'x'*(5*1024*1024+1)).status_code==413
    saved=upload(client,auth,saved).json()
    with monkeypatch.context() as patch:
        patch.setattr('motor.motor_asyncio.AsyncIOMotorCollection.find_one_and_update',AsyncMock(side_effect=OperationFailure('failed')))
        assert upload(client,auth,saved,photo('green')).status_code==503
    assert client.get(BASE+'/'+saved['id']+'/image',headers=auth).content==photo()
    directory=get_settings().recipe_images_dir
    assert len(list(directory.glob('*')))==1

def test_private_configuration(monkeypatch,tmp_path):
    monkeypatch.setenv('UPLOADS_DIR',str(tmp_path/'public'))
    monkeypatch.setenv('RECIPE_IMAGES_DIR',str(tmp_path/'public'/'private'))
    with pytest.raises(RuntimeError,match='fuera'): get_settings()

def test_limits_order_and_publication_races(client,auth):
    saved=create(client,auth,title='x'*160,description='x'*2000,ingredients=['x'*400]*100,steps=['x'*4000],tags=[str(i)+'x'*48 for i in range(12)])
    saved=upload(client,auth,saved).json()
    with ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(lambda _:action(client,auth,saved,'publish'),range(2)))
    assert sorted(result.status_code for result in results)==[200,409]
    another=create(client,auth,title='Primera',position=0,ingredients=['Sal'],steps=['Mezclar'])
    another=upload(client,auth,another).json()
    another=action(client,auth,another,'publish').json()
    assert client.get(BASE+'/public').json()[0]['id']==saved['id']
    another=update(client,auth,another,position=1).json()
    assert client.get(BASE+'/public').json()[0]['id']==saved['id']
    assert client.get(BASE+'/public').headers['cache-control']=='no-store'
    with ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(lambda _:upload(client,auth,another),range(2)))
    assert sorted(result.status_code for result in results)==[200,409]

def test_backup_restore_private_files(client,auth,monkeypatch,tmp_path):
    import sys
    from bson.json_util import loads
    from pymongo import MongoClient
    from shutil import copytree
    from uuid import uuid4
    from app import migrate_uploads
    saved=create(client,auth,ingredients=['Harina'],steps=['Mezclar'])
    saved=upload(client,auth,saved).json(); saved=action(client,auth,saved,'publish').json()
    saved=upload(client,auth,saved,photo('blue')).json()
    source=get_settings()
    monkeypatch.setattr(migrate_uploads,'BACKEND_DIR',tmp_path)
    monkeypatch.setattr(sys,'argv',['migrate_uploads','--apply'])
    migrate_uploads.main()
    backup=next((tmp_path/'backups').iterdir())
    assert len(list((backup/'recipe-images').glob('*')))==2
    restored_name='ideastita_test_restore_'+uuid4().hex
    restored_images=tmp_path/'restored-private'
    copytree(backup/'recipe-images',restored_images)
    with MongoClient(source.mongo_uri) as connection:
        try:
            for path in backup.glob('*.json'):
                records=loads(path.read_text(encoding='utf-8'))
                if records: connection[restored_name][path.stem].insert_many(records)
            with monkeypatch.context() as env:
                env.setenv('MONGO_DB',restored_name); env.setenv('RECIPE_IMAGES_DIR',str(restored_images))
                with TestClient(create_app()) as restored:
                    assert restored.get(BASE+'/'+saved['id']+'/image',headers=auth).content==photo('blue')
                    assert restored.get(BASE+'/public/'+saved['id']+'/image').content==photo()
                    assert restored.get('/api/auth/me',headers=auth).status_code==200
        finally:
            connection.drop_database(restored_name)
