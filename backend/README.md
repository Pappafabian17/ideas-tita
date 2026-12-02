# Backend de Ideas Tita

## Recetas: borradores, publicación y fotografías

Las recetas se guardan en `recipes`, con UUID estable, revisión, borrador `working` e instantánea `published`. Guardar el borrador nunca cambia una publicación; publicar valida completitud y copia el borrador atómicamente. Retirar conserva el borrador. No hay eliminación definitiva ni migración de productos o categorías comerciales.

El título admite 1–160 caracteres; descripción opcional hasta 2000; hasta 100 ingredientes de 1–400 caracteres y 100 pasos de 1–4000. Hasta 12 etiquetas de 1–50, con equivalencia NFKC/espacios/casefold, y orden entero 0–1000000. Máximo total 100000 caracteres. Los borradores admiten listas vacías; publicar requiere imagen, ingrediente y paso. El contenido es texto literal; se rechazan campos desconocidos.

API bajo `/api/recipes`:

- Público: GET `/public` (resúmenes, filtro `tag`), `/public/tags`, `/public/{id}` y `/public/{id}/image`. Solo instantáneas publicadas; nunca revisión, borrador ni ruta de archivo. Orden por posición publicada, fecha de creación e ID; filtro vacío de coincidencias devuelve 200 con lista vacía.
- Administración: GET/POST `/`, GET/PUT `/{id}`, POST `/{id}/publish`, POST `/{id}/unpublish`. PUT envía campos completos y revisión; las acciones envían `{revision}`. El alta devuelve 201; las demás respuestas correctas, 200.
- Foto: POST `/{id}/image` con multipart `file` y `revision`; GET `/{id}/image` autenticado devuelve bytes privados. Nunca enviar el JWT en una URL. El cliente obtiene un blob y revoca su URL temporal al terminar.
- Errores: 401 sin sesión, 404 inexistente/no publicado, 409 revisión obsoleta, 422 datos inválidos o publicación incompleta, 413 foto excesiva, 503 persistencia no disponible. Lecturas y escrituras correctas usan `Cache-Control: no-store`.

Cada guardado, subida, publicación o retiro incrementa revisión. El cliente debe encadenar las revisiones confirmadas. Si falla una imagen después del alta, reintentar sobre el ID creado. Si se pierde la respuesta del alta, revisar el listado antes de repetir. Un conflicto no permite sobrescribir automáticamente: copiar lo necesario antes de recargar.

`RECIPE_IMAGES_DIR` elige un directorio privado, por defecto `recipe-images` junto a uploads. No puede estar dentro de `UPLOADS_DIR`. Admite los mismos JPEG/PNG/WebP reales, hasta 5 MiB y 25 millones de píxeles. Los nombres no son editables por el cliente. Los endpoints comprueban autenticación o publicación antes de servir bytes; retirar una publicación vuelve su endpoint de foto público a 404. Un reemplazo de borrador conserva la foto publicada anterior. La limpieza respeta referencias de ambos estados; un fallo se registra para reconciliación.

Antes de respaldar, detener escritores. `python -m app.migrate_uploads --apply` incluye todas las colecciones y copia el directorio privado a `recipe-images` dentro del respaldo. Esos archivos siguen siendo privados: no copiarlos a `/uploads`. Para restaurar, importar Extended JSON con `bson.json_util.loads` en una base vacía y copiar esa carpeta a un directorio privado nuevo; apuntar `RECIPE_IMAGES_DIR` allí y verificar fotos privadas/públicas, usuarios y contenido antes de elegir la restauración. `test_backup_restore_private_files` verifica ese ciclo en una base exclusiva. El rollback conserva colección y medios; nunca los elimina automáticamente.

## Instalación y configuración

### Fotos persistentes en MongoDB Atlas

En Render configurá `IMAGE_STORAGE=mongo` junto con `MONGO_URI` y `MONGO_DB`. El backend guarda las nuevas subidas en la colección `images` de esa base. Las fotos de productos conservan la ruta `/uploads/{nombre}` y las de recetas se entregan por sus endpoints públicos o autenticados según el estado de publicación. En desarrollo local el valor predeterminado es `IMAGE_STORAGE=local`.

