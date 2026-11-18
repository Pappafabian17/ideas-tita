from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Response
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError
from ..categories import CategoryIn, CategoryUpdate, admin_out, name_key, public_out
from ..db import get_db
from .auth import get_admin

router = APIRouter()


async def ordered(database):
    return await database.categories.find().sort([('position', 1), ('created_at', 1), ('_id', 1)]).to_list(length=None)


@router.get('/public')
async def public_categories(response: Response, db=Depends(get_db)):
    response.headers['Cache-Control'] = 'no-store'
    return [public_out(item) for item in await ordered(db)]


@router.get('/')
async def list_categories(response: Response, admin=Depends(get_admin), db=Depends(get_db)):
    response.headers['Cache-Control'] = 'no-store'
    return [admin_out(item) for item in await ordered(db)]


@router.post('/', status_code=201)
async def create_category(data: CategoryIn, admin=Depends(get_admin), db=Depends(get_db)):
    now = datetime.now(timezone.utc)
    document = {'_id': uuid4().hex, **data.model_dump(), 'name_key': name_key(data.name),
                'revision': 1, 'created_at': now, 'updated_at': now}
    try:
        await db.categories.insert_one(document)
    except DuplicateKeyError:
        raise HTTPException(409, 'Ya existe una categoría con ese nombre.') from None
    return admin_out(document)


@router.put('/{id}')
async def update_category(id: str, data: CategoryUpdate, admin=Depends(get_admin), db=Depends(get_db)):
    if not await db.categories.find_one({'_id': id}):
        raise HTTPException(404, 'No se encontró la categoría.')
    fields = data.model_dump(exclude={'revision'})
    try:
        result = await db.categories.find_one_and_update(
            {'_id': id, 'revision': data.revision},
            {'$set': {**fields, 'name_key': name_key(data.name), 'updated_at': datetime.now(timezone.utc)}, '$inc': {'revision': 1}},
            return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError:
        raise HTTPException(409, 'Ya existe una categoría con ese nombre.') from None
    if result is None:
        raise HTTPException(409, 'La categoría cambió en otra pestaña. Recargá antes de guardar.')
    return admin_out(result)