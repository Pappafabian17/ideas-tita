from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pymongo.errors import PyMongoError
from .config import get_settings
from .routers import auth, products, site_content, categories, recipes
from .recipes import initialize_recipes
from .categories import initialize_categories
from .site_content import initialize_content
from .db import connect_db, close_db


def create_app():
    settings = get_settings()

    @asynccontextmanager
    async def lifespan(app):
        await connect_db()
        try:
            from .db import get_db
            content_document = await initialize_content(get_db())
            await initialize_categories(get_db(), content_document['content'])
            await initialize_recipes(get_db())
            settings.uploads_dir.mkdir(parents=True, exist_ok=True)
            yield
        finally:
            await close_db()

    app = FastAPI(lifespan=lifespan)

    @app.middleware('http')
    async def recipe_cache_policy(request: Request, call_next):
        response = await call_next(request)
        if request.url.path == '/api/recipes' or request.url.path.startswith('/api/recipes/'):
            response.headers['Cache-Control'] = 'no-store'
        return response
    app.add_middleware(CORSMiddleware, allow_origins=list(settings.origins), allow_credentials=True,
                       allow_methods=['*'], allow_headers=['*'])
    app.mount('/uploads', StaticFiles(directory=settings.uploads_dir, check_dir=False), name='uploads')

    @app.exception_handler(PyMongoError)
    async def database_unavailable(request: Request, exc: PyMongoError):
        return JSONResponse(status_code=503, content={'detail': 'No se pudo consultar la base de datos. Reintentá en unos momentos.'})

    app.include_router(auth.router, prefix='/api/auth', tags=['auth'])
    app.include_router(products.router, prefix='/api/products', tags=['products'])
    app.include_router(site_content.router, prefix='/api/site-content', tags=['site-content'])
    app.include_router(categories.router, prefix='/api/categories', tags=['categories'])
    app.include_router(recipes.router, prefix='/api/recipes', tags=['recipes'])
    return app
