from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import ConfigurationError, ConnectionFailure, OperationFailure, PyMongoError
from .config import get_settings

client = None
db = None


async def connect_db():
    global client, db
    settings = get_settings()
    try:
        connection = AsyncIOMotorClient(settings.mongo_uri, tz_aware=True, serverSelectionTimeoutMS=3000)
        try:
            await connection.admin.command('ping')
        except PyMongoError:
            connection.close()
            raise
    except OperationFailure as error:
        message = str(error).lower()
        if error.code == 18 or 'authentication failed' in message or 'bad auth' in message:
            detail = 'Atlas rechazó la autenticación. Revise el usuario y la contraseña en MONGO_URI.'
        else:
            code = error.code if isinstance(error.code, int) else 'desconocido'
            detail = f'MongoDB rechazó el ping (código {code}).'
        raise RuntimeError(f'No se pudo conectar con MongoDB. {detail}') from None
    except ConfigurationError as error:
        message = str(error).lower()
        if 'dns' in message or 'srv' in message and 'query' in message:
            detail = 'Falló la resolución DNS del clúster. Revise el host de Atlas en MONGO_URI.'
        else:
            detail = 'La configuración de conexión no es válida. Revise el formato de MONGO_URI.'
        raise RuntimeError(f'No se pudo conectar con MongoDB. {detail}') from None
    except ConnectionFailure as error:
        if 'ssl' in str(error).lower() or 'certificate' in str(error).lower():
            detail = 'Falló la conexión TLS con el clúster.'
        else:
            detail = 'No se alcanzó el clúster. Revise su estado y las IP autorizadas en Atlas.'
        raise RuntimeError(f'No se pudo conectar con MongoDB. {detail}') from None
    except PyMongoError:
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
