"""Ejecutar desde backend: python -m app.bootstrap"""
import asyncio
from getpass import getpass
from pydantic import ValidationError
from pymongo.errors import DuplicateKeyError
from . import db
from .routers.auth import UserCreate
from .security import get_password_hash


async def create_admin(database, username, password):
    data = UserCreate(username=username.strip(), password=password)
    users = database['users']
    if await users.count_documents({'role': 'admin'}) > 1:
        raise RuntimeError('Hay varias administradoras históricas. Revise el conflicto sin eliminar cuentas automáticamente.')
    await users.create_index('role', unique=True, partialFilterExpression={'role': 'admin'}, name='single_admin')
    if await users.find_one({'role': 'admin'}):
        raise RuntimeError('La administradora ya existe; sus credenciales no se modificaron.')
    try:
        await users.insert_one({'username': data.username, 'password': get_password_hash(data.password), 'role': 'admin'})
    except DuplicateKeyError:
        raise RuntimeError('La administradora ya existe; sus credenciales no se modificaron.') from None


async def run(username, password):
    await db.connect_db()
    try:
        await create_admin(db.get_db(), username, password)
    finally:
        await db.close_db()


def main():
    username = input('Usuario de la administradora: ')
    password = getpass('Contraseña (8 a 128 caracteres): ')
    if password != getpass('Repetí la contraseña: '):
        raise SystemExit('Las contraseñas no coinciden.')
    try:
        asyncio.run(run(username, password))
    except ValidationError:
        raise SystemExit('Usuario: 3 a 64 caracteres. Contraseña: 8 a 128 caracteres.') from None
    except RuntimeError as exc:
        raise SystemExit(str(exc)) from None
    print('Administradora creada. Ya podés iniciar sesión.')


if __name__ == '__main__':
    main()