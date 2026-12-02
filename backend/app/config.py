"""Configuración independiente del directorio de ejecución."""
import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND_DIR / '.env')


@dataclass(frozen=True)
class Settings:
    secret: str
    mongo_uri: str
    mongo_db: str
    token_seconds: int
    uploads_dir: Path
    recipe_images_dir: Path
    origins: tuple[str, ...]
    image_storage: str


def get_settings():
    secret = os.getenv('JWT_SECRET', '').strip()
    if not secret or secret in {'NO HAY SECRET', 'CAMBIAR_POR_UN_SECRETO_ALEATORIO'}:
        raise RuntimeError('Configure JWT_SECRET con un secreto propio antes de iniciar.')
    try:
        seconds = int(os.getenv('JWT_EXPIRE_SECONDS', '3600'))
        if seconds <= 0:
            raise ValueError
    except ValueError:
        raise RuntimeError('JWT_EXPIRE_SECONDS debe ser un entero positivo.') from None
    directory = Path(os.getenv('UPLOADS_DIR', 'uploads'))
    if not directory.is_absolute():
        directory = BACKEND_DIR / directory
    directory = directory.resolve()
    recipe_directory = Path(os.getenv('RECIPE_IMAGES_DIR', str(directory.parent / 'recipe-images')))
    if not recipe_directory.is_absolute():
        recipe_directory = BACKEND_DIR / recipe_directory
    recipe_directory = recipe_directory.resolve()
    if recipe_directory == directory or directory in recipe_directory.parents:
        raise RuntimeError('RECIPE_IMAGES_DIR debe estar fuera del directorio público UPLOADS_DIR.')
    image_storage = os.getenv('IMAGE_STORAGE', 'local').strip().lower()
    if image_storage not in {'local', 'mongo'}:
        raise RuntimeError('IMAGE_STORAGE debe ser local o mongo.')
    return Settings(
        secret=secret,
        mongo_uri=os.getenv('MONGO_URI', 'mongodb://127.0.0.1:27017'),
        mongo_db=os.getenv('MONGO_DB', 'ideasTita'),
        token_seconds=seconds,
        uploads_dir=directory.resolve(),
        recipe_images_dir=recipe_directory,
        origins=tuple(s.strip() for s in os.getenv('CORS_ORIGINS', 'http://localhost:5173').split(',') if s.strip()),
        image_storage=image_storage,
    )
