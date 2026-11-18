# Design

## Context

Ver `proposal.md` para el motivo. Products usa Literal[budin, cosa-dulce] en entradas, salidas y filtro público. ProductForm repite esas opciones, y el listado administrativo muestra el identificador como texto. PublicSiteView monta dos secciones fijas; Header y Hero tienen anclas específicas. El editor de contenido guarda textos de dos catálogos en site_content.catalogs y rótulos en brand.budinLabel/sweetsLabel.

El editor ya implementado se conserva activo y sus specs fueron sincronizadas antes de crear este cambio. La aplicación está levantada localmente: durante esta planificación no se cambian procesos, código ni datos de la aplicación.

## Goals / Non-Goals

**Goals:** identidad de categoría independiente de su nombre, crecimiento del catálogo sin código, preservación de productos/textos y un único lugar de edición por categoría.

**Non-Goals:** eliminar/desactivar categorías, jerarquías, múltiples categorías por producto, clasificación automática o transacciones entre varias colecciones para cada escritura de producto.

## Decisions

### Registro independiente con identificadores inmutables

Crear colección categories. `_id` es una cadena: budin y cosa-dulce se conservan; nuevas categorías reciben UUID hex generado por servidor. Product.category sigue siendo esa cadena, conservando el formato de la API actual. No derivar IDs del nombre: renombrar no cambia referencias ni URLs. Se descarta migrar todos los productos a otro campo category_id porque no aporta valor en esta etapa.

Datos editables: name (1–200 caracteres, título visible y nombre en selector), navigationLabel (opcional, hasta 80; vacío usa name), eyebrow y note (opcionales, hasta 200), description (opcional, hasta 2000), emptyText (1–2000) y position (entero entre 0 y 1000000). El nombre admite hasta 200 para conservar títulos personalizados permitidos por el editor anterior. Todos son textos planos recortados; los booleanos no cuentan como enteros válidos.

Metadatos: name_key, revision, created_at, updated_at. Normalizar name_key con Unicode NFKC, colapso de espacios y casefold; no eliminar tildes. Índice único para name_key y captura de DuplicateKeyError. Ordenar por position, created_at e _id como desempate determinista. Los IDs y el estilo/ancla históricos son solo de lectura, nunca campos de formulario.

### API de categorías y edición con revisión

- GET /api/categories/public: lista ordenada sin token con id, name, navigationLabel, textos, position y anchor; sin claves normalizadas, revisión ni metadatos internos; Cache-Control: no-store.
- GET /api/categories/: lista administrativa ordenada con revisión y metadatos para edición, protegida por get_admin.
- POST /api/categories/: cuerpo de campos editables; crea con revision=1 y devuelve la categoría guardada.
- PUT /api/categories/{id}: cuerpo con campos editables y revision; actualización por _id/revision, incremento de revisión y devolución del resultado.

401 para sesión inválida; 404 para categoría inexistente; 422 para datos inválidos; 409 para duplicado o revisión obsoleta, distinguidos por mensaje en español; 503 mediante el manejo de MongoDB existente. Sin DELETE ni operaciones de desactivación. Una respuesta de creación perdida no se trata como éxito: revisar listado antes de reintentar; el índice único evita dos altas equivalentes. Ante 409, conservar edición y ofrecer recarga con confirmación de descarte.

### Productos validados por referencia

Cambiar ProductCategory fijo por una cadena acotada y comprobar asincrónicamente que la categoría exista en altas, actualizaciones y filtros públicos. Mantener el campo category y el resto de las respuestas. Categoría desconocida: 422; categoría registrada vacía: 200 con lista vacía; sin filtro: listado completo. Como no hay eliminación ni cambio de ID, la comprobación y posterior escritura no pueden perder la referencia por una edición concurrente del nombre.

El formulario consulta categorías administrativas, conserva el ID seleccionado y permite reintentar errores sin perder otros campos. No usa opciones fijas de respaldo. Para un producto nuevo, elige la primera categoría solo después de una lectura válida; si la lista está vacía, ofrece crear una y bloquea guardar. El listado resuelve nombres por ID. Un producto con referencia histórica desconocida se muestra con diagnóstico y requiere elegir una categoría válida; no se reasigna automáticamente.

### Inicialización y propiedad de textos

Después de initialize_content, inicializar las dos categorías con upsert por ID y $setOnInsert. Tomar name del title publicado en catalogs.budin/sweets, los demás textos de esos objetos y navigationLabel de los rótulos de marca existentes. Sembrar orden 10/20. En una base nueva, initialize_content ya aporta defaults antes de esta operación. Nunca volver a copiar textos heredados sobre una categoría existente.