Si ya hay contenido local, respaldá la base y las carpetas de imágenes, detené las escrituras e importá las colecciones a la base de destino. Desde `backend`, con `MONGO_URI` y `MONGO_DB` apuntando al destino y con `UPLOADS_DIR` y `RECIPE_IMAGES_DIR` apuntando a las carpetas originales, ejecutá primero `python -m app.import_images` para comprobar referencias y estimar espacio. Después ejecutá `python -m app.import_images --apply`. El comando importa las fotos de productos y las versiones de borrador y publicación de recetas, conserva los nombres de referencia y se puede repetir tras un corte. Si el inventario reporta archivos históricos faltantes, recuperalos en su carpeta canónica antes de aplicar.

Activá el modo MongoDB después de importar las fotos y verificá el catálogo, las recetas publicadas y el acceso autenticado a los borradores. Para respaldos de ese modo, incluí la colección `images` junto con las demás colecciones.

Python 3.11.5 y MongoDB 8 se comprobaron durante la estabilización. En PowerShell, desde `backend`:

```powershell
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
```

Copiá el secreto generado al valor JWT_SECRET de tu .env. No ejecutes Copy-Item si ya existe un .env: conservá sus datos. El backend carga ese archivo desde su ubicación absoluta, sin depender de dónde se inicia. Las variables del proceso tienen prioridad.

MONGO_URI/MONGO_DB eligen la base; JWT_SECRET es obligatorio (el valor provisional es rechazado); JWT_EXPIRE_SECONDS es positivo; CORS_ORIGINS es una lista separada por comas; UPLOADS_DIR es absoluto o relativo a backend.

Desde la raíz, `docker compose up -d mongo` inicia una base local persistente en 27017. No se borra su volumen al detener el contenedor. Para diagnosticar: `docker compose ps` y `docker compose logs mongo`. El backend comprueba conectividad antes de aceptar solicitudes y no muestra la URI con credenciales en sus errores.

## Primera administradora y sesión

Desde backend: `.venv\Scripts\python.exe -m app.bootstrap`. El comando pide usuario y contraseña oculta dos veces. Requiere usuario de 3 a 64 caracteres y contraseña de 8 a 128. Si existe una administradora no cambia sus credenciales; dos inicializaciones concurrentes no pueden crear dos cuentas. Si encuentra varias cuentas históricas, se detiene sin borrar ninguna.

El registro público POST /api/auth/signup ya no existe. Las cuentas previas siguen funcionando. Iniciá sesión en /admin/login. GET /api/auth/me comprueba el JWT y la cuenta; el panel espera esa comprobación. Un 401 en gestión elimina el token local y solicita login nuevamente. Un error de red ofrece reintento y no descarta credenciales. Cerrar sesión elimina el token local.

## Arranque

Desde backend:

```powershell
.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000
```

Desde la raíz:

```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --app-dir backend --host 127.0.0.1 --port 8000
```

El uso de --factory es obligatorio. Los archivos se sirven por /uploads desde el directorio configurado.

## Contrato de productos e imágenes

Las escrituras requieren nombre con contenido (se recortan espacios) y precio finito mayor o igual a cero. Los errores de datos devuelven 422 sin escrituras. La categoría debe ser un ID registrado en categories, incluidas las históricas budin y cosa-dulce. El filtro público valida el mismo registro: una categoría conocida sin productos devuelve 200 con lista vacía; una desconocida devuelve 422.

PUT /api/products/{id}: omitir image_url conserva su valor; enviarlo como null elimina la referencia externa; enviar una URL válida la reemplaza. Subir una imagen nueva reemplaza la imagen efectiva y limpia la URL externa.

POST /api/products/{id}/image: JPEG, PNG o WebP reales, máximo 5 MiB inclusive y 25 millones de píxeles. Se verifica contenido, no extensión ni MIME declarado. Exceso de bytes: 413. Archivo vacío, corrupto, incompatible o exceso de píxeles: 422. Producto inexistente: 404 sin persistir archivos. Fallos de escritura/asociación preservan la imagen anterior.

## Respaldo y migración de uploads

