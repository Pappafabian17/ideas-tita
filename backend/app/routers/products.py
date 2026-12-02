from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from typing import Annotated, Optional, List
from pydantic import BaseModel, HttpUrl, Field, StringConstraints, field_validator
from ..categories import require_category
from pymongo import ReturnDocument
from ..images import clean_product_image, store_product_image
from ..db import get_db
from .auth import get_admin
from bson import ObjectId
from datetime import datetime, timezone


router = APIRouter()

ProductCategory = Annotated[str, StringConstraints(min_length=1, max_length=64)]

class ProductIn(BaseModel):
  name:str
  description : Optional[str] = None
  image_url : Optional[HttpUrl] = None
  date : Optional[datetime] = None
  category: ProductCategory
  price: float = Field(ge=0, allow_inf_nan=False)
  badge: Optional[str] = None
  tags: Optional[List[str]] = None
  presentation: Optional[str] = None

  @field_validator('name')
  @classmethod
  def valid_name(cls, value):
    value = value.strip()
    if not value:
      raise ValueError('El nombre no puede estar vacío.')
    return value

  @field_validator('price', mode='before')
  @classmethod
  def numeric_price(cls, value):
    if isinstance(value, bool):
      raise ValueError('El precio debe ser un número.')
    return value
class  ProductOut(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    image_path: Optional[str] = None
    date: Optional[datetime] = None
    created_at: datetime
    category: ProductCategory
    price: float
    badge: Optional[str] = None
    tags: Optional[List[str]] = None
    presentation: Optional[str] = None

def to_out(doc) -> ProductOut:
  return ProductOut(
    id=str(doc["_id"]),
    name=doc["name"],
    description = doc.get("description"),
    image_url = doc.get("image_url"),
    image_path = doc.get("image_path"),
    date = doc.get("date"),
    created_at = doc["created_at"],
    category = doc["category"],
    price = doc["price"],
    badge = doc.get("badge"),
    tags = doc.get("tags"),
    presentation = doc.get("presentation"),
  )

class PublicProductOut(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    category: ProductCategory
    price: float
    badge: Optional[str] = None
    tags: Optional[List[str]] = None
    presentation: Optional[str] = None

def resolve_public_image_url(doc) -> Optional[str]:
  if doc.get("image_url"):
    return doc["image_url"]
  if doc.get("image_path"):
    filename = str(doc['image_path']).replace('\\', '/').split('/')[-1]
    return f"/uploads/{filename}"
  return None

def to_public_out(doc) -> PublicProductOut:
  return PublicProductOut(
    id=str(doc["_id"]),
    name=doc["name"],
    description = doc.get("description"),
    image_url = resolve_public_image_url(doc),
    category = doc["category"],
    price = doc["price"],
    badge = doc.get("badge"),
    tags = doc.get("tags"),
    presentation = doc.get("presentation"),
  )



@router.get("/", response_model=List[ProductOut])
async def list_products(admin=Depends(get_admin), db=Depends(get_db)):
    cursor = db["products"].find().sort("created_at", -1)
    items: List[ProductOut] = []
    async for doc in cursor:
      items.append(to_out(doc))
    return items
  
@router.post("/", response_model=ProductOut)
async def create_product(data: ProductIn, admin=Depends(get_admin), db=Depends(get_db)):
  await require_category(db, data.category)
  prod = {
    "name": data.name,
    "description": data.description,
    "image_url": str(data.image_url) if data.image_url else None,
    "date": data.date,
    "created_at": datetime.now(timezone.utc),
    "category": data.category,
    "price": data.price,
    "badge": data.badge,
    "tags": data.tags,
    "presentation": data.presentation,
  }
  res = await db["products"].insert_one(prod)
  doc = await db["products"].find_one({"_id":res.inserted_id})
  return to_out(doc)


@router.get("/public", response_model=List[PublicProductOut])
async def list_public_products(category: Optional[ProductCategory] = None, db=Depends(get_db)):
    if category is not None:
      await require_category(db, category, ('query', 'category'))
    query = {"category": category} if category else {}
    cursor = db["products"].find(query).sort("created_at", -1)
    items: List[PublicProductOut] = []
    async for doc in cursor:
      items.append(to_public_out(doc))
    return items


@router.get("/{id}", response_model=ProductOut)
async def get_product(id:str, admin=Depends(get_admin), db = Depends(get_db)):
  try:
    oid = ObjectId(id)
  except Exception:
    raise HTTPException(status_code=400,detail="Id invalido")
  doc = await db["products"].find_one({"_id":oid})
  if not doc:
    raise HTTPException(status_code=404 , detail="No se encontro el producto")
  return to_out(doc)


@router.put("/{id}", response_model=ProductOut)
async def update_product(id:str, data: ProductIn, admin= Depends(get_admin), db= Depends(get_db)):
  await require_category(db, data.category)
  try:
    oid = ObjectId(id)
  except Exception:
    raise HTTPException(status_code=400, detail="Id invalido")
  update = {
    "name": data.name,
    "description" : data.description,
    "image_url": str(data.image_url) if data.image_url else None,
    "date":data.date,
    "category": data.category,
    "price": data.price,
    "badge": data.badge,
    "tags": data.tags,
    "presentation": data.presentation,
  }
  if 'image_url' not in data.model_fields_set:
    update.pop('image_url')
  doc = await db["products"].find_one_and_update(
    {"_id": oid}, {"$set": update}, return_document=ReturnDocument.AFTER)
  if not doc:
    raise HTTPException(status_code=404, detail="No se encontro el producto")
  return to_out(doc)

@router.delete("/{id}")
async def delete_product(id:str, admin = Depends(get_admin), db=Depends(get_db)):
  try:
    oid = ObjectId(id)
  except Exception:
    raise HTTPException(status_code=400, detail="Id invalido")
  previous = await db["products"].find_one_and_delete({"_id":oid})
  if previous is None:
    raise HTTPException(status_code=404, detail="Not found")
  await clean_product_image(db, previous.get("image_path"))
  return {"ok" :True}


@router.post("/{id}/image", response_model=ProductOut)
async def upload_image(id: str, file: UploadFile = File(...), admin=Depends(get_admin), db=Depends(get_db)):
    try:
        oid = ObjectId(id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid id")
    doc = await store_product_image(db, oid, file)
    return to_out(doc)
