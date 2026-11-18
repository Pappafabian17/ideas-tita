"""Subidas con validación real y compensación ante fallos de persistencia."""
import logging
import os
import tempfile
import warnings
from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException
from PIL import Image, UnidentifiedImageError
from pymongo import ReturnDocument

from .config import get_settings

MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 25_000_000
FORMATS = {'JPEG': '.jpg', 'PNG': '.png', 'WEBP': '.webp'}
logger = logging.getLogger(__name__)


def validate_image(content):
    if not content:
        raise HTTPException(422, 'La imagen está vacía.')
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(BytesIO(content)) as image:
                extension = FORMATS.get(image.format)
                if not extension or image.width * image.height > MAX_PIXELS:
                    raise ValueError()
                image.verify()
            with Image.open(BytesIO(content)) as image:
                image.load()
        return extension
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, Image.DecompressionBombWarning, Image.DecompressionBombError):
        raise HTTPException(422, 'Usá una imagen JPEG, PNG o WebP válida de hasta 25 millones de píxeles.') from None


def remove_file(path):
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logger.error('No se pudo limpiar un archivo de imagen; requiere reconciliación local.')


async def store_product_image(database, oid, file):
    products = database['products']
    if not await products.find_one({'_id': oid}):
        raise HTTPException(404, 'No se encontró el producto.')
    try:
        content = await file.read(MAX_BYTES + 1)
    finally:
        await file.close()
    if len(content) > MAX_BYTES:
        raise HTTPException(413, 'La imagen supera el máximo de 5 MiB.')
    extension = validate_image(content)
    directory = get_settings().uploads_dir
    destination = directory / f'{uuid4().hex}{extension}'
    temporary = None
    try:
        directory.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=directory, suffix='.tmp', delete=False) as output:
            temporary = Path(output.name)
            output.write(content)
        os.replace(temporary, destination)
        # BEFORE devuelve la referencia reemplazada, incluso con subidas concurrentes.
        previous = await products.find_one_and_update(
            {'_id': oid}, {'$set': {'image_path': destination.name, 'image_url': None}},
            return_document=ReturnDocument.BEFORE,
        )
        if previous is None:
            raise HTTPException(404, 'No se encontró el producto.')
    except Exception:
        if temporary:
            remove_file(temporary)
        remove_file(destination)
        raise
    old_name = str(previous.get('image_path') or '').replace('\\', '/').split('/')[-1]
    if old_name and old_name != destination.name:
        # Las rutas históricas pueden guardar prefijos distintos: comparar el nombre final.
        try:
            referenced = False
            async for other in products.find({'image_path': {'$ne': None}}):
                if str(other.get('image_path', '')).replace('\\', '/').split('/')[-1] == old_name:
                    referenced = True
                    break
            if not referenced:
                remove_file(directory / old_name)
        except Exception:
            logger.warning('La imagen fue guardada; limpieza anterior pendiente de reconciliación.')
    return {**previous, 'image_path': destination.name, 'image_url': None}
