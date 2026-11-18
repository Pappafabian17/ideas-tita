# Design

## Context

Ver `proposal.md` para motivación y alcance. La aplicación usa React 19, React Router con rutas de datos, Tailwind y Vite; FastAPI con MongoDB/Motor y autenticación administrativa comprobada. No existen modelos, rutas ni componentes de recetas. `Header.jsx` contiene el logo como URL externa y usa anclas relativas a la landing: reutilizarlo en otra ruta exige corregir destinos.

`AdminCategories.jsx` aporta el patrón de revisión, errores, navegación pendiente y 401. `images.py` valida imágenes reales y compensa fallos, pero su almacenamiento está ligado a productos y `/uploads` es público. No puede utilizarse ese montaje para fotografías de borradores privados. El respaldo existente recorre todas las colecciones pero solo los directorios de imágenes de productos. Las pruebas ya cuentan con MongoDB exclusivo en 27018 y Playwright a 360/1440 píxeles.

El usuario confirmó libro público, administración privada y borradores con publicación. Se asumen etiquetas libres propias de recetas, una fotografía principal por receta y publicación manual; no se reutiliza el registro de categorías de productos.

## Goals / Non-Goals

**Goals:** separar contenido de composición de páginas; publicar una versión completa de forma atómica; conservar lectura durante remaquetación; aislar el motor de animación del resto del sitio y proteger medios privados.

**Non-Goals:** HTML enriquecido, motor físico propio, edición de varias personas en tiempo real, historial ilimitado de versiones, eliminación definitiva y estructura de cantidades/unidades calculables. Ingredientes y pasos son listas de texto ordenadas.

## Decisions

### 1. Un documento por receta con borrador y publicación separados

Colección `recipes`, identificador UUID inmutable, `working`, `published` (nulo o instantánea), `revision`, `created_at`, `updated_at` y `published_at`. Publicar copia el borrador validado a `published` dentro del mismo documento mediante comparación de revisión e incremento atómico. Retirar vacía únicamente `published`; el borrador y su fotografía permanecen. Guardar el borrador no altera la instantánea pública. Una receta puede figurar como Borrador, Publicada o Con cambios pendientes.

El borrador exige título de 1–160 caracteres. Descripción opcional hasta 2000; ingredientes 0–100 textos de 1–400; pasos 0–100 textos de 1–4000; etiquetas 0–12 textos de 1–50; orden entero 0–1000000. Se exige además un máximo de 100000 caracteres entre campos de texto. Se recortan extremos y se rechazan elementos vacíos o campos desconocidos. Publicar requiere al menos un ingrediente, un paso y fotografía validada; el borrador admite listas vacías e imagen ausente. No se exige título único.

Ingredientes y pasos conservan su orden por posición en las listas. Las etiquetas usan NFKC, espacios colapsados y casefold para identidad, conservando un rótulo legible; equivalentes dentro de una receta se deduplican. Los acentos no se eliminan. Sus pestañas se derivan exclusivamente de publicaciones; no hay colección ni CRUD independiente de etiquetas. Orden de recetas por `position`, `created_at` e ID; índice de MongoDB correspondiente para lectura pública.

Alternativa descartada: guardar un solo estado y hacer visibles las ediciones inmediatamente; contradice el borrador confirmado y expone guardados parciales. Dos colecciones exigirían coordinación adicional sin aportar valor en esta etapa.

### 2. API y estados de error explícitos

Prefijo `/api/recipes`; definir rutas públicas antes de rutas con ID. Todas las respuestas de recetas e imágenes usan `Cache-Control: no-store` para no conservar publicaciones retiradas en nuevas lecturas. Consultas públicas no envían JWT.

| Método y ruta | Contrato |
| --- | --- |
| GET `/public` | Resúmenes publicados: ID, título, descripción opcional, etiquetas, orden y URL de foto; filtro opcional `tag` por clave normalizada. Orden estable. |
| GET `/public/tags` | Clave, rótulo y cantidad por etiqueta de publicaciones; desempate de rótulo según el orden estable de recetas. |
| GET `/public/{id}` | Contenido completo de la instantánea publicada; 404 si no existe publicación. |
| GET `/public/{id}/image` | Bytes de la fotografía de esa publicación, nunca del borrador. |
| GET `/` y GET `/{id}` | Administración autenticada: borrador, revisión, estado y metadatos de publicación. |
| POST `/` | Crea borrador, devuelve 201 con ID y revisión. |
| PUT `/{id}` | Reemplaza campos completos del borrador con revisión vigente y devuelve revisión nueva. |
| POST `/{id}/image` | Multipart con archivo y revisión; asocia foto al borrador e incrementa revisión. |
| GET `/{id}/image` | Fotografía privada del borrador con autenticación; el frontend la obtiene como blob. |
| POST `/{id}/publish` | Cuerpo con revisión; valida completitud y publica atómicamente. |
| POST `/{id}/unpublish` | Cuerpo con revisión; retira publicación conservando borrador. |

