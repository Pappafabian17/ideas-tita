import os
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pymongo import MongoClient

# Solo la instancia aislada; nunca usar MONGO_URI/MONGO_DB del .env real.
os.environ['JWT_SECRET'] = 'test-only-secret-not-for-production'
os.environ['MONGO_URI'] = os.getenv('TEST_MONGO_URI', 'mongodb://127.0.0.1:27018')

from app.main import create_app
from app import db
from app.bootstrap import create_admin


@pytest.fixture
def client(monkeypatch, tmp_path, request):
    name = 'ideastita_test_' + uuid4().hex
    monkeypatch.setenv('MONGO_DB', name)
    monkeypatch.setenv('UPLOADS_DIR', str(tmp_path / 'uploads'))
    monkeypatch.setenv('RECIPE_IMAGES_DIR', str(tmp_path / 'recipe-images'))
    monkeypatch.setenv('IMAGE_STORAGE', getattr(request, 'param', 'local'))
    with TestClient(create_app()) as api:
        api.portal.call(create_admin, db.get_db(), 'tester', 'testing-password')
        yield api
    with MongoClient(os.environ['MONGO_URI'], serverSelectionTimeoutMS=3000) as connection:
        assert name.startswith('ideastita_test_')
        connection.drop_database(name)


@pytest.fixture
def auth(client):
    response = client.post('/api/auth/login', data={'username': 'tester', 'password': 'testing-password'})
    assert response.status_code == 200
    return {'Authorization': 'Bearer ' + response.json()['access_token']}
