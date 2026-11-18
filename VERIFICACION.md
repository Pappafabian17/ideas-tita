# Libro de recetas — 3 de noviembre de 2026

Cambio `add-interactive-recipe-book`, con rutas `/recetas` y `/admin/recetas` y gestión de borradores/publicaciones desde FastAPI/MongoDB.

| Área | Verificación | Resultado |
| --- | --- | --- |
| Backend | Desde backend, `.venv/Scripts/python.exe -m pytest tests -q` | 98 correctas; incluye 22 nuevas de recetas |
| Frontend | Desde frontend, `npm run test` | 44 correctas |
| Navegador integrado | `npm run test:e2e`, MongoDB aislado y Chromium a 360/1440 | 30 correctos |
| Ajustes finales del libro | `npx playwright test recipes.spec.js` | 10 correctos |
| Transiciones repetidas | `npx playwright test recipes.spec.js -g "receta larga" --repeat-each 3` | 6 correctas entre móvil y escritorio |
| Compilación y estilo | `npm run build`, `npm run lint` | Correctos |
| OpenSpec | `openspec validate add-interactive-recipe-book --strict` | Correcto |

Las pruebas backend cubren límites y excesos, listas ordenadas, etiquetas equivalentes, validación, respuestas 401/404/409/413/422/503, publicación atómica y concurrencia. Guardar o subir una foto al borrador conserva la publicación anterior; republicar cambia la instantánea; retirar conserva los datos privados y sus medios. Se comprobó persistencia tras reiniciar y restauración de colecciones, cuentas y ambas fotos desde un respaldo aislado. Los fallos de subida conservan referencias y limpian el archivo nuevo.

Las pruebas de interfaz verifican reordenar pasos, envío único, cadena de revisiones, guardado incompleto sin publicar, cancelación, altas inciertas, conservación ante validación/conflicto/red y recarga explícita. Los recorridos reales agregan foto privada en vista previa, publicación/republicación/retiro, tapa cerrada, apertura inmediata, arrastre completo y cancelado, avance/retroceso táctil, múltiples hojas, un paso largo, zoom, resize, teclado, 24 etiquetas y 35 entradas de índice, errores y motor alternativo sin animación. Los recorridos anteriores de productos, categorías y contenido también pasan.

Se revisaron capturas de portada y polaroid en móvil/escritorio. Se centró la tapa cerrada en escritorio y se evitó dejar un encabezado de preparación sin su primer paso al final de una hoja. El adaptador encapsula page-flip 2.0.7 y limpia el render loop, timers y listeners al desmontarse o cambiar tamaño. Se corrigió un evento de página inicial que podía regresar a la tapa al combinar resize y movimiento reducido; se verificó con seis repeticiones. Solo se hidrata contenido de hojas cercanas; índice y pestañas permanecen fuera del DOM animado. El modo normal conserva el pliegue interactivo; movimiento reducido y Lectura simple ofrecen el mismo contenido sin exigir gestos.

Evidencia local: `.test-artifacts/recipes-backend-final.log`, `recipes-unit-final.log`, `recipes-e2e-all.log`, `recipes-e2e-final.log`, `recipes-gestures-final.log`, `recipes-build-final.log` y `recipes-lint-final.log`. Capturas conservadas en `.test-artifacts/recipe-captures/`: `{mobile,desktop}-recipe-cover.png`, `-recipe-polaroid.png` y `-recipe-tabs.png`; también hay capturas de tapa local con centrado comprobado. Playwright renueva su carpeta de resultados al ejecutar otra suite, por eso se conserva una copia de la revisión.

La base local se respaldó sin escritores activos en `backend/backups/20261104T002747390048Z` (nombre en UTC). Después del arranque se compararon íntegramente products, categories, site_content y users con sus Extended JSON: coinciden. El producto real y sus imágenes se conservaron; existen 0 recetas locales. No se usaron credenciales reales en pruebas. Las rutas pública y administrativa responden desde la aplicación local en 5173, con API en 8000.

Prueba manual: iniciar sesión, abrir Recetas y crear un borrador con título; agregar foto, ingredientes, pasos y etiquetas; revisar Vista previa y Publicar. En `/recetas`, abrir la tapa, elegir la receta y pasar hojas desde una esquina o con controles. Editar y guardar borrador: una visita nueva conserva lo publicado anterior hasta Publicar otra vez. Retirar publicación lo quita del libro y conserva el borrador. Para conflictos, abrir una receta en dos pestañas, guardar una y comprobar que la otra exige recargar antes de sobrescribir.

