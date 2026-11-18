# Tasks

## 1. Persistencia, borradores y publicación

- [x] 1.1 Crear modelos de receta, instantáneas privada/pública, revisión, orden y etiquetas normalizadas; verificar límites/excesos, listas vacías de borrador, elementos inválidos, Unicode, texto literal y campos desconocidos con pruebas backend sin escrituras ante rechazo.
- [x] 1.2 Implementar altas, lectura y edición administrativa bajo /api/recipes con autenticación y revisión condicional; probar 200/201, 401, 404, 409, 422 y 503, repetición de lectura tras reinicio y una sola edición ganadora en concurrencia.
- [x] 1.3 Implementar publicar y retirar con instantánea atómica, validación de receta completa y conservación del borrador; probar que guardar cambios privados conserva la publicación anterior y que publicar una revisión obsoleta o incompleta no la modifica.
- [x] 1.4 Agregar índice/detalle público y etiquetas derivadas solo de publicaciones, filtro y orden estable; probar vacío 200, filtro sin coincidencias, etiquetas equivalentes, borrador conocido 404 y ausencia de revisión, rutas internas y datos privados en respuestas sin token.
- [x] 1.5 Documentar campos, estados, rutas, códigos y revisión en backend/README.md; comprobar contratos contra pruebas de API y verificar que colección/índices nuevos no alteran usuarios, productos, categorías ni contenido existentes.

## 2. Fotografías y respaldo privado

- [x] 2.1 Configurar RECIPE_IMAGES_DIR fuera de montajes públicos y reutilizar validación real de imágenes sin acoplarla a productos; probar JPEG/PNG/WebP válidos, límites de bytes/píxeles, corrupción y rechazo de configuración expuesta por /uploads.
- [x] 2.2 Implementar subida de imagen con revisión y compensación, conservando referencias de borrador/publicación; probar fallo de disco/base, carrera de subidas, edición sin reemplazo y limpieza solo de archivos sin referencias, manteniendo correctas las pruebas de imágenes de productos.
- [x] 2.3 Servir imagen privada autenticada e imagen pública de la instantánea vigente; probar 401/404, URLs conocidas de borradores inaccesibles, reemplazo privado sin cambiar foto pública y retirada de acceso público al despublicar, con Cache-Control: no-store.
- [x] 2.4 Ampliar respaldo/restauración para recetas y medios privados, documentar entorno, pausa y reconciliación en backend/README.md y .env.example; verificar restauración en base/directorio aislados conservando bytes, referencias y datos comerciales previos.

## 3. Gestión administrativa de recetas

- [x] 3.1 Agregar /admin/recetas y navegación protegida con lista de Borrador, Publicada y Con cambios pendientes; probar entrada directa sin sesión, 401 durante gestión, carga/error/reintento y navegación a 360/1440 píxeles.
- [x] 3.2 Crear formulario de título, descripción opcional, foto, etiquetas y orden, con listas editables de ingredientes/pasos y controles Agregar/Quitar/Subir/Bajar; probar orden persistido, edición con teclado, validación y guardado incompleto como borrador sin publicación.
- [x] 3.3 Integrar guardar/subir/publicar/retirar usando siempre ID y revisión confirmados; probar doble envío, imagen fallida y reintento sin alta duplicada, respuesta desconocida, 422/409/red con campos conservados, recarga tras descarte y bloqueo de publicación si falla el guardado previo.
- [x] 3.4 Agregar cancelación y avisos de cambios pendientes en navegación/logout sin bloquear 401; probar permanecer/descartar, documentar el ciclo de borrador y publicación y comprobar que guardar borrador nunca anuncia publicación.

## 4. Libro, composición y hojas interactivas

- [x] 4.1 Integrar page-flip mediante adaptador aislado y carga diferida, fijando versión comprobada; verificar montaje/desmontaje/StrictMode, pliegue que sigue el arrastre real de esquina, giro completo/cancelado con ratón y tacto y limpieza de listeners mediante prueba de navegador.
- [x] 4.2 Crear tapa cerrada con logo compartido y título, papel de cuaderno, lomo, foto polaroid inclinada y clip CSS/SVG; verificar visualmente a 360/1440 píxeles que el logo coincide con la marca, no hay solapamientos y una imagen fallida permite leer la receta.
- [x] 4.3 Implementar composición y medición de hojas con continuaciones de ingredientes/pasos largos y marcador lógico; verificar integridad y orden del texto con recetas de múltiples hojas, un paso individual largo, palabras extensas, fuentes tardías, resize/orientación y zoom sin recortes ni reinicio a la tapa.
- [x] 4.4 Conectar máquina de estados cerrado/abierto/giro/índice/lectura y controles equivalentes; probar apertura por tapa o botón, cierre, avance/retroceso entre recetas, límites inicial/final, gesto cancelado y rechazo de giros simultáneos sin bloquear el scroll táctil exterior.
- [x] 4.5 Implementar índice, pestañas de etiquetas/Todas y carga de detalles/fotos bajo demanda; probar filtros sin cerrar el cuaderno, índice numeroso, respuestas obsoletas, receta retirada durante lectura, vacío/error/reintento y DOM limitado al tramo visible/adyacente.
- [x] 4.6 Agregar representación semántica de hojas actuales, foco y anuncios, teclado, Lectura simple y movimiento reducido; probar lectura completa sin arrastrar, ausencia de clones ocultos en tabulación/lectura y recuperación cuando falla el motor animado, sin reemplazar la prueba del pliegue normal.
- [x] 4.7 Documentar interacción, etiquetas, estados y modos de lectura en frontend/README.md; ejecutar pruebas del lector y capturar tapa, hoja polaroid y continuaciones en móvil/escritorio, verificando que todo el contenido coincide con la receta guardada.

## 5. Vista previa y navegación de la aplicación

- [x] 5.1 Integrar vista previa privada desde el editor usando la composición del libro y foto local/blob, sin publicar; probar campos aún no guardados, revocación de URLs de objeto y ausencia de escrituras o enlaces de salida durante la vista previa, y documentar su diferencia respecto del libro público.
- [x] 5.2 Incorporar Libro de recetas en la landing y navegación de retorno desde /recetas, con destinos absolutos válidos hacia catálogo; probar apertura/recarga directa, menú móvil con Escape/foco/cierre al navegar y conservación de categorías, WhatsApp y acceso administrativo sin desbordamiento.
- [x] 5.3 Añadir recorridos Playwright del ciclo crear borrador → imagen → vista previa → publicar → abrir tapa → pasar hojas → editar en privado → republicar → retirar; verificar a 360/1440 píxeles que imagen/textos públicos cambian solo al publicar y que los borradores nunca aparecen.

## 6. Verificación integrada y entrega

- [x] 6.1 Ejecutar con MongoDB aislado pruebas de reinicio y restauración, conflictos entre pestañas, sesión vencida, errores de imagen/datos y gestos reales; comprobar recetas largas y numerosas etiquetas junto con las regresiones del catálogo y contenido comercial, conservando evidencia de navegador.
- [x] 6.2 Ejecutar suites backend/frontend, build, lint y validación estricta OpenSpec; registrar comandos, resultados y límites reales en VERIFICACION.md, actualizar ESTADO-ACTUAL.md y las instrucciones de arranque, y comprobar respaldo previo a cualquier inicialización de la base local sin cargar recetas ficticias.
