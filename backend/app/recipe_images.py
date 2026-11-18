"""Medios privados; nunca se montan como archivos públicos."""
import logging
import os
import tempfile
from pathlib import Path
from uuid import uuid4
from datetime import datetime, timezone
from fastapi import HTTPException
from fastapi.responses import FileResponse
from pymongo import ReturnDocument
from .config import get_settings
from .images import MAX_BYTES, validate_image, remove_file
from .recipes import find_recipe, require_revision

logger = logging.getLogger(__name__)

def image_path(name):
    directory = get_settings().recipe_images_dir
    if not name or Path(name).name != name or '/' in name or '\\' in name:
        raise HTTPException(404, 'No se encontró la imagen.')
    target = (directory / name).resolve()
    if target.parent != directory:
        raise HTTPException(404, 'No se encontró la imagen.')
    return target

def serve_image(name):
    path = image_path(name)
    if not path.is_file():
        raise HTTPException(404, 'No se encontró la imagen.')
    return FileResponse(path, headers={'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'})

async def clean_images(database, names):
    for name in set(filter(None, names)):
        try:
            if not await database.recipes.find_one({'$or': [{'working.image': name}, {'published.image': name}]}):
                remove_file(image_path(name))
        except Exception:
            logger.warning('Limpieza de foto de receta pendiente de reconciliación.')

async def upload_image(database, value, revision, file):
    document = await find_recipe(database, value)
    require_revision(document, revision)
    try:
        content = await file.read(MAX_BYTES + 1)
    finally:
        await file.close()
    if len(content) > MAX_BYTES:
        raise HTTPException(413, 'La imagen supera el máximo de 5 MiB.')
    extension = validate_image(content)
    directory = get_settings().recipe_images_dir
    destination = directory / (uuid4().hex + extension)
    temporary = None
    try:
        directory.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=directory, suffix='.tmp', delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(content)
        os.replace(temporary, destination)
        updated = await database.recipes.find_one_and_update(
            {'_id': value, 'revision': revision},
            {'$set': {'working.image': destination.name, 'updated_at': datetime.now(timezone.utc)}, '$inc': {'revision': 1}},
            return_document=ReturnDocument.AFTER)
        if not updated:
            raise HTTPException(409, 'La receta cambió en otra pestaña. Recargá antes de guardar.')
    except OSError:
        if temporary: remove_file(temporary)
        remove_file(destination)
        raise HTTPException(503, 'No se pudo guardar la fotografía. Reintentá.') from None
    except Exception:
        if temporary: remove_file(temporary)
        remove_file(destination)
        raise
    await clean_images(database, [document['working'].get('image')])
    return updated