Las secciones siguientes conservan evidencia histórica.

# Categorías administrables — 3 de noviembre de 2026

Cierre de OpenSpec: requisitos sincronizados en las cinco capacidades afectadas, seis specs principales validadas sin errores y cambio archivado en `openspec/changes/archive/2026-11-03-add-manageable-product-categories`, con las 18 tareas completas y su metadata conservada.

Cambio: `add-manageable-product-categories`. El panel incorpora `/admin/categorias`; el selector de productos, el catálogo, sus menús y la vista previa consumen el registro persistido. No se agregaron eliminación ni desactivación.

- Backend: 76 pruebas correctas con MongoDB aislado en 27018. Incluyen límites de campos, Unicode/NFKC, nombres equivalentes, orden, autenticación, respuestas 404/422/409/503, metadatos públicos, carreras de altas y revisiones, filtros y referencias de productos, migración repetida/concurrente y compatibilidad del contenido heredado.
- Reinicio: después de crear Tartas, subir una imagen y editar nombre/texto/orden, una nueva instancia conserva la categoría y su ancla. El producto y el contenido general permanecen iguales y los bytes de la imagen siguen disponibles.
- Frontend: 36 pruebas correctas. Incluyen envío único, cancelación, navegación con cambios, conservación de campos ante 422/409/503/red, recarga explícita, altas inciertas, selector dinámico y recuperación, anclas, orden, menú y fuente única de textos de categorías.
- Navegador: 20 recorridos correctos a 360 y 1440 píxeles. Crear Tartas, asociar producto e imagen, mostrarlo, renombrar y editar descripción/orden, conservar el producto completo y mostrar el registro en vista previa. También conflictos con otra escritura, sesión vencida/inválida, errores/reintento y 24 categorías adicionales con desplazamiento, teclado, Escape, foco y navegación sin desbordamiento.
- Build, ESLint y validación estricta de OpenSpec correctos. La captura móvil mostró un precio partido; se ajustó la tarjeta para mantener el importe en una línea y se volvió a verificar el recorrido de categorías en ambos tamaños (2 pruebas adicionales correctas). La prueba del selector se amplió para comprobar también el cambio a otra categoría guardada (10 pruebas de categorías correctas).

Evidencia local (excluida de Git): `.test-artifacts/categories-backend2.log`, `categories-unit4.log`, `categories-e2e2.log`, `categories-lint-final.log`, `categories-build-final.log` y `categories-cards-final.log`. Capturas: `frontend/test-results/mobile-categories.png` y `desktop-categories.png`; cada ejecución de Playwright renueva su carpeta de resultados.

Migración local: escritores detenidos y colecciones respaldadas en `backend/backups/categories-20261103T023358067875Z`. El preflight de solo lectura confirmó dos categorías históricas pendientes y ninguna referencia desconocida. El arranque nuevo inicializó el registro desde los textos publicados. Se comprobó que users y site_content coinciden íntegramente con el respaldo, siguen existiendo 0 productos y se crearon las 2 categorías históricas. API y `/admin/categorias` devuelven 200 en los puertos locales 8000/5173. No se crearon productos ni se cambiaron credenciales reales para probar la función. Los recorridos usan una base exclusiva con una cuenta ficticia.

Para probar manualmente: iniciar sesión, abrir Categorías, crear Tartas y guardar; crear un producto con esa categoría; visitar `/` y abrir Catálogo. Editar nombre, descripción y orden, recargar el sitio y comprobar el mismo producto y enlace. Abrir una categoría en dos pestañas, guardar en una y verificar el conflicto en la otra; copiar lo necesario antes de Recargar categoría. Textos complementarios incluye el mensaje sin productos.

Las secciones siguientes conservan evidencia histórica de cambios anteriores.

# Verificación de estabilización

## Actualización: contenido editable

Fecha local: 2 de noviembre de 2026. Cambio: `add-editable-site-content`.

