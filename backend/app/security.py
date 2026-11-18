import time
from passlib.context import CryptContext
from jose import jwt
from .config import get_settings

pwd_context = CryptContext(schemes=['pbkdf2_sha256'], deprecated='auto')
ALGORITHM = 'HS256'


def verify_password(plain, hashed):
    return pwd_context.verify(plain, hashed)


def get_password_hash(plain):
    return pwd_context.hash(plain)


def create_access_token(sub: str):
    settings = get_settings()
    return jwt.encode({'sub': sub, 'exp': int(time.time()) + settings.token_seconds}, settings.secret, algorithm=ALGORITHM)


def decode_token(token: str):
    return jwt.decode(token, get_settings().secret, algorithms=[ALGORITHM], options={'require_exp': True, 'require_sub': True})