"""Inventario y copia sin sobrescritura; nunca borra originales."""
import argparse
import hashlib
import shutil
from datetime import datetime, timezone
from pathlib import Path
from bson.json_util import dumps
from pymongo import MongoClient
from pymongo.errors import PyMongoError
from .config import BACKEND_DIR, get_settings


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def copy_uploads(sources, destination, backup):
    files = {}
    for source in sources:
        if source.exists():
            for path in source.iterdir():
                if path.is_file() and path.suffix != '.tmp':
                    if path.name in files and digest(files[path.name]) != digest(path):
                        raise RuntimeError(f'Colisión de archivos: {path.name}. No se copiaron imágenes.')
                    files[path.name] = path
    for name, path in files.items():
        target = destination / name
        if target.exists() and digest(target) != digest(path):
            raise RuntimeError(f'Colisión en destino: {name}. No se copiaron imágenes.')
    backup.mkdir(parents=True, exist_ok=False)
    for index, source in enumerate(sources):
        if source.exists():
            shutil.copytree(source, backup / f'uploads-{index}')
    destination.mkdir(parents=True, exist_ok=True)
    for name, path in files.items():
        target = destination / name
        if not target.exists():
            with target.open('xb') as output, path.open('rb') as original:
                shutil.copyfileobj(original, output)
    return len(files)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true', help='Respaldar datos e imágenes y copiar al directorio canónico.')
    args = parser.parse_args()
    settings = get_settings()
    sources = [BACKEND_DIR / 'uploads', BACKEND_DIR / 'backend' / 'uploads']
    with MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=3000) as client:
        database = client[settings.mongo_db]
        products = list(database.products.find())
        names = {p.name for source in sources if source.exists() for p in source.iterdir() if p.is_file()}
        missing = sum(1 for p in products if p.get('image_path') and
                      str(p['image_path']).replace('\\', '/').split('/')[-1] not in names and
                      not (settings.uploads_dir / str(p['image_path']).replace('\\', '/').split('/')[-1]).is_file())
        print(f'Productos: {len(products)}. Archivos históricos: {len(names)}. Referencias faltantes: {missing}.')
        if args.apply:
            backup = BACKEND_DIR / 'backups' / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
            count = copy_uploads(sources, settings.uploads_dir, backup)
            if settings.recipe_images_dir.exists():
                shutil.copytree(settings.recipe_images_dir, backup / 'recipe-images')
            # Respaldar todas las colecciones, incluidas cuentas, sin mostrarlas en la terminal.
            for collection in database.list_collection_names():
                (backup / f'{collection}.json').write_text(dumps(list(database[collection].find())), encoding='utf-8')
            print(f'Archivos verificados: {count}. Respaldo: {backup.name}. Originales conservados.')


if __name__ == '__main__':
    try:
        main()
    except PyMongoError:
        raise SystemExit('No se pudo consultar MongoDB. Revise el servicio y MONGO_URI; no se muestra la URI por seguridad.') from None
