import asyncio
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from io import BytesIO
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient
from pymongo.errors import OperationFailure
from PIL import Image

from app import db
from app.categories import CategoryIn, initialize_categories, preflight_categories
from app.main import create_app
from app.site_content import default_content

BASE = '/api/categories'


def create(client, auth, **fields):
    result = client.post(BASE + '/', json={'name': 'Tartas', **fields}, headers=auth)
    assert result.status_code == 201, result.text
    return result.json()


def payload(category, **changes):
    return {**{key: category[key] for key in CategoryIn.model_fields}, 'revision': category['revision'], **changes}


def test_initial_and_public_security(client, auth):
    result = client.get(BASE + '/public')
    assert result.status_code == 200 and result.headers['cache-control'] == 'no-store'
    assert [item['id'] for item in result.json()] == ['budin', 'cosa-dulce']
    assert [item['anchor'] for item in result.json()] == ['carta-budines', 'cosas-dulces']
    assert not {'name_key', 'revision', 'created_at', 'updated_at'} & set(result.json()[0])
    assert client.get(BASE + '/').status_code == 401
    assert client.post(BASE + '/', json={'name': 'Otro'}).status_code == 401
    assert client.put(BASE + '/budin', json={}).status_code == 401
    assert client.delete(BASE + '/budin', headers=auth).status_code == 405
    assert client.put(BASE + '/missing', json=payload(client.get(BASE + '/', headers=auth).json()[0]), headers=auth).status_code == 404


@pytest.mark.parametrize('change', [
    {'name': ''}, {'name': '  '}, {'name': 'x' * 201}, {'description': 'x' * 2001},
    {'navigationLabel': 'x' * 81}, {'note': 'x' * 201}, {'eyebrow': 'x' * 201},
    {'emptyText': ''}, {'emptyText': 'x' * 2001}, {'position': -1}, {'position': True},
    {'position': 1.5}, {'position': 1000001}, {'unknown': 'value'},
])
def test_invalid_create_update_no_write(client, auth, change):
    saved = create(client, auth)
    before = client.get(BASE + '/', headers=auth).json()
    assert client.post(BASE + '/', json={'name': 'Otra', **change}, headers=auth).status_code == 422
    assert client.put(BASE + '/' + saved['id'], json={**payload(saved), **change}, headers=auth).status_code == 422
    assert client.get(BASE + '/', headers=auth).json() == before


def test_limits_duplicate_unicode_and_order(client, auth):
    saved = create(client, auth, name='x' * 200, description='d' * 2000, navigationLabel='n' * 80,
                   note='n' * 200, eyebrow='e' * 200, emptyText='v' * 2000, position=1000000)
    assert saved['name'] == 'x' * 200
    first = create(client, auth, name='  Tartas   especiales ', position=0)
    assert client.post(BASE + '/', json={'name': 'TARTAS especiales'}, headers=auth).status_code == 409
    assert client.post(BASE + '/', json={'name': 'ＴＡＲＴＡＳ especiales'}, headers=auth).status_code == 409
    assert client.put(BASE + '/' + saved['id'], json=payload(saved, name='Tartas especiales'), headers=auth).status_code == 409
    listed = client.get(BASE + '/public').json()
    assert listed[0]['id'] == first['id']
    assert listed[-1]['id'] == saved['id']


def test_concurrent_create_and_edit(client, auth):
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda name: client.post(BASE + '/', json={'name': name}, headers=auth), ['Tartas', ' TARTAS ']))
    assert sorted(item.status_code for item in results) == [201, 409]
    saved = next(item.json() for item in results if item.status_code == 201)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda name: client.put(BASE + '/' + saved['id'], json=payload(saved, name=name), headers=auth), ['Renombrada uno', 'Renombrada dos']))
    assert sorted(item.status_code for item in results) == [200, 409]


def test_products_new_categories_filters_and_rename(client, auth):
    saved = create(client, auth)
    product = {'name': 'Tarta de limón', 'category': saved['id'], 'price': 100}
    response = client.post('/api/products/', json=product, headers=auth)
    assert response.status_code == 200
    identifier = response.json()['id']
    assert len(client.get('/api/products/public', params={'category': saved['id']}).json()) == 1
    assert client.get('/api/products/public', params={'category': 'missing'}).status_code == 422
    assert client.get('/api/products/public', params={'category': 'budin'}).json() == []
    for method, path in [(client.post, '/api/products/'), (client.put, '/api/products/' + identifier)]:
        assert method(path, json={**product, 'category': 'missing'}, headers=auth).status_code == 422
    renamed = client.put(BASE + '/' + saved['id'], json=payload(saved, name='Tartas dulces'), headers=auth)
    assert renamed.status_code == 200
    assert renamed.json()['id'] == saved['id'] and renamed.json()['anchor'] == saved['anchor']
    assert client.get('/api/products/' + identifier, headers=auth).json()['category'] == saved['id']


