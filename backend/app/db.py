from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import PyMongoError
from .config import get_settings

client = None
db = None


async def connect_db():
    global client, db
    settings = get_settings()
    connection = AsyncIOMotorClient(settings.mongo_uri, tz_aware=True, serverSelectionTimeoutMS=3000)
    try:
        await connection.admin.command('ping')
    except PyMongoError:
        connection.close()
        raise RuntimeError('No se pudo conectar con MongoDB. Revise el servicio y MONGO_URI.') from None
    client = connection
    db = client[settings.mongo_db]


async def close_db():
    global client, db
    if client is not None:
        client.close()
    client = db = None


def get_db():
    return db