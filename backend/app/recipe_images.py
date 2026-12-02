"""Gestión de fotografías de recetas y sus referencias privadas."""
import logging
from datetime import datetime, timezone
from fastapi import HTTPException
from pymongo import ReturnDocument
from .images import save_image, delete_image, discard_failed_image
from .recipes import find_recipe, require_revision

logger = logging.getLogger(__name__)


async def clean_images(database, names):
    for name in set(filter(None, names)):
        try:
            if not await database.recipes.find_one({'$or': [{'working.image': name}, {'published.image': name}]}):
                await delete_image(database, 'recipe', name)
        except Exception:
            logger.warning('Limpieza de foto de receta pendiente de reconciliación.')


async def upload_image(database, value, revision, file):
    document = await find_recipe(database, value)
    require_revision(document, revision)
    try:
        name = await save_image(database, 'recipe', file)
    except OSError:
        raise HTTPException(503, 'No se pudo guardar la fotografía. Reintentá.') from None
    try:
        updated = await database.recipes.find_one_and_update(
            {'_id': value, 'revision': revision},
            {'$set': {'working.image': name, 'updated_at': datetime.now(timezone.utc)}, '$inc': {'revision': 1}},
            return_document=ReturnDocument.AFTER)
        if not updated:
            raise HTTPException(409, 'La receta cambió en otra pestaña. Recargá antes de guardar.')
    except Exception as error:
        await discard_failed_image(database, 'recipe', name, error)
        raise
    await clean_images(database, [document['working'].get('image')])
    return updated
