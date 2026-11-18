from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.exceptions import RequestValidationError
from pydantic import Field, ValidationError
from pymongo import ReturnDocument

from ..db import get_db
from ..site_content import ContentModel, CONTENT_ID, SECTIONS, validate_document
from .auth import get_admin

router = APIRouter()


class SectionUpdate(ContentModel):
    revision: int = Field(ge=1)
    data: dict[str, Any]


def admin_output(document):
    return {key: document[key] for key in ('content', 'revision', 'schema_version', 'updated_at')}


async def read_document(db):
    document = await db['site_content'].find_one({'_id': CONTENT_ID})
    try:
        return validate_document(document)
    except RuntimeError:
        raise HTTPException(503, 'El contenido no está disponible. Reintentá en unos momentos.') from None


@router.get('/public')
async def public_content(response: Response, db=Depends(get_db)):
    response.headers['Cache-Control'] = 'no-store'
    return {'content': (await read_document(db))['content']}


@router.get('/')
async def administrative_content(response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    response.headers['Cache-Control'] = 'no-store'
    return admin_output(await read_document(db))


@router.put('/sections/{section}')
async def publish_section(section: str, payload: SectionUpdate, response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    model = SECTIONS.get(section)
    if model is None:
        raise HTTPException(404, 'No se encontró la sección.')
    if section == 'catalogs':
        raise HTTPException(409, 'Los textos del catálogo ahora se editan en Categorías.')
    try:
        data = model.model_validate(payload.data).model_dump()
    except ValidationError as error:
        errors = [{**item, 'loc': ('body', 'data', *item['loc'])}
                  for item in error.errors(include_context=False, include_input=False)]
        raise RequestValidationError(errors) from None
    if section == 'brand':
        previous = await read_document(db)
        if any(data[key] != previous['content']['brand'][key] for key in ('budinLabel', 'sweetsLabel')):
            raise HTTPException(409, 'Los rótulos del catálogo ahora se editan en Categorías.')
    document = await db['site_content'].find_one_and_update(
        {'_id': CONTENT_ID, 'revision': payload.revision, 'schema_version': 1},
        {'$set': {f'content.{section}': data, 'updated_at': datetime.now(timezone.utc)}, '$inc': {'revision': 1}},
        return_document=ReturnDocument.AFTER,
    )
    if document is None:
        await read_document(db)
        raise HTTPException(409, 'El contenido cambió en otra pestaña. Compará lo publicado antes de guardar.')
    response.headers['Cache-Control'] = 'no-store'
    return admin_output(document)
