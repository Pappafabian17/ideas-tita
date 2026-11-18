# Ideas Tita: revisión del estado actual

## Actualización: libro de recetas del 3 de noviembre de 2026

OpenSpec: 25/25 tareas verificadas. El cambio está completo y listo para sincronizar y archivar cuando se solicite su cierre.

Se implementó `add-interactive-recipe-book`. La ruta pública `/recetas` comienza con un cuaderno cerrado con logo y título de Ideas Tita. Se abre y recorre agarrando esquinas con ratón o tacto, con pliegues y sombras; también hay botones, teclado, índice, etiquetas y Lectura simple. Las fotos se presentan como polaroids inclinadas sujetas con clip. Las recetas largas continúan en hojas adicionales y conservan el punto de lectura al cambiar tamaño o zoom.

En `/admin/recetas` se crean y editan título, descripción opcional, foto, etiquetas, ingredientes y pasos ordenados. Guardar borrador conserva una versión privada; Publicar comparte una instantánea completa y Retirar publicación conserva el borrador. Las fotos privadas están fuera del montaje público. El editor recupera errores y conflictos, permite vista previa local y protege cambios pendientes.

Verificación: 98 pruebas backend, 44 frontend y 30 recorridos integrados de navegador correctos; 10 recorridos del recetario se repitieron tras los ajustes finales de portada, continuaciones, zoom y gesto táctil en ambas direcciones. Build, lint y validación estricta registrados en [VERIFICACION.md](VERIFICACION.md). La base local se respaldó y se comprobó que productos, categorías, cuentas y contenido coinciden con el respaldo. El libro local comienza vacío para cargar recetas reales desde el administrador.

## Actualización: categorías administrables del 3 de noviembre de 2026

El cambio quedó sincronizado con las specs principales y archivado en [2026-11-03-add-manageable-product-categories](openspec/changes/archive/2026-11-03-add-manageable-product-categories/proposal.md), con 18/18 tareas completas.

Se implementó `add-manageable-product-categories`. En `/admin/categorias` se pueden crear y editar nombre, rótulo de navegación, descripción, orden y textos complementarios. Los productos eligen categorías guardadas; el sitio público y la vista previa generan secciones y navegación a partir del mismo registro. Renombrar conserva los productos, imágenes y enlaces. Las categorías históricas mantienen sus IDs, estilos y anclas.

Los nombres equivalentes se rechazan y las revisiones evitan sobrescrituras entre pestañas. Los formularios conservan campos ante errores y exigen descarte explícito para recargar; una sesión vencida vuelve al login. Los textos de catálogo se editan en Categorías; los campos heredados de Contenido del sitio se conservan para compatibilidad.

Verificación: 76 pruebas backend, 36 frontend y 20 recorridos de navegador a 360/1440 píxeles, con persistencia tras reiniciar, imágenes, conflictos, errores y navegación con muchas categorías. Ver [VERIFICACION.md](VERIFICACION.md). La base local se respaldó antes de migrar; las categorías iniciales se copian del contenido publicado sin reemplazarlo. La aplicación local se inicia en los puertos 5173 y 8000. No se implementó eliminación/desactivación de categorías; el recetario continúa pendiente.

Las actualizaciones siguientes describen etapas anteriores del proyecto.

## Actualización: contenido editable del 2 de noviembre de 2026

Se implementó `add-editable-site-content`. La administradora puede ingresar a `/admin/contenido`, editar nueve secciones comerciales, previsualizar a ancho móvil o de escritorio, cancelar y guardar/publicar por sección. Se pueden ocultar bloques opcionales conservando sus textos. El sitio público consulta el contenido persistido en MongoDB y todos los enlaces de WhatsApp usan un único número y plantillas configurables.

El editor conserva los campos ante errores, detecta conflictos entre pestañas y advierte antes de descartar cambios por navegación o cierre voluntario de sesión. La vista previa no publica ni permite salir por enlaces comerciales. No se agregó edición de fotos generales ni de estilos; recetas y categorías administrables siguen pendientes.

