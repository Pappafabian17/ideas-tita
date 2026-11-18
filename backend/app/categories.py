"""Categorías persistentes; los nombres nunca determinan sus identificadores."""
import unicodedata
from datetime import datetime, timezone
from typing import Annotated
from fastapi.exceptions import RequestValidationError
from pydantic import Field, StringConstraints
from pymongo.errors import DuplicateKeyError
from .site_content import ContentModel, CONTENT_ID

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Note = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]


class CategoryIn(ContentModel):
    name: Name
    navigationLabel: Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)] = ''
    description: Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)] = ''
    eyebrow: Note = ''
    note: Note = ''
    emptyText: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)] = 'Pronto vamos a sumar productos en esta categoría.'
    position: int = Field(default=0, ge=0, le=1000000)


class CategoryUpdate(CategoryIn):
    revision: int = Field(ge=1)


def name_key(name):
    return ' '.join(unicodedata.normalize('NFKC', name).split()).casefold()


def anchor_for(identifier):
    return {'budin': 'carta-budines', 'cosa-dulce': 'cosas-dulces'}.get(identifier, 'categoria-' + identifier)


def public_out(document):
    return {'id': document['_id'], 'anchor': anchor_for(document['_id']),
            **{key: document[key] for key in CategoryIn.model_fields}}


def admin_out(document):
    return {**public_out(document), **{key: document[key] for key in ('revision', 'created_at', 'updated_at')}}


def historical_seeds(content):
    result = []
    for identifier, section, label, position in [
        ('budin', 'budin', 'budinLabel', 10), ('cosa-dulce', 'sweets', 'sweetsLabel', 20),
    ]:
        values = content['catalogs'][section]
        data = CategoryIn(name=values['title'], navigationLabel=content['brand'][label],
                          position=position, **{key: values[key] for key in ('description', 'eyebrow', 'note', 'emptyText')}).model_dump()
        result.append({'_id': identifier, **data})
    return result


async def preflight_categories(database, content):
    existing = await database.categories.find().to_list(length=None)
    identifiers = {item['_id'] for item in existing}
    pending = [item for item in historical_seeds(content) if item['_id'] not in identifiers]
    candidates = existing + pending
    normalized = [name_key(item['name']) for item in candidates]
    if len(normalized) != len(set(normalized)):
        raise RuntimeError('Hay nombres de categorías duplicados. Resuelva el conflicto antes de migrar; no se modificaron los datos.')
    unknown = set(await database.products.distinct('category')) - {item['_id'] for item in candidates}
    if unknown:
        raise RuntimeError('Hay productos con categorías no reconocidas. Revise sus referencias antes de migrar; no se modificaron los datos.')
    return pending


async def initialize_categories(database, content=None):
    if content is None:
        content = (await database.site_content.find_one({'_id': CONTENT_ID}))['content']
    pending = await preflight_categories(database, content)
    await database.categories.create_index('name_key', unique=True, name='unique_category_name')
    for item in pending:
        now = datetime.now(timezone.utc)
        document = {**item, 'name_key': name_key(item['name']), 'revision': 1, 'created_at': now, 'updated_at': now}
        try:
            await database.categories.update_one({'_id': item['_id']}, {'$setOnInsert': document}, upsert=True)
        except DuplicateKeyError:
            if not await database.categories.find_one({'_id': item['_id']}):
                raise RuntimeError('Nombre de categoría en conflicto durante la inicialización.') from None


async def require_category(database, identifier, location=('body', 'category')):
    if not await database.categories.find_one({'_id': identifier}):
        raise RequestValidationError([{'type': 'value_error', 'loc': location,
                                       'msg': 'Seleccioná una categoría guardada en el panel.'}])