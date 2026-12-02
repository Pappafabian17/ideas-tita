"""Subidas con validación real y compensación ante fallos de persistencia."""
import logging
import os
import tempfile
import warnings
from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException
from fastapi.responses import FileResponse, Response
from PIL import Image, ImageOps, UnidentifiedImageError
from pymongo import ReturnDocument
from pymongo.errors import PyMongoError
from starlette.concurrency import run_in_threadpool

from .config import get_settings

MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 25_000_000
MAX_IMAGE_SIDE = 1600
SMALL_IMAGE_BYTES = 100 * 1024
FORMATS = {'JPEG': '.jpg', 'PNG': '.png', 'WEBP': '.webp'}
MEDIA_TYPES = {'.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'}
logger = logging.getLogger(__name__)


def validate_image(content):
    return process_image(content, optimize=False)[1]


def process_image(content, *, optimize=True):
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
                if not optimize or getattr(image, 'is_animated', False):
                    return content, extension
                oversized = max(image.size) > MAX_IMAGE_SIDE
                has_exif = bool(image.getexif())
                if not oversized and not has_exif and len(content) <= SMALL_IMAGE_BYTES:
                    return content, extension

                photo = ImageOps.exif_transpose(image)
                mode = 'RGBA' if photo.has_transparency_data else 'RGB'
                photo = photo.convert(mode)
                photo.thumbnail((MAX_IMAGE_SIDE, MAX_IMAGE_SIDE), Image.Resampling.LANCZOS)
                output = BytesIO()
                photo.save(output, format='WEBP', quality=82, icc_profile=image.info.get('icc_profile'))
                optimized = output.getvalue()
                if not oversized and not has_exif and len(optimized) >= len(content):
                    return content, extension
                return optimized, '.webp'
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, Image.DecompressionBombWarning, Image.DecompressionBombError):
        raise HTTPException(422, 'Usá una imagen JPEG, PNG o WebP válida de hasta 25 millones de píxeles.') from None


async def read_upload_image(file):
    try:
        content = await file.read(MAX_BYTES + 1)
    finally:
        await file.close()
    if len(content) > MAX_BYTES:
        raise HTTPException(413, 'La imagen supera el máximo de 5 MiB.')
    return await run_in_threadpool(process_image, content)


def remove_file(path):
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logger.error('No se pudo limpiar un archivo de imagen; requiere reconciliación local.')


def local_image_path(kind, name):
    settings = get_settings()
    directory = settings.uploads_dir if kind == 'product' else settings.recipe_images_dir
    if not name or Path(name).name != name or '/' in name or '\\' in name:
        raise HTTPException(404, 'No se encontró la imagen.')
    path = (directory / name).resolve()
    if path.parent != directory:
        raise HTTPException(404, 'No se encontró la imagen.')
    return path


def write_local_image(destination, content):
    temporary = None
    try:
        destination.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=destination.parent, suffix='.tmp', delete=False) as output:
            temporary = Path(output.name)
            output.write(content)
        os.replace(temporary, destination)
    finally:
        if temporary:
            remove_file(temporary)


def image_document(kind, name, content, extension):
    return {'_id': f'{kind}/{name}', 'content': content, 'media_type': MEDIA_TYPES[extension]}


async def save_image(database, kind, file):
    content, extension = await read_upload_image(file)
    name = f'{uuid4().hex}{extension}'
    if get_settings().image_storage == 'mongo':
        await database.images.insert_one(image_document(kind, name, content, extension))
    else:
        await run_in_threadpool(write_local_image, local_image_path(kind, name), content)
    return name


async def delete_image(database, kind, name):
    if get_settings().image_storage == 'mongo':
        await database.images.delete_one({'_id': f'{kind}/{name}'})
    else:
        remove_file(local_image_path(kind, name))


async def discard_failed_image(database, kind, name, error):
    # Una escritura en MongoDB puede haberse confirmado aunque se pierda su respuesta.
    if get_settings().image_storage == 'mongo' and isinstance(error, PyMongoError):
        logger.warning('Resultado de subida incierto; se conservó el archivo para reconciliación.')
        return
    try:
        await delete_image(database, kind, name)
    except Exception:
        logger.warning('No se pudo limpiar la imagen de una subida fallida.')


async def serve_image(database, kind, name):
    headers = {'X-Content-Type-Options': 'nosniff'}
    if kind == 'recipe':
        headers['Cache-Control'] = 'no-store'
    if name:
        if get_settings().image_storage == 'mongo':
            image = await database.images.find_one({'_id': f'{kind}/{name}'})
            if image:
                return Response(image['content'], media_type=image['media_type'], headers=headers)
        else:
            path = local_image_path(kind, name)
            if path.is_file():
                return FileResponse(path, headers=headers)
    raise HTTPException(404, 'No se encontró la imagen.')


async def image_exists(database, kind, name):
    if get_settings().image_storage == 'mongo':
        return await database.images.find_one({'_id': f'{kind}/{name}'}, {'_id': 1}) is not None
    return local_image_path(kind, name).is_file()


def product_image_name(path):
    return str(path or '').replace('\\', '/').split('/')[-1]


async def clean_product_image(database, path):
    name = product_image_name(path)
    if name:
        try:
            async for other in database.products.find({'image_path': {'$ne': None}}, {'image_path': 1}):
                if product_image_name(other.get('image_path')) == name:
                    return
            await delete_image(database, 'product', name)
        except Exception:
            logger.warning('Limpieza de foto de producto pendiente de reconciliación.')


async def store_product_image(database, oid, file):
    products = database['products']
    if not await products.find_one({'_id': oid}):
        raise HTTPException(404, 'No se encontró el producto.')
    name = await save_image(database, 'product', file)
    try:
        # BEFORE devuelve la referencia reemplazada, incluso con subidas concurrentes.
        previous = await products.find_one_and_update(
            {'_id': oid}, {'$set': {'image_path': name, 'image_url': None}},
            return_document=ReturnDocument.BEFORE,
        )
        if previous is None:
            raise HTTPException(404, 'No se encontró el producto.')
    except Exception as error:
        await discard_failed_image(database, 'product', name, error)
        raise
    await clean_product_image(database, previous.get('image_path'))
    return {**previous, 'image_path': name, 'image_url': None}