def test_preflight_preserves_custom_texts_and_stops_before_writes(client):
    async def exercise():
        database = db.get_db()
        await database.categories.delete_many({})
        content = deepcopy(default_content())
        content['catalogs']['budin']['title'] = 'Mis budines'
        content['brand']['budinLabel'] = 'Carta personalizada'
        await asyncio.gather(initialize_categories(database, content), initialize_categories(database, content))
        assert await database.categories.count_documents({}) == 2
        saved = await database.categories.find_one({'_id': 'budin'})
        assert saved['name'] == 'Mis budines' and saved['navigationLabel'] == 'Carta personalizada'
        await database.categories.update_one({'_id': 'budin'}, {'$set': {'description': 'Editada'}})
        await initialize_categories(database, content)
        assert (await database.categories.find_one({'_id': 'budin'}))['description'] == 'Editada'
        await database.categories.delete_many({})
        content['catalogs']['sweets']['title'] = 'MIS BUDINES'
        with pytest.raises(RuntimeError, match='duplicados'):
            await preflight_categories(database, content)
        assert await database.categories.count_documents({}) == 0
        await database.products.insert_one({'category': 'unknown'})
        with pytest.raises(RuntimeError, match='no reconocidas'):
            await initialize_categories(database, default_content())
        assert await database.categories.count_documents({}) == 0
    client.portal.call(exercise)


def test_legacy_content_rejected_other_fields_preserved(client, auth):
    current = client.get('/api/site-content/', headers=auth).json()
    catalogs = client.put('/api/site-content/sections/catalogs', json={'revision': current['revision'], 'data': current['content']['catalogs']}, headers=auth)
    assert catalogs.status_code == 409 and 'Categorías' in catalogs.json()['detail']
    brand = {**current['content']['brand'], 'name': 'No debe guardarse', 'budinLabel': 'Nuevo rótulo'}
    assert client.put('/api/site-content/sections/brand', json={'revision': current['revision'], 'data': brand}, headers=auth).status_code == 409
    assert client.get('/api/site-content/', headers=auth).json() == current
    brand = {**current['content']['brand'], 'name': 'Nombre general'}
    assert client.put('/api/site-content/sections/brand', json={'revision': current['revision'], 'data': brand}, headers=auth).status_code == 200


def test_database_failure_and_restart(client, auth, monkeypatch):
    saved = create(client, auth)
    with monkeypatch.context() as patch:
        patch.setattr('motor.motor_asyncio.AsyncIOMotorCollection.find_one_and_update', AsyncMock(side_effect=OperationFailure('failed')))
        assert client.put(BASE + '/' + saved['id'], json=payload(saved, name='No guardado'), headers=auth).status_code == 503
    product = client.post('/api/products/', json={'name': 'Tarta persistente', 'price': 120, 'category': saved['id']}, headers=auth).json()
    image = BytesIO()
    Image.new('RGB', (10, 10), 'red').save(image, format='PNG')
    assert client.post('/api/products/' + product['id'] + '/image', files={'file': ('tarta.png', image.getvalue(), 'image/png')}, headers=auth).status_code == 200
    before_product = client.get('/api/products/' + product['id'], headers=auth).json()
    before_content = client.get('/api/site-content/', headers=auth).json()
    renamed = client.put(BASE + '/' + saved['id'], json=payload(saved, name='Tartas renovadas', description='Texto persistente', position=1), headers=auth).json()
    with TestClient(create_app()) as restarted:
        published = restarted.get(BASE + '/public').json()
        restored = next(item for item in published if item['id'] == saved['id'])
        assert restored['name'] == 'Tartas renovadas' and restored['description'] == 'Texto persistente' and restored['position'] == 1
        assert restored['anchor'] == renamed['anchor'] == saved['anchor']
        assert restarted.get('/api/products/' + product['id'], headers=auth).json() == before_product
        assert restarted.get('/api/site-content/', headers=auth).json() == before_content
        public_product = restarted.get('/api/products/public', params={'category': saved['id']}).json()[0]
        assert restarted.get(public_product['image_url']).content == image.getvalue()