Éxito 200 salvo alta 201; 401 sin sesión en gestión; 404 para ID inexistente o publicación no disponible; 409 para revisión obsoleta; 422 para datos, ID mal formado o receta incompleta; 413 para exceso de bytes; 503 para indisponibilidad de persistencia. Las respuestas públicas excluyen `working`, revisión, fechas administrativas y rutas de disco. Filtro válido sin coincidencias devuelve 200 y lista vacía. No hay recetas de ejemplo cargadas en la base real.

El índice usa resúmenes, no cuerpos completos. Se consulta el detalle al elegir una receta y se precarga solo la siguiente; se cancelan respuestas obsoletas al cambiar etiqueta o selección. No se descargan todas las fotografías ni se monta todo el libro como DOM de inicio. El lector puede continuar entre recetas siguiendo el orden del índice filtrado.

### 3. Fotografías privadas fuera del montaje público

Reutilizar `validate_image`, límites y escritura temporal con reemplazo seguro, desacoplando la asociación del producto. Añadir `RECIPE_IMAGES_DIR`, por defecto un directorio hermano `recipe-images` del directorio de uploads, y verificar que no esté dentro de ningún montaje público. Nombres aleatorios propios; sin aceptar rutas o URLs arbitrarias desde el cliente. Servir por las rutas autenticada/pública descritas arriba. La imagen usa el título como alternativa textual inicial.

Una subida exige la revisión leída. Si otra operación gana la carrera después de escribir el archivo temporal, eliminar el archivo nuevo sin tocar referencias anteriores. Conservar imágenes referenciadas por `working` o `published`; al reemplazar o retirar, limpiar únicamente archivos sin referencias en ninguna receta. Un fallo de limpieza se registra para reconciliación, sin revertir un guardado confirmado. Ampliar respaldo y restauración para el directorio privado; nunca copiarlo a `/uploads`.

Alternativa descartada: subir fotos de borrador al directorio público existente. Ocultar su URL en JSON no protege el contenido si alguien conoce la dirección.

### 4. Editor de recetas en el administrador existente

Agregar `/admin/recetas` bajo `AdminLayout`, con listado por estado y formulario de título, descripción, imagen, etiquetas y listas de ingredientes/pasos. Cada fila tiene Agregar, Quitar, Subir y Bajar; no requiere arrastrar para reordenar. Guardar borrador, Publicar y Retirar publicación son acciones distintas; retirar pide confirmación.

En alta: crear borrador, conservar ID, subir fotografía si se eligió y mantener la última revisión devuelta. Si la imagen falla se reintenta sobre el mismo ID. Publicar primero exige terminar y confirmar el guardado del borrador y la imagen: un fallo interrumpe la cadena sin publicar una versión anterior por accidente. Solo una operación pendiente; una respuesta de alta perdida obliga a revisar el listado. Un 409 conserva los campos y ofrece recarga con descarte confirmado; no actualiza la revisión de forma silenciosa.

Reutilizar bloqueo de navegación y aviso de logout. La vista previa toma la edición local y una URL de objeto de la imagen elegida, utiliza la misma composición que el libro y no publica ni abre enlaces externos. Revocar URLs de objeto al reemplazarlas o desmontar. Un 401 prevalece sobre el bloqueo y vuelve al login.

### 5. Motor de hojas HTML encapsulado

