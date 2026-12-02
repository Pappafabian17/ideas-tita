from copy import deepcopy
from datetime import datetime, timezone
from uuid import uuid4
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, Response, UploadFile, File, Form
from pymongo import ReturnDocument
from ..db import get_db
from ..recipes import RecipeIn, RecipeUpdate, Revision, admin_out, public_out, find_recipe, require_revision
from ..categories import name_key
from ..images import serve_image, image_exists
from ..recipe_images import upload_image, clean_images
from .auth import get_admin

router = APIRouter()

def no_cache(response):
    response.headers['Cache-Control'] = 'no-store'

async def published(database):
    return await database.recipes.find({'published': {'$ne': None}}).sort([('published.position', 1), ('created_at', 1), ('_id', 1)]).to_list(None)

@router.get('/public')
async def public_list(response: Response, tag: str | None = None, db=Depends(get_db)):
    no_cache(response)
    if tag is not None and (not tag.strip() or len(tag) > 100):
        raise HTTPException(422, 'Etiqueta inválida.')
    return [public_out(item, True) for item in await published(db) if tag is None or name_key(tag) in [name_key(value) for value in item['published']['tags']]]

@router.get('/public/tags')
async def public_tags(response: Response, db=Depends(get_db)):
    no_cache(response)
    result = {}
    for document in await published(db):
        for label in document['published']['tags']:
            item = result.setdefault(name_key(label), {'key': name_key(label), 'label': label, 'count': 0})
            item['count'] += 1
    return sorted(result.values(), key=lambda value: value['key'])

async def public_document(db, id):
    document = await find_recipe(db, id)
    if not document.get('published'):
        raise HTTPException(404, 'La receta no está publicada.')
    return document

@router.get('/public/{id}')
async def public_detail(id: str, response: Response, db=Depends(get_db)):
    no_cache(response)
    return public_out(await public_document(db, id))

@router.get('/public/{id}/image')
async def public_image(id: str, db=Depends(get_db)):
    return await serve_image(db, 'recipe', (await public_document(db, id))['published'].get('image'))

@router.get('/')
async def admin_list(response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    no_cache(response)
    return [admin_out(item) for item in await db.recipes.find().sort('updated_at', -1).to_list(None)]

@router.post('/', status_code=201)
async def create(data: RecipeIn, response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    no_cache(response)
    now = datetime.now(timezone.utc)
    document = {'_id': uuid4().hex, 'working': {**data.model_dump(), 'image': None}, 'published': None,
                'revision': 1, 'created_at': now, 'updated_at': now, 'published_at': None}
    await db.recipes.insert_one(document)
    return admin_out(document)

@router.get('/{id}')
async def detail(id: str, response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    no_cache(response)
    return admin_out(await find_recipe(db, id))

async def change(db, id, revision, values):
    result = await db.recipes.find_one_and_update({'_id': id, 'revision': revision},
        {'$set': {**values, 'updated_at': datetime.now(timezone.utc)}, '$inc': {'revision': 1}}, return_document=ReturnDocument.AFTER)
    if not result:
        raise HTTPException(409, 'La receta cambió en otra pestaña. Recargá antes de guardar.')
    return result

@router.put('/{id}')
async def update(id: str, data: RecipeUpdate, response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    no_cache(response)
    current = await find_recipe(db, id)
    require_revision(current, data.revision)
    working = {**data.model_dump(exclude={'revision'}), 'image': current['working'].get('image')}
    return admin_out(await change(db, id, data.revision, {'working': working}))

@router.get('/{id}/image')
async def private_image(id: str, admin=Depends(get_admin), db=Depends(get_db)):
    return await serve_image(db, 'recipe', (await find_recipe(db, id))['working'].get('image'))

@router.post('/{id}/image')
async def image(id: str, response: Response, revision: Annotated[int, Form(ge=1)], file: UploadFile = File(...), admin=Depends(get_admin), db=Depends(get_db)):
    no_cache(response)
    return admin_out(await upload_image(db, id, revision, file))

@router.post('/{id}/publish')
async def publish(id: str, data: Revision, response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    no_cache(response)
    document = await find_recipe(db, id)
    require_revision(document, data.revision)
    working = document['working']
    missing = [key for key in ('ingredients', 'steps', 'image') if not working.get(key)]
    if missing:
        raise HTTPException(422, [{'loc': ['body', key], 'msg': 'Completá este campo antes de publicar.'} for key in missing])
    if not await image_exists(db, 'recipe', working['image']):
        raise HTTPException(422, 'Volvé a subir la imagen antes de publicar.')
    previous = (document.get('published') or {}).get('image')
    updated = await change(db, id, data.revision, {'published': deepcopy(working), 'published_at': datetime.now(timezone.utc)})
    await clean_images(db, [previous])
    return admin_out(updated)

@router.post('/{id}/unpublish')
async def unpublish(id: str, data: Revision, response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    no_cache(response)
    document = await find_recipe(db, id)
    require_revision(document, data.revision)
    previous = (document.get('published') or {}).get('image')
    updated = await change(db, id, data.revision, {'published': None, 'published_at': None})
    await clean_images(db, [previous])
    return admin_out(updated)
