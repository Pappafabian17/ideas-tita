from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError
from pydantic import BaseModel, Field
from ..db import get_db
from ..security import verify_password, create_access_token, decode_token

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl='/api/auth/login')


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=64)
    password: str = Field(min_length=8, max_length=128)


class Token(BaseModel):
    access_token: str
    token_type: str = 'bearer'


async def get_admin(db=Depends(get_db), token: str = Depends(oauth2_scheme)):
    try:
        payload = decode_token(token)
        username = payload.get('sub')
        if not isinstance(username, str) or not username:
            raise JWTError()
    except JWTError:
        raise HTTPException(status_code=401, detail='La sesión venció o no es válida.') from None
    user = await db['users'].find_one({'username': username, 'role': 'admin'})
    if not user:
        raise HTTPException(status_code=401, detail='La sesión venció o no es válida.')
    return user


@router.get('/me')
async def session(admin=Depends(get_admin)):
    return {'username': admin['username']}


@router.post('/login', response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db=Depends(get_db)):
    user = await db['users'].find_one({'username': form_data.username, 'role': 'admin'})
    if not user or not verify_password(form_data.password, user['password']):
        raise HTTPException(status_code=400, detail='Usuario o contraseña incorrectos.')
    return {'access_token': create_access_token(user['username']), 'token_type': 'bearer'}