| Área | Comando o recorrido | Resultado actual |
| --- | --- | --- |
| Backend con MongoDB real aislado | `.venv/Scripts/python.exe -m pytest -q` | 55 pruebas correctas |
| Comportamiento frontend | `npm run test` | 26 pruebas correctas |
| Navegador móvil/escritorio | `npm run test:e2e` | 10 recorridos correctos a 360 y 1440 píxeles |
| Compilación y estilo | `npm run build`, `npm run lint` | Correctos |
| OpenSpec | `openspec validate add-editable-site-content --strict` | Correcto |

Las nuevas pruebas verifican las nueve secciones y sus límites, rechazo de campos desconocidos, título compuesto, teléfono/email/Instagram, plantilla de producto, lectura pública sin metadatos, escrituras protegidas, actualización atómica por sección, conflictos 409, errores 422/503 y conservación de datos. Se probaron inicialización repetida/concurrente, versión de contenido no soportada, reinicio posterior a edición y restauración de site_content en otra base sin modificar productos ni cuentas.

En interfaz se comprobaron carga/error/reintento sin contactos alternativos, texto HTML mostrado literalmente, bloques ocultos y enlaces de historia omitidos, mensajes con caracteres especiales, guardado sin duplicación de solicitudes y edición conservada ante errores o respuesta perdida. Las pruebas de navegador cubren editar/previsualizar/cancelar/publicar anuncio, presentación, historia y contacto; ocultar/reactivar historia; dos pestañas en conflicto; comparar sin sobrescribir; permanecer/descartar al navegar; volver atrás; cancelar cierre voluntario de sesión y redirigir por 401 sin quedar bloqueado.

La vista previa se verificó con los componentes públicos reales dentro de un iframe de 360/1440 píxeles. Abrirla no modifica contenido público y sus enlaces no navegan ni abren WhatsApp por click o teclado. Se revisaron capturas móviles de vista previa y formulario; también se comprobó que textos largos no ensanchan la página ni la vista móvil. Las capturas reproducibles quedan en frontend/test-results (excluido de Git).

Antes del primer arranque local con este cambio se ejecutó el respaldo de colecciones e imágenes en `backend/backups/20261103T020103611229Z`, conservando originales. Luego el backend inicializó las nueve secciones y `GET /api/site-content/public` respondió 200 con Cache-Control: no-store. El .env existente no cambió y no se crearon credenciales reales. El número inicial sigue siendo provisional: se tomó el que ya usaban los enlaces y se unificó su presentación visible; la dueña debe revisarlo junto con los textos comerciales.

El editor está en `/admin/contenido`. Su ayuda de uso y los contratos de API se documentan en frontend/README.md y backend/README.md. Guardar publica inmediatamente; no hay borradores persistentes, historial, actualización en tiempo real ni edición de imágenes generales. La estabilización anterior está archivada; este cambio permanece activo para su posterior archivo.

Los resultados de la estabilización que siguen se conservan como registro histórico. Los avisos de dependencias y el seguimiento previo de backend/.env continúan descritos en ese registro. Durante pruebas de conexiones abortadas Windows puede registrar ConnectionResetError; los diez recorridos finalizaron correctamente.

Fecha local: 2 de noviembre de 2026. Cambio: stabilize-bakery-foundation.

## Resultados

| Área | Verificación | Resultado |
| --- | --- | --- |
| Entorno | Node 24.14.0, npm 11.9.0, OpenSpec 1.14.0, Python 3.11.5 | Disponibles |
| Frontend | npm ci, npm run build, npm run lint | Correctos |
| Comportamiento frontend | npm run test | 13 pruebas correctas |
| Backend y MongoDB real | .venv/Scripts/python.exe -m pytest -q | 27 pruebas correctas |
| Navegador | npm run test:e2e | 4 recorridos correctos, Chromium a 360 y 1440 píxeles |
| Arranque desde raíz y backend | Uvicorn con factory y mismo UPLOADS_DIR | /docs y archivo histórico responden 200 desde ambos |
| Specs anteriores | openspec validate --specs | 3 especificaciones correctas |
| Cambio actual | openspec validate stabilize-bakery-foundation --strict | Correcto |

Las pruebas usan una instancia exclusiva de MongoDB 8 en 127.0.0.1:27018 y bases ideastita_test_*; no usan la base local real para escenarios destructivos. Los recorridos de navegador arrancan su propia API en 8001 y Vite en 5174.