Verificación: 55 pruebas backend, 26 frontend y 10 recorridos de navegador correctos, más build, lint y validación estricta de OpenSpec. Los resultados detallados están en [VERIFICACION.md](VERIFICACION.md). La base local fue respaldada antes de inicializar su contenido; no se modificaron credenciales ni se creó una cuenta real.

## Actualización: estabilización del 2 de noviembre de 2026

Se implementó el cambio OpenSpec `stabilize-bakery-foundation`: entorno reproducible, comprobación y vencimiento de sesión, inicialización local de administradora, validación de productos e imágenes, guardado parcial recuperable, estados de error del catálogo y menú móvil accesible.

La evidencia y los límites actuales están en [VERIFICACION.md](VERIFICACION.md); la instalación se explica en [README.md](README.md) y [backend/README.md](backend/README.md). La base local estaba vacía: queda crear la cuenta real y cargar productos. Contenido editable, recetario y categorías administrables siguen siendo etapas futuras.

La revisión que sigue es el diagnóstico histórico anterior a esta implementación; sus hallazgos no describen por sí solos el estado posterior.

Fecha: 2 de noviembre de 2026.

## Alcance de la revisión

Se revisaron los archivos de aplicación del frontend y backend, configuración, documentación y todos los artefactos de `openspec/`. Se preservaron los cambios locales existentes. Esta revisión no implementa las nuevas funciones.

## Qué está construido

- Frontend React con Vite y Tailwind. Sitio público en `/`, login en `/admin/login` y gestión de productos en `/admin/productos`.
- Landing con anuncio, presentación, filosofía, dos catálogos, instrucciones de pedido, banner de eventos y contacto.
- Pedidos mediante enlaces a WhatsApp; no hay carrito ni pagos.
- Panel con alta, edición y eliminación de productos y subida de imágenes.
- API FastAPI con MongoDB, autenticación JWT y una cuenta administradora prevista por el flujo de registro.
- Productos con nombre, descripción, precio, categoría, imagen, distintivo, etiquetas y presentación.

Estas funciones existen en código; su funcionamiento completo con MongoDB y una sesión real no fue verificado en esta revisión.

## Diferencias respecto de la intención actual

### Libertad para editar contenido

Actualmente sólo los productos se editan desde el panel. Los datos de contacto están en `frontend/src/config/siteConfig.js`; el resto de los textos está distribuido en los componentes públicos. Cambiar títulos, historia, anuncios, instrucciones o mensajes exige modificar código.

El diseño anterior excluye explícitamente la edición de textos del alcance (`openspec/changes/add-bakery-landing-and-admin/design.md`, Non-Goals). La spec pública exige secciones de contenido fijo. Por lo tanto, el pedido actual amplía y modifica el alcance anterior.

El próximo alcance debería incluir un editor por secciones, con nombres comprensibles, para anuncio, marca, navegación, presentación, historia, títulos del catálogo, pasos de pedido, eventos, pie de página, contacto y mensajes de WhatsApp. Los valores deben persistir en el backend y alimentar el sitio público. Conviene permitir vista previa, guardar, cancelar y ocultar secciones opcionales.

### Catálogo del emprendimiento

Sólo se admiten las categorías `budin` y `cosa-dulce`, tanto en backend como en frontend. Tartas y chipás pueden entrar en la segunda, pero no tienen una categoría propia. El contenido público da una prioridad fuerte a los budines.

Se propone ampliar el catálogo para reflejar tartas, budines, chipás, productos para el mate y cumpleaños. Las categorías administrables evitarían depender de cambios de código cada vez que cambie la oferta. Esta propuesta todavía no está implementada.

### Libro de recetas

No existen modelos, endpoints, pantallas ni especificaciones de recetas.

El requisito expresado es una sección donde la dueña pueda escribir y conservar sus recetas, con presentación de libro. Como base de diseño se propone: índice con búsqueda, título, ingredientes, preparación en pasos y notas; opcionalmente foto, rendimiento, tiempos y categorías. Debe permitir crear, leer, editar y eliminar con confirmación, y conservar los datos en MongoDB entre sesiones.

Queda por definir si las recetas son privadas o públicas. Para una futura implementación, la opción conservadora sería que sean privadas por defecto, sin exponerlas en endpoints públicos hasta que se defina su visibilidad. Esto es una propuesta, no una decisión confirmada por la usuaria.

