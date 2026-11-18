"""Borradores e instantáneas públicas de recetas."""
from typing import Annotated
from pydantic import Field, StringConstraints, field_validator, model_validator
from fastapi import HTTPException
from .categories import name_key
from .site_content import ContentModel

def text(maximum):
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=maximum)]

class RecipeIn(ContentModel):
    title: text(160)
    description: Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)] = ''
    ingredients: list[text(400)] = Field(default_factory=list, max_length=100)
    steps: list[text(4000)] = Field(default_factory=list, max_length=100)
    tags: list[text(50)] = Field(default_factory=list, max_length=12)
    position: int = Field(default=0, ge=0, le=1000000)

    @field_validator('tags')
    @classmethod
    def unique_tags(cls, values):
        result = {}
        for value in values:
            result.setdefault(name_key(value), ' '.join(value.split()))
        return list(result.values())

    @model_validator(mode='after')
    def total_size(self):
        if sum(map(len, [self.title, self.description, *self.ingredients, *self.steps, *self.tags])) > 100000:
            raise ValueError('La receta supera los 100000 caracteres.')
        return self

class Revision(ContentModel):
    revision: int = Field(ge=1)

class RecipeUpdate(RecipeIn):
    revision: int = Field(ge=1)

def identifier(value):
    import re
    if not re.fullmatch(r'[a-f0-9]{32}', value):
        raise HTTPException(422, 'Identificador de receta inválido.')
    return value

async def find_recipe(database, value):
    document = await database.recipes.find_one({'_id': identifier(value)})
    if not document:
        raise HTTPException(404, 'No se encontró la receta.')
    return document

def require_revision(document, revision):
    if document['revision'] != revision:
        raise HTTPException(409, 'La receta cambió en otra pestaña. Recargá antes de guardar.')

def recipe_content(value, image_url):
    return {**{key: value[key] for key in RecipeIn.model_fields}, 'image_url': image_url}

def admin_out(document):
    working, published = document['working'], document.get('published')
    state = 'draft' if not published else 'published' if working == published else 'changes'
    return {'id': document['_id'], 'working': recipe_content(working, f"/api/recipes/{document['_id']}/image" if working.get('image') else None),
            'revision': document['revision'], 'state': state, 'has_published': bool(published),
            'created_at': document['created_at'], 'updated_at': document['updated_at'], 'published_at': document.get('published_at')}

def public_out(document, summary=False):
    value = document['published']
    result = {'id': document['_id'], **recipe_content(value, f"/api/recipes/public/{document['_id']}/image")}
    if summary:
        result.pop('ingredients'); result.pop('steps')
    return result

async def initialize_recipes(database):
    await database.recipes.create_index([('published.position', 1), ('created_at', 1), ('_id', 1)], name='published_recipe_order')