## Escenarios cubiertos

- Rechazo de configuración JWT vacía/provisional y diagnóstico de MongoDB inaccesible sin exponer credenciales.
- Inicialización concurrente de administradora, conservación de cuenta existente y detección de varias cuentas históricas.
- Login correcto/incorrecto, token válido, vencido, inválido y usuario inexistente; registro público retirado.
- Comprobación de sesión antes de mostrar gestión; 401 durante una operación, 403, red caída, reintento y respuesta obsoleta.
- Nombres vacíos/de espacios, precios negativos/no numéricos/no finitos, precio cero; rechazo sin escrituras.
- Edición que conserva URL externa al omitir image_url y eliminación explícita mediante null.
- JPEG/PNG/WebP reales, extensión engañosa, corrupción, archivo vacío, límite exacto de 5 MiB y exceso de bytes/píxeles.
- Producto inexistente, fallo de disco y fallo de asociación en MongoDB sin nuevos archivos huérfanos ni pérdida de imagen anterior.
- Reintento de imagen después del alta sin duplicar producto; salida del formulario parcial, refresco del listado y reapertura.
- Alta de resultado desconocido que pide revisar el listado antes de repetir.
- Catálogo en carga/error/vacío y recuperación; menú con teclado, aria-expanded, Escape, foco y cierre al navegar.
- Recorrido integrado: login, alta, imagen fallida y corregida, edición, lectura pública con imagen real, expiración, nuevo login y eliminación.
- Persistencia al reiniciar una aplicación y restauración de datos/imagen en una base y carpeta de prueba.

## Estado local y migración

Docker Desktop fue iniciado. Existe MongoDB local mediante compose en 27017 y una instancia separada de pruebas en 27018. No se creó ninguna administradora real: se conserva el procedimiento interactivo para que la dueña elija sus credenciales.

El inventario local encontró 0 productos, 1 archivo histórico y 0 referencias faltantes. Se ejecutó app.migrate_uploads --apply: el archivo se copió a backend/uploads conservando backend/backend/uploads. El respaldo está en backend/backups/20261103T004727698782Z, excluido de Git. Los hashes del original y la copia coinciden. Ambas formas de arranque devolvieron 200 y 68 bytes para esa imagen.

El entorno virtual anterior se conservó como backend/.venv-legacy-20261102. Los servidores temporales de comprobación se detuvieron; los contenedores MongoDB quedan disponibles para continuar el desarrollo.

## Comprobación manual reproducible

1. Seguir README.md y backend/README.md con una base local propia y un secreto válido.
2. Inicializar la cuenta solo si no existe; abrir /admin/login e ingresar.
3. Crear un producto con imagen inválida: confirmar que informa que los datos ya se guardaron. Elegir una imagen válida y reintentar; debe existir un único producto.
4. Editar su precio y comprobar que conserva la imagen. Abrir el sitio público y probar el enlace de pedido por WhatsApp.
5. Interrumpir la API, comprobar el mensaje de error del catálogo y reintentar después de recuperarla.
6. A 360 px, abrir Menú con teclado, cerrar con Escape, comprobar foco y navegar a cada sección.
7. Usar un token vencido de prueba y comprobar retorno al login. Cerrar sesión también debe impedir acceso directo al panel.

## Límites y seguimiento

- Se probaron datos y cuentas de prueba. La base local real estaba vacía; falta cargar el catálogo y crear la cuenta de la dueña para su uso cotidiano.
- No se publicó ni archivó el cambio. Los contactos y algunas imágenes comerciales siguen siendo provisionales.
- El archivo backend/.env ya estaba versionado antes de este cambio y no fue modificado. Revisar su seguimiento y cualquier credencial histórica antes de publicar el repositorio; .gitignore no elimina archivos que Git ya sigue.
- npm informó 9 avisos de auditoría (6 moderados y 3 altos) durante la instalación. No se ejecutó npm audit fix ni se cambiaron dependencias ajenas al alcance de pruebas; corresponde revisar los avisos antes de publicar.
- La suite de Python emite un aviso de deprecación del adaptador TestClient/httpx; las pruebas pasan.
- Una caída abrupta entre archivo y MongoDB puede requerir reconciliación documentada. No se promete atomicidad entre ambos sistemas.
