"""Importa en MongoDB las fotos locales referenciadas por la base de destino."""
import argparse

from fastapi import HTTPException
from pymongo import MongoClient
from pymongo.errors import PyMongoError

from .config import get_settings
from .images import MAX_BYTES, image_document, local_image_path, process_image, product_image_name


def references(database):
    result = set()
    for item in database.products.find({}, {'image_path': 1}):
        if name := product_image_name(item.get('image_path')):
            result.add(('product', name))
    for item in database.recipes.find({}, {'working.image': 1, 'published.image': 1}):
        for state in ('working', 'published'):
            if name := (item.get(state) or {}).get('image'):
                result.add(('recipe', name))
    return sorted(result)


def read_image(kind, name):
    with local_image_path(kind, name).open('rb') as source:
        original = source.read(MAX_BYTES + 1)
    if len(original) > MAX_BYTES:
        raise ValueError('El archivo supera 5 MiB.')
    content, extension = process_image(original)
    return image_document(kind, name, content, extension)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true', help='Guardar las imágenes validadas.')
    args = parser.parse_args()
    settings = get_settings()
    with MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=3000) as client:
        database = client[settings.mongo_db]
        pending = []
        invalid = []
        total_bytes = 0
        names = references(database)
        for kind, name in names:
            if database.images.find_one({'_id': f'{kind}/{name}'}, {'_id': 1}):
                continue
            try:
                document = read_image(kind, name)
            except (HTTPException, OSError, ValueError, TypeError):
                invalid.append(f'{kind}/{name}')
                continue
            total_bytes += len(document['content'])
            pending.append((kind, name))
        if invalid:
            for name in invalid:
                print(f'Archivo faltante o inválido: {name}')
            raise SystemExit('Corregí los archivos indicados antes de aplicar la importación.')
        print(f'Referencias: {len(names)}. Pendientes: {len(pending)}. Total a importar: {total_bytes:,} bytes.')
        if args.apply:
            for kind, name in pending:
                document = read_image(kind, name)
                key = document.pop('_id')
                database.images.update_one({'_id': key}, {'$setOnInsert': document}, upsert=True)
            print('Importación terminada. Los archivos locales se conservaron.')


if __name__ == '__main__':
    try:
        main()
    except PyMongoError:
        raise SystemExit('No se pudo importar en MongoDB. Revisá la conexión, los permisos y el espacio disponible.') from None