## Hallazgos técnicos

1. **Catálogo: errores confundidos con ausencia de productos.** `useProducts` devuelve `error`, pero las dos secciones públicas lo ignoran. Si la API falla, se muestra el mensaje de catálogo vacío.
2. **Sesión vencida sin resolver.** `AdminLayout` comprueba únicamente la presencia de un token. El backend valida JWT, pero el cliente no limpia la sesión ni redirige automáticamente al recibir 401. El control real de acceso sigue en el servidor.
3. **Subida de archivos sin validación suficiente.** El backend lee el archivo completo, toma su extensión del nombre y lo publica sin comprobar formato ni tamaño. Escribe antes de comprobar que exista el producto, pudiendo dejar archivos huérfanos ante un 404.
4. **Clave JWT con valor por defecto predecible.** Si falta `JWT_SECRET`, se utiliza `NO HAY SECRET`. El arranque debería rechazar una configuración incompleta antes de producción. No se inspeccionaron secretos de `.env`.
5. **Validación de productos incompleta.** El backend acepta nombres vacíos y precios negativos; el mínimo de precio sólo está en el formulario HTML.
6. **Edición de imágenes externas.** El formulario no conserva `image_url` en su payload y el backend asigna `None` cuando falta. Guardar otro dato puede borrar una imagen externa existente. Además, la resolución pública prioriza la URL externa sobre una imagen subida.
7. **Guardado de producto e imagen en dos pasos.** Si se crea el producto pero falla la imagen, queda creado aunque el formulario muestre error; reintentar puede duplicarlo.
8. **Navegación móvil incompleta.** El menú se oculta bajo `lg` y no existe un menú móvil equivalente. El icono de persona es decorativo y no abre el panel.
9. **Almacenamiento dependiente del directorio de ejecución.** La ruta `backend/uploads` es relativa. Existe un archivo bajo `backend/backend/uploads`, coherente con ejecutar desde `backend/`. `.gitignore` sólo contempla la ruta de uploads prevista.
10. **Contenido provisional.** Contactos placeholder, número mostrado diferente del usado en enlaces, imágenes remotas del diseño y afirmaciones comerciales fijas (garantía, tiempos de respuesta, entregas) pendientes de validar con la dueña. `index.html` conserva idioma inglés y favicon de Vite.
11. **Puesta en marcha poco documentada.** El README raíz sólo tiene el título; el frontend remite a un README de backend que no existe. No hay scripts de pruebas ni pruebas automatizadas versionadas encontradas.
12. **Registro inicial.** El alta de la primera administradora es pública y sólo consulta si ya existe una antes de insertar. No hay protección contra altas simultáneas ni configuración inicial desde interfaz.

## Estado de las especificaciones

El cambio `add-bakery-landing-and-admin` tiene todas sus tareas marcadas como completadas, pero sigue bajo `openspec/changes/`; `openspec/specs/` sólo contiene `.gitkeep`. No hay specs base consolidadas. Las marcas de finalización no sustituyen evidencia de pruebas; varios comportamientos anteriores requieren revisión, en particular sesión válida y navegación móvil.

Para continuar conviene conservar la propuesta original como contexto histórico y crear un nuevo cambio que incluya contenido editable, recetario y evolución del catálogo, actualizando los requisitos que antes exigían textos fijos.

## Verificación

- Build de producción del frontend: correcto (`npm run build`).
- Lint del frontend: correcto (`npm run lint`).
- No se ejecutó el backend: el entorno virtual existente apunta a una instalación de Python que no está disponible.
- No se verificaron MongoDB, credenciales, persistencia, flujos integrados ni apariencia en navegador.

## Orden de trabajo propuesto

1. Resolver los problemas de sesión, validaciones, imágenes y estados de error; documentar una ejecución local reproducible.
2. Agregar persistencia y panel de contenido editable, conectado a las secciones públicas actuales.
3. Incorporar el recetario con vista de libro y edición sencilla, definiendo su visibilidad antes de exponerlo.
4. Ampliar la organización del catálogo y reemplazar contenido provisional con información real.
5. Verificar los flujos completos y la experiencia móvil, y sincronizar las specs con el resultado real.