Desde backend, `.venv\Scripts\python.exe -m app.migrate_uploads` informa cantidades y referencias faltantes sin escribir. Con `--apply` respalda las colecciones en Extended JSON y ambos directorios de imágenes en backend/backups/<fecha>, y copia imágenes al directorio canónico sin sobrescribir ni borrar originales. Los respaldos incluyen hashes de contraseñas: son privados y están excluidos de Git.

Las ubicaciones históricas son backend/uploads y backend/backend/uploads. Si un mismo nombre contiene datos diferentes, la copia se detiene y requiere resolver la colisión. Las referencias históricas se sirven por el nombre final del archivo; no se modifican automáticamente los documentos.

Antes de migrar una base en uso, detené las escrituras para obtener un respaldo consistente. Para restaurar, usá una base vacía y `bson.json_util.loads` para importar cada colección JSON con sus tipos originales; copiá los archivos respaldados a un directorio de prueba, comprobá todas las URLs y recién después elegí ese directorio con UPLOADS_DIR. No importes sobre la base activa.

Si el proceso cae entre guardar el archivo y asociarlo, puede quedar un archivo huérfano. Compará los nombres finales de image_path en products con el inventario de uploads. Respaldá y revisá los archivos sin referencia antes de retirarlos; nunca borres automáticamente archivos desconocidos. Un fallo de limpieza se registra como reconciliación pendiente.

## Pruebas aisladas

Iniciá una instancia exclusiva (no usa ni modifica ideasTita):

```powershell
docker run -d --name ideas-tita-stability-test -p 127.0.0.1:27018:27017 mongo:8
.venv\Scripts\python.exe -m pytest -q
```

Si ya existe el contenedor: `docker start ideas-tita-stability-test`. Las pruebas crean bases ideastita_test_<identificador> y solo eliminan esas bases. TEST_MONGO_URI permite seleccionar otra instancia exclusiva. No uses la URI de producción. Para detener sin borrar datos: `docker stop ideas-tita-stability-test`.
## Contenido comercial del sitio

Los textos iniciales se capturan en app/site_content_defaults.json y se validan con app/site_content.py. Correspondencia: announcement → AnnouncementBar; brand → Header y rótulos compartidos; hero → Hero; history → Philosophy; catalogs → valores históricos para migración; ordering → ComoEncargar; events → EventosBanner; footer → Footer; contact → enlaces y contacto. Los títulos, textos y rótulos de categorías se leen ahora de categories. Estos valores siguen siendo provisionales: deben revisarse comercialmente.

El número inicial es el que ya usaban los enlaces (5491140000000); el display contradictorio previo se reemplaza por + y esos mismos dígitos. El mensaje general inicial es una consulta neutra. No se incorporó ningún contacto real confirmado. Las fotos y los iconos no se editan aquí.

Al arrancar, se crea un solo documento public-site de schema_version=1 en site_content únicamente si no existe. Reinicios e inicializaciones concurrentes no restauran defaults sobre contenido guardado. Una versión desconocida o contenido mal formado detiene el arranque para su revisión sin sobrescribirlo.

API:
- GET /api/site-content/public: sin token; devuelve {content} y Cache-Control: no-store.
- GET /api/site-content/: administradora; devuelve {content, revision, schema_version, updated_at}.
- PUT /api/site-content/sections/{section}: administradora; cuerpo {revision, data}, donde data incluye todos los campos de la sección. Publica inmediatamente y devuelve el documento actualizado.
- 401: sesión inválida. 404: sección desconocida. 422: campo inválido. 409: otra edición cambió la revisión. 503: contenido/base no disponible.

Cada escritura publica una sección completa de forma atómica, incrementando la revisión global. Dos solicitudes con igual revisión no pueden sobrescribirse: una recibe 409. Incluso si editaron secciones diferentes, deben recargar y comparar antes de reintentar. El contenido de otras secciones no se reemplaza.

El teléfono se normaliza a 8–15 dígitos internacionales; no se agrega código de país. Email e Instagram admiten vacío. La plantilla de producto requiere exactamente {producto} una vez y ninguna otra variable. Todos los textos son literales, sin HTML ejecutable.

### Respaldo de site_content

La herramienta app.migrate_uploads --apply ya respalda todas las colecciones, incluida site_content, en Extended JSON. Para respaldar y restaurar solo el contenido, desde backend y con las escrituras detenidas:

