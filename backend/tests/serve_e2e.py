"""Servidor exclusivo para Playwright; no carga credenciales de la base real."""
import asyncio
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ['JWT_SECRET'] = 'e2e-test-only-secret'
os.environ['MONGO_URI'] = os.getenv('TEST_MONGO_URI', 'mongodb://127.0.0.1:27018')
os.environ['MONGO_DB'] = 'ideastita_test_e2e_' + uuid4().hex
os.environ['CORS_ORIGINS'] = 'http://127.0.0.1:5174'

from app import db
from app.bootstrap import create_admin
from pymongo import MongoClient
import uvicorn


async def seed():
    await db.connect_db()
    try:
        await create_admin(db.get_db(), 'tester', 'testing-password')
    finally:
        await db.close_db()


if __name__ == '__main__':
    with TemporaryDirectory(prefix='ideastita-e2e-') as directory, TemporaryDirectory(prefix='ideastita-recipes-') as private_directory:
        os.environ['UPLOADS_DIR'] = directory
        os.environ['RECIPE_IMAGES_DIR'] = private_directory
        asyncio.run(seed())
        try:
            uvicorn.run('app.main:create_app', factory=True, host='127.0.0.1', port=8001)
        finally:
            with MongoClient(os.environ['MONGO_URI']) as client:
                client.drop_database(os.environ['MONGO_DB'])