Antes del primer despliegue, detener escrituras y respaldar products, site_content y categories si existe. Un preflight debe comprobar nombres iniciales duplicados y referencias de producto no reconocidas antes de escribir; si hay conflicto, detener la migración y reportarlo sin corregir ni borrar datos. Con escritores detenidos, la inicialización repetida/concurrente es idempotente. No se soporta mantener servidores viejos escribiendo catálogos durante el cambio de propietario de textos.

Mantener por ahora schema_version=1 y los campos heredados en site_content para lectura compatible y respaldo. El runtime público y el editor nuevo dejan de usarlos como fuente activa. Contenido del sitio sustituye Títulos del catálogo por un aviso/enlace a Categorías y deja de mostrar los dos rótulos de navegación de categorías dentro de Marca. Sus valores se conservan al guardar otros campos de marca. PUT de la sección catalogs devuelve 409 con la ubicación nueva; PUT brand que intenta cambiar budinLabel/sweetsLabel también devuelve 409 sin guardar ningún campo. Las demás publicaciones de contenido mantienen su revisión y contrato.

Esta compatibilidad evita una migración destructiva del documento general y permite volver a la versión previa con respaldo. La eliminación de campos heredados corresponde a una futura versión de esquema, no a este cambio. No sincronizar continuamente dos fuentes de títulos.

### Catálogo público que crece con el registro

Agregar un contenedor/hook compartido de categorías publicadas con carga, error y reintento sin enumeración fija de respaldo. Renderizar una sección por categoría y consultar sus productos mediante el filtro dinámico. Reutilizar las tarjetas y estilos actuales para los IDs históricos; las categorías nuevas usan una cuadrícula común con imagen, nombre, precio/presentación, descripción y metadatos opcionales. Los estados vacío y error no se confunden.

Conservar las anclas carta-budines y cosas-dulces. Para nuevas categorías, usar categoria-<id>, sin derivarlo del nombre. El CTA principal conserva su destino histórico a budines, que siempre existe porque no se permite borrar categorías; su texto continúa siendo editable en la presentación.

Reemplazar la lista fija de enlaces de catálogo de Header por un menú Catálogo con destinos de todas las categorías y un área desplazable si crece. Desktop y móvil comparten el orden y rótulos publicados. Mantener Escape, foco, cierre al navegar y operación por teclado. No llenar la cabecera con un enlace horizontal por cada categoría.

La vista previa del contenido general consulta el mismo registro de categorías y no ofrece edición ni publicación de sus textos. Puede informar/reintentar un error de categorías sin modificar contenido general. Una nueva visita o recarga refleja los cambios; no se promete actualización en tiempo real entre pestañas.

### Administración simple

Agregar /admin/categorias y su enlace en AdminLayout. Listado con nombre, orden y acción Editar; formulario para nombre, rótulo corto opcional, descripción y orden, con los textos complementarios en un grupo claramente identificado. Crear con textos complementarios vacíos y emptyText neutral; no inventar afirmaciones comerciales. Guardar, cancelar, errores por campo y bloqueo de envíos repetidos siguen el patrón del panel actual. Advertir antes de descartar una edición pendiente; 401 conserva el flujo de sesión existente sin bloquear el login.

## Risks / Trade-offs

- Nombres personalizados iguales en las dos secciones anteriores → preflight detiene migración y permite resolverlos antes de reintentar sin pérdida de textos.
- Campos heredados presentes pero ya inactivos → UI los retira, API rechaza sus cambios y documentación explica la nueva fuente.
- Muchas consultas de productos al crecer categorías → solicitar cada sección una vez por visita y cancelar consultas obsoletas; la paginación queda fuera del volumen actual.
- Edición en dos pestañas → revisión por categoría; rechazar conflicto y no reenviar automáticamente con una revisión nueva.
- Volver al código anterior después de crear categorías nuevas → restaurar respaldo compatible; el código anterior no puede representar sus productos, por lo que no basta con revertir solo frontend.

## Migration Plan

1. Detener backend/escrituras, respaldar datos y ejecutar preflight sobre categorías históricas, nombres y referencias.
2. Inicializar categorías preservando IDs, textos y productos; verificar que repetir no sobrescribe ediciones.
3. Activar API, selector y panel, y luego catálogo/navegación dinámicos y derivación de textos desde Contenido del sitio.
4. Probar categoría nueva con producto, renombre, orden, errores, conflicto, reinicio y compatibilidad con ambas anclas históricas.
5. Registrar evidencia y ubicación del respaldo. No borrar los datos nuevos automáticamente; ante rollback, detener escrituras y restaurar el respaldo previo compatible.