```powershell
.venv\Scripts\python.exe -c "from pymongo import MongoClient; from bson.json_util import dumps; from pathlib import Path; from app.config import get_settings; s=get_settings(); c=MongoClient(s.mongo_uri); p=Path('backups/site-content-copy.json'); p.parent.mkdir(exist_ok=True); p.write_text(dumps(list(c[s.mongo_db].site_content.find())),encoding='utf-8'); c.close()"
```

Elegí un archivo nuevo para cada respaldo (el comando de ejemplo escribe ese archivo). Conservá su carácter privado. Para verificar una restauración, importá mediante bson.json_util.loads en una base de prueba nueva, validá el documento con validate_document y comprobá el contenido. No reemplaces documentos de una base activa ni colecciones products/users. La suite test_site_content.py realiza esa restauración aislada y verifica que productos y cuentas permanezcan iguales. La vuelta al código anterior conserva la colección; nunca se la borra automáticamente.

## Categorías administrables

Las categorías se guardan en una colección independiente. Sus IDs son inmutables: budin y cosa-dulce conservan sus referencias; las nuevas usan UUID. Renombrar no modifica productos, imágenes ni anclas públicas. No hay eliminación ni desactivación de categorías en esta etapa.

- GET /api/categories/public: público, lista ordenada sin revisión, fechas ni clave normalizada; Cache-Control: no-store.
- GET /api/categories/: sesión válida, lista con revisión y fechas.
- POST /api/categories/: sesión válida, crea y devuelve 201.
- PUT /api/categories/{id}: sesión válida, campos completos más revision; devuelve 200 e incrementa la revisión de forma atómica.
- Errores: 401 sesión, 404 ID inexistente, 422 datos inválidos, 409 nombre duplicado o revisión desactualizada, 503 base no disponible. No existe DELETE.

Campos: name (1–200), navigationLabel (0–80, vacío usa name), description (0–2000), eyebrow/note (0–200), emptyText (1–2000), position (entero 0–1000000). Se recortan espacios extremos. Los nombres únicos se comparan con Unicode NFKC, espacios internos colapsados y casefold; no se eliminan acentos. El índice único y la revisión condicional garantizan un solo ganador en altas equivalentes o ediciones simultáneas. Orden: position, created_at, ID. Todos los textos son literales.

Ante 409, conservar los campos locales, consultar el registro guardado y decidir qué copiar antes de recargar. Ante pérdida de respuesta de un alta, revisar el listado antes de repetirla: puede haberse guardado. Una edición de resultado desconocido debe recargarse para recuperar la revisión actual. Nunca se informa éxito sin confirmación del servidor.

### Primera migración del registro

1. Detener todas las instancias escritoras del backend. Mantener MongoDB activo.
2. Respaldar todas las colecciones en un directorio nuevo mediante app.migrate_uploads --apply (también incluye categories), o un dump consistente de MongoDB, y conservar las imágenes. No publicar los respaldos.
3. Ejecutar el preflight desde backend, sin iniciar el servidor antiguo:

```powershell
.venv\Scripts\python.exe -m app.check_categories
```

El preflight lee site_content; si aún no existe, evalúa los valores iniciales sin guardarlos. Detecta nombres equivalentes y productos con referencias desconocidas antes de escribir categorías. Si falla, revisar el respaldo y corregir los datos de forma deliberada; no asigna categorías automáticamente ni elimina registros.

4. Iniciar una sola instancia nueva y verificar /api/categories/public. Se crean únicamente las categorías históricas faltantes con los títulos, descripciones, textos y rótulos publicados en site_content. Los valores se copian con setOnInsert; repetir, reiniciar o arrancar concurrentemente conserva ediciones. Después habilitar las demás instancias nuevas.

site_content conserva schema_version=1, catalogs y brand.budinLabel/sweetsLabel para respaldo y compatibilidad de lectura. Ya no alimentan el catálogo. PUT de catalogs devuelve 409 orientando a Categorías. Cambiar cualquiera de esos dos rótulos en brand rechaza toda la escritura con 409; guardar los demás campos con sus valores heredados intactos sigue funcionando. No volver a desplegar un backend que sólo acepte dos categorías sobre una base con categorías nuevas.
