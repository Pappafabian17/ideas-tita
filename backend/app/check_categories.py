"""Preflight de categorías sin escrituras: python -m app.check_categories."""
import asyncio

from .categories import preflight_categories
from .db import connect_db, close_db, get_db
from .site_content import CONTENT_ID, default_content, validate_document


async def check():
    await connect_db()
    try:
        database = get_db()
        document = await database.site_content.find_one({'_id': CONTENT_ID})
        content = validate_document(document)['content'] if document else default_content()
        pending = await preflight_categories(database, content)
        print(f'Preflight correcto. Categorías históricas por inicializar: {len(pending)}. No se escribieron datos.')
    finally:
        await close_db()


if __name__ == '__main__':
    asyncio.run(check())
