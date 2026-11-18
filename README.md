# Ideas Tita

Sitio público y panel administrador con React, FastAPI y MongoDB. Los pedidos se realizan por WhatsApp.

## Desarrollo local en Windows

Requisitos comprobados: Node 24.14.0, npm 11.9.0, Python 3.11.5 y Docker Desktop con contenedores Linux (o MongoDB 8 instalado). Abrí PowerShell en la raíz del proyecto.

1. Iniciá MongoDB: `docker compose up -d mongo`.
2. Prepará el backend siguiendo [backend/README.md](backend/README.md). Copiá su ejemplo de entorno, generá un secreto propio e inicializá la administradora solo si todavía no existe.
3. Desde la raíz: `backend\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --app-dir backend --host 127.0.0.1 --port 8000`.
4. En otra terminal: `cd frontend`, `npm ci`, `npm run dev`.
5. Abrí http://localhost:5173 y http://localhost:5173/admin/login. La documentación de la API está en http://127.0.0.1:8000/docs.

No copies comandos de inicialización sobre una base ajena. Los ejemplos no contienen credenciales reales. No reemplaces un `.env` existente; completá solamente las variables que falten.

## Verificación

- Backend: desde `backend`, `.venv\Scripts\python.exe -m pytest -q`. Requiere la instancia separada de pruebas en 27018 descrita en su README.
- Frontend: desde `frontend`, `npm run test`, `npm run build` y `npm run lint`.
- Navegador: desde `frontend`, `npm run test:e2e` (instalar Chromium una vez con `npx playwright install chromium`).
- Evidencia y pasos manuales: [VERIFICACION.md](VERIFICACION.md).

La instalación con NVM debe exponer `node` y `npm` en PATH. En esta máquina también están disponibles como `C:\Program Files\nodejs\node.exe` y `npm.cmd`. Dentro del sandbox del agente puede ser necesario ejecutar con acceso ampliado: eso no significa que falte Node.

## Etapas siguientes

La estabilización está archivada y el editor de contenido se encuentra en `/admin/contenido`. Permite previsualizar, cancelar y publicar textos por sección. Las categorías se crean y editan en `/admin/categorias`, se eligen en Productos y aparecen automáticamente en el sitio público. El libro público está en `/recetas`; sus recetas se cargan como borradores y se publican desde `/admin/recetas`. Los datos comerciales e imágenes provisionales deben revisarse antes de publicar.