Usar `page-flip` (StPageFlip) detrás de un adaptador y cargarlo dinámicamente solo al abrir `/recetas` o su vista previa. La documentación oficial describe hojas HTML, tapa dura, orientación vertical/horizontal y giros desde esquinas: [repositorio y API oficiales](https://github.com/Nodlik/StPageFlip). Se propone integrar su API directamente, sin añadir un segundo wrapper de React; fijar la versión comprobada en el lockfile al implementar.

Un contenedor propiedad del adaptador recibe hojas generadas desde los datos escapados por React. La biblioteca no debe modificar nodos controlados por React ni recibir HTML escrito por la administradora. React conserva la autoridad sobre receta, filtro y posición lógica; el adaptador comunica cambios de hoja y se destruye al desmontar, sin listeners duplicados en StrictMode. Índice, pestañas y controles interactivos quedan fuera del DOM animado y del área de arrastre.

Máquina de estados: cerrado, abriendo, índice, leyendo, girando, cerrando y error recuperable. La portada es una hoja rígida; el interior usa hojas flexibles con sombras discretas. Comenzar en tapa en cada entrada normal; cambiar filtros mantiene el estado abierto y vuelve al índice filtrado. Botones y gestos llaman a las mismas transiciones. Ignorar un segundo gesto mientras gira. Preparar el contenido adyacente antes de habilitar un giro que cruza de receta; si falla, mantener la hoja actual y ofrecer reintento.

En escritorio se ven dos páginas si caben sin reducir tipografía; en móvil una. El gesto se inicia en zonas de esquina con objetivo mínimo de 44 píxeles y no bloquea el scroll del documento desde el contenido. No es suficiente una animación de slide: debe existir pliegue que siga al puntero y retorno al cancelar. La biblioteca se acepta solo después de verificar ese comportamiento real con ratón y tacto.

Alternativas: un carrusel no satisface el gesto solicitado; un motor propio de pliegues aumenta demasiado el trabajo geométrico. Si el motor no carga, se mantiene lectura y navegación sin animación, pero ese modo no reemplaza el criterio de aceptación de la animación normal.

### 6. Composición, continuación y accesibilidad

Tapa en tonos de la paleta actual, logo existente compartido con `Header`, título acordado y relieve discreto. Papel marfil con líneas suaves, margen, lomo y numeración. Foto con borde blanco, margen inferior ancho, rotación fija suave y clip CSS/SVG decorativo; dimensiones reservadas para evitar saltos. No se genera un logo nuevo ni se necesita una imagen raster para simular el papel.

Separar el documento lógico (título, foto, párrafos, ingredientes y pasos) de sus hojas físicas. Medir bloques en un contenedor invisible del mismo ancho/tipografía después de cargar fuentes y reservar las fotos. Distribuir bloques en hojas de altura disponible; si un párrafo o paso no cabe solo, dividirlo por palabras en fragmentos con número original y marca de continuación. Asegurar progreso incluso con palabras largas mediante ajuste de línea. No usar `overflow: hidden` como solución al exceso de contenido ni reducir la letra hasta que todo quepa.

Remedir con `ResizeObserver` y cargas de fuentes/imágenes, conservando un marcador `{recipeId, section, itemIndex, fragmentOffset}`; los números físicos de página pueden cambiar. Mostrar posición por receta y hoja, sin prometer un número global del libro antes de maquetarlo. Índices extensos tienen su propia paginación y las pestañas se desplazan dentro de sus límites.

El DOM de animación y sus clones son decorativos para tecnologías de asistencia. Ofrecer una representación semántica sincronizada de las hojas actuales y controles React con foco visible, anuncio breve de página y botones Anterior/Siguiente/Índice/Cerrar libro. No anunciar ni tabular clones ocultos. Un control Lectura simple presenta la receta completa como artículo y listas, con los mismos datos. `prefers-reduced-motion` evita pliegues y usa transiciones instantáneas; nunca elimina contenido. No interceptar flechas cuando el foco está editando texto ni convertir el lector en una trampa de foco.

### 7. Integración sin cambiar contratos comerciales

Enlace Libro de recetas en menús móvil/escritorio de la landing y navegación propia del libro. En `/recetas`, Inicio y Catálogo apuntan a `/#...`; no reutilizar anclas que solo existen en `/`. Extraer la referencia compartida del logo sin cambiar `site_content.schema_version` ni añadirle campos requeridos. Título de tapa y rótulo inicial se definen en la nueva funcionalidad; las recetas se editan en Recetas. Las categorías del catálogo y sus endpoints no cambian.

## Risks / Trade-offs

- Arrastre frente a scroll táctil → zonas de esquina, controles equivalentes y pruebas reales de gesto cancelado/completado.
- Fuentes o texto largo cambian la geometría → medición de contenido, continuaciones, marcador lógico y pruebas con límites, zoom y orientación.
- Motor imperativo con React y clones → contenedor aislado, limpieza en desmontaje y representación semántica separada.
- Fuga de una foto de borrador → directorio privado fuera de `/uploads`, endpoints que comprueban la instantánea y pruebas contra URLs conocidas.
- Fallo entre datos e imagen → ID estable, revisión y compensación; el borrador puede quedar sin publicar y se informa con claridad.
- Logo externo no disponible → reutilizar el recurso existente y preferir una copia local del mismo archivo comprobado durante implementación; ante fallo mantener el título y alternativa textual sin inventar otro logo.
- Muchas recetas o etiquetas → resúmenes de índice, detalles/fotos bajo demanda y DOM limitado al tramo de lectura.

## Migration Plan

1. Antes de cualquier modificación operativa, respaldar colecciones y directorios de medios con escrituras pausadas, según el procedimiento existente. Añadir la nueva ruta privada a la documentación de entorno y respaldo.
2. Desplegar modelos, índices y endpoints aditivos. Una colección vacía es válida; no migrar productos ni copiar categorías de productos a etiquetas. Conservar usuarios y contenido existentes.
3. Incorporar formulario y lector, verificar en base aislada el ciclo borrador → imagen → publicación → nueva edición privada → republicación → retiro, incluidos reinicios y restauración.
4. Comprobar gestos, lectura completa, accesibilidad y navegación a 360/1440 píxeles, y luego habilitar los enlaces públicos. El libro vacío sigue abriendo desde su tapa.
5. Para volver al código anterior, retirar las rutas/enlaces nuevos y conservar colección y medios privados respaldados. No borrar recetas ni servir sus fotografías a través del montaje público como parte del rollback.
