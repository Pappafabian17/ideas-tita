"""Contrato tipado e inicialización del contenido comercial."""
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, ValidationError, field_validator, model_validator
from pymongo.errors import DuplicateKeyError

Label = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Note = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
OptionalDescription = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]
Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]


class ContentModel(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)


class Announcement(ContentModel):
    enabled: bool
    text: Title
    extra: Note


class Brand(ContentModel):
    name: Label
    tagline: Note
    logoAlt: Title
    homeLabel: Label
    budinLabel: Label
    sweetsLabel: Label
    historyLabel: Label
    whatsappLabel: Label
    productButton: Label


class Hero(ContentModel):
    eyebrow: Note
    titleBefore: Note
    titleEmphasis: Note
    titleAfter: Note
    description: Description
    catalogButton: Label
    whatsappButton: Label
    imageAlt: Title
    imageBadge: Note
    imageCaption: Note
    bakingTitle: Note
    bakingDescription: Note
    testimonialEnabled: bool
    testimonial: Message

    @model_validator(mode='after')
    def nonempty_title(self):
        if not (self.titleBefore + self.titleEmphasis + self.titleAfter).strip():
            raise ValueError('El título principal no puede estar vacío.')
        return self


class TextItem(ContentModel):
    title: Title
    description: Description


ThreeItems = Annotated[list[TextItem], Field(min_length=3, max_length=3)]


class History(ContentModel):
    enabled: bool
    eyebrow: Note
    title: Title
    description: Description
    pillars: ThreeItems


class Catalog(ContentModel):
    eyebrow: Note
    title: Title
    description: Description
    note: Note
    emptyText: Description


class Catalogs(ContentModel):
    budin: Catalog
    sweets: Catalog


class Ordering(ContentModel):
    enabled: bool
    eyebrow: Note
    title: Title
    description: Description
    steps: ThreeItems
    guaranteeEnabled: bool
    guaranteeTitle: Title
    guaranteeDescription: Description
    guaranteeSignature: Label


class Events(ContentModel):
    enabled: bool
    eyebrow: Note
    title: Title
    description: Description
    button: Label
    responseNote: Note


class Footer(ContentModel):
    description: Description
    motto: Note
    deliveryTitle: Title
    deliveryDescription: Description
    deliveryNote: Note
    contactTitle: Title
    sealTitle: Title
    sealHeading: Title
    sealDescription: Description
    copyright: Note


class Contact(ContentModel):
    whatsappNumber: Annotated[str, StringConstraints(min_length=8, max_length=40)]
    email: Annotated[str, StringConstraints(strip_whitespace=True, max_length=254)]
    hours: Title
    instagram: Annotated[str, StringConstraints(strip_whitespace=True, max_length=31)]
    generalMessage: Message
    eventsMessage: Message
    productMessage: Message

    @field_validator('whatsappNumber')
    @classmethod
    def valid_phone(cls, value):
        value = value.strip()
        if value.startswith('+'):
            value = value[1:]
        value = re.sub(r'[\s()\-]', '', value)
        if not re.fullmatch(r'[1-9][0-9]{7,14}', value):
            raise ValueError('Ingresá de 8 a 15 dígitos con código de país.')
        return value

    @field_validator('email')
    @classmethod
    def valid_email(cls, value):
        if value and not re.fullmatch(r'[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+', value):
            raise ValueError('Ingresá un email válido o dejalo vacío.')
        return value

    @field_validator('instagram')
    @classmethod
    def valid_instagram(cls, value):
        value = value.removeprefix('@')
        if value and not re.fullmatch(r'[A-Za-z0-9_.]{1,30}', value):
            raise ValueError('Ingresá solo el usuario de Instagram, sin URL.')
        return value

    @field_validator('productMessage')
    @classmethod
    def valid_template(cls, value):
        if value.count('{producto}') != 1 or re.search(r'[{}]', value.replace('{producto}', '')):
            raise ValueError('Incluí exactamente una variable {producto}, sin otras variables.')
        return value


class SiteContent(ContentModel):
    announcement: Announcement
    brand: Brand
    hero: Hero
    history: History
    catalogs: Catalogs
    ordering: Ordering
    events: Events
    footer: Footer
    contact: Contact


SECTIONS = {name: info.annotation for name, info in SiteContent.model_fields.items()}
CONTENT_ID = 'public-site'
SCHEMA_VERSION = 1


def default_content():
    path = Path(__file__).with_name('site_content_defaults.json')
    return SiteContent.model_validate(json.loads(path.read_text(encoding='utf-8'))).model_dump()


def validate_document(document):
    if not document or document.get('schema_version') != SCHEMA_VERSION:
        raise RuntimeError('La versión del contenido del sitio no es compatible. No se sobrescribieron sus datos.')
    try:
        SiteContent.model_validate(document['content'])
        if type(document['revision']) is not int or document['revision'] < 1:
            raise ValueError()
    except (KeyError, ValidationError, ValueError):
        raise RuntimeError('El contenido guardado no tiene el formato esperado. Restaure o migre una copia antes de iniciar.') from None
    return document


async def initialize_content(database):
    collection = database['site_content']
    try:
        await collection.update_one({'_id': CONTENT_ID}, {'$setOnInsert': {
            'schema_version': SCHEMA_VERSION, 'revision': 1,
            'updated_at': datetime.now(timezone.utc), 'content': default_content(),
        }}, upsert=True)
    except DuplicateKeyError:
        # Otro proceso ganó la inicialización del mismo documento.
        pass
    return validate_document(await collection.find_one({'_id': CONTENT_ID}))
