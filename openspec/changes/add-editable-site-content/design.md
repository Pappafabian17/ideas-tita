# Design

## Context

Ver `proposal.md` para la motivación. PublicSite compone nueve bloques públicos; sus textos viven en los componentes, mientras siteConfig centraliza contacto y dos helpers de WhatsApp. Hero contiene partes de un título con énfasis, testimonio y sellos; Philosophy y ComoEncargar tienen tres elementos fijos. El panel solo tiene rutas de productos y usa BrowserRouter. La API ofrece auth y products, y ya comprueba MongoDB durante el arranque.

La estabilización se archivó en `openspec/changes/archive/2026-11-02-stabilize-bakery-foundation` después de sincronizar sus cuatro capacidades. El diseño original excluía edición de textos y la spec pública todavía llama a sus bloques informativos «estáticos»: este cambio modifica expresamente ese contrato, manteniendo el nombre del requisito para preservar su trazabilidad.

## Goals / Non-Goals

**Goals:** una fuente persistente para los textos comerciales; publicación por sección sin pérdidas; vista previa fiel mediante los mismos componentes públicos; operación sencilla en celular.

**Non-Goals:** introducir un CMS externo, aceptar HTML, generar un constructor de páginas o modificar imágenes generales, productos, categorías y autenticación.

## Decisions

### Documento único y secciones tipadas

Crear `site_content` con documento `_id: public-site`, `schema_version: 1`, `revision: 1`, `updated_at` y un objeto `content`. La revisión identifica el documento completo; cada escritura cambia solo una sección. Se prefiere un documento único porque su tamaño es pequeño y MongoDB permite actualización atómica sin transacciones. Documentos independientes por sección facilitarían más concurrencia, pero complicarían la lectura coherente del sitio y su inicialización.

Los modelos Pydantic rechazan campos desconocidos. Mantener exactamente tres pilares y tres pasos; sus iconos y orden se conservan. Los nombres de campos internos no aparecen en los formularios:

| Sección | Campos editables |
| --- | --- |
| announcement / Anuncio | enabled, texto principal y complemento |
| brand / Marca y navegación | nombre, bajada, texto alternativo del logo, rótulos de Inicio, Budines, Cosas dulces e Historia, botón general de WhatsApp y botón de pedido de producto |
| hero / Presentación | etiqueta, título antes/énfasis/después, descripción, rótulos de los dos botones, texto alternativo de la foto, etiquetas sobre la foto, título y descripción de la nota de horneado, testimonio y su visibilidad |
| history / Nuestra historia | enabled, etiqueta, título, descripción y tres pares título/descripción de pilares |
| catalogs / Títulos del catálogo | por cada categoría actual: etiqueta, título, descripción, texto complementario y texto de catálogo vacío |
| ordering / Cómo encargar | enabled, etiqueta, título, descripción, tres pares título/descripción, visibilidad/título/descripción/firma de garantía |
| events / Eventos | enabled, etiqueta, título, descripción, botón y nota de respuesta |
| footer / Pie de página | descripción de marca, lema, título/texto/nota de entregas, título de contacto, título/texto del sello artesanal y texto de derechos reservados |
| contact / Contacto y mensajes | whatsappNumber, email opcional, horario, usuario de Instagram opcional, mensajes general/eventos y plantilla de producto |

El año del copyright se calcula; la marca compartida viene de brand. Los números de paso, los iconos, las fotos y su ubicación no son editables. Los textos funcionales de errores, carga, login y botones de administración quedan en la aplicación. No agregar un editor genérico de JSON ni controles para rutas o código.

Límites: nombre de marca y rótulos hasta 80 caracteres, etiquetas/notas/horario hasta 200, títulos y cada parte del título principal hasta 200, descripciones hasta 2000, plantillas y testimonio hasta 1000, textos alternativos hasta 200. Los campos requeridos se recortan y no admiten solo espacios; textos complementarios, email, Instagram y prefijo/sufijo del título pueden estar vacíos. El nombre, el título principal compuesto, títulos de secciones y botones requeridos no pueden quedar vacíos; ocultar una sección no invalida sus campos conservados. La suma de campos queda acotada por esos límites.

### Inicialización idempotente

Capturar los textos actuales en un archivo de defaults backend versionado, incluyendo valores de siteConfig y textos comerciales hoy dispersos. Después de conectar MongoDB, ejecutar un upsert con `$setOnInsert`; nunca resembrar un documento existente. Dos procesos concurrentes convergen en el mismo `_id`, tratando un duplicate key de inicialización como lectura del documento ya creado.

Usar el número actualmente utilizado por los enlaces como valor inicial y derivar su representación visible; no inventar un número real ni conservar el display contradictorio. Documentar este ajuste y mostrar en el editor el aviso de revisión de datos comerciales. Un despliegue conserva el contenido previo; si la estructura persistida no coincide con la versión soportada, informar el problema y no sobrescribirla.

### API con publicación y control de revisión

- `GET /api/site-content/public`: devuelve `content` sin credenciales ni metadatos internos; sin token y con `Cache-Control: no-store`.
- `GET /api/site-content/`: requiere get_admin y devuelve contenido, revision, schema_version y updated_at.
- `PUT /api/site-content/sections/{section}`: requiere get_admin; recibe `{revision, data}` con la sección completa y tipada. Validar el nombre de sección y su payload, luego filtrar por `_id` y revision, aplicar `$set` solo a esa sección, actualizar updated_at e incrementar revision. Devuelve el documento administrativo actualizado.

Sección desconocida: 404; datos inválidos: 422; revisión obsoleta: 409; sesión inválida: 401; base no disponible: manejo 503 existente. El uso de PUT por sección evita un patch profundo ambiguo. No existe escritura pública ni endpoint de borradores. Un guardado publica inmediatamente; la confirmación del panel dice «Guardado y publicado».

La revisión global puede rechazar cambios de secciones diferentes en pestañas distintas. Se acepta este límite para una sola administradora: el panel muestra conflicto, conserva la edición y deja recargar o comparar. No actualizar automáticamente la revisión y reenviar cambios locales, porque eso podría sobrescribir contenido ajeno.

### Un único contacto y texto seguro

Normalizar espacios, guiones, paréntesis y el signo + inicial del teléfono; guardar únicamente de 8 a 15 dígitos sin agregar código de país. Mostrar `+` y esos mismos dígitos. Email opcional debe tener formato válido; Instagram acepta un usuario de hasta 30 caracteres alfanuméricos, punto o guion bajo, quitando @ inicial. No aceptar URLs arbitrarias para contacto. Formar enlaces con destinos controlados y encodeURIComponent para mensajes; no interpolar HTML.

La plantilla de producto debe contener exactamente una aparición literal de `{producto}`. Rechazar otras llaves/variables; general y eventos son texto literal sin variables. Renderizar siempre mediante texto React, sin dangerouslySetInnerHTML, incluso si contiene etiquetas. No se ejecuta contenido en vista previa ni en el sitio.

### Formularios y vista previa compartida

Agregar `/admin/contenido` y una navegación administrativa con Productos y Contenido del sitio. La sesión comprobada de AdminLayout protege ambas rutas. Editor con selector de sección, campos etiquetados, ayuda breve, interruptores de visibilidad y acciones Vista previa, Cancelar y Guardar y publicar. Solo una sección tiene edición local activa; no se guardan borradores en localStorage.

La vista previa combina el documento publicado leído con los campos locales de esa sección y usa un componente de presentación extraído de PublicSite que recibe `content` por props/context. Mostrar «Vista previa: cambios sin publicar», vista a ancho móvil/escritorio y volver al formulario sin perder los campos. Deshabilitar navegación externa/WhatsApp dentro de la vista previa; comprobar los enlaces calculados en pruebas separadas. Los productos pueden consultarse mediante el hook actual y no se modifican al previsualizar.

Guardar mantiene los campos hasta recibir éxito; deshabilita duplicados mientras está pendiente. Un 422 se traduce por campo; un 409 conserva edición y permite comparar con el documento actual antes de descartarla explícitamente. Si la respuesta se pierde, no afirmar éxito: ofrecer consultar lo publicado antes de reintentar. Cancelar confirma descarte y recupera la última lectura publicada.

Para advertir cambios sin guardar en navegación interna, migrar la composición actual de BrowserRouter a un router de datos de React Router conservando exactamente las rutas actuales y usando useBlocker. El editor controla también el cambio de sección y beforeunload para salida/recarga; el navegador decide el texto y la disponibilidad de esa advertencia. No bloquear la redirección por 401: eliminar las credenciales y comunicar que los cambios no publicados no se conservaron. Se descarta interceptar manualmente popstate, que puede romper atrás/adelante.

### Sitio público y disponibilidad

Un contenedor público carga el documento sin autenticación y entrega el mismo contenido a todos los bloques. Mantener las consultas independientes de productos una vez listo el contenido. Carga inicial: estado de carga y acceso al login. Error inicial: mensaje y reintento, sin volver a contactos estáticos. Si falla una actualización después de una lectura válida, se puede conservar esa lectura de la sesión con aviso; no almacenar respaldo comercial permanente en el navegador.

Las nuevas cargas solicitan contenido vigente; no se promete actualización en tiempo real de pestañas ya abiertas. Preservar IDs de anclas y omitir enlaces a bloques ocultos. Desactivar historia elimina su sección y su entrada de menú; los catálogos siguen accesibles. Si una sección está oculta, sus valores se conservan para reactivarla. Los componentes dejan de importar los contactos estáticos y todos los enlaces comparten helpers puros con contenido explícito.

## Risks / Trade-offs

- Datos iniciales provisionales → aviso visible en el editor y documentación; no se certifican afirmaciones comerciales ni datos reales.
- MongoDB pasa a ser fuente de textos y productos → reintento y errores explícitos; no inventar un sitio alternativo con contacto viejo cuando falla la API.
- Publicación accidental → acción claramente nombrada y vista previa; no se agrega un segundo flujo de borrador/publicación.
- Cambios de router pueden afectar sesión y enlaces → conservar rutas y ampliar pruebas de login, redirección, atrás/adelante y bloqueo de cambios.
- Títulos largos o división de énfasis vacía → límites, validación de título compuesto y pruebas a 360 píxeles con textos de longitud límite.

## Migration Plan

1. Respaldar la base local antes de la primera inicialización y capturar defaults sin cambiar productos ni cuentas.
2. Agregar modelos, inicialización y endpoints; verificar upsert repetido y concurrente en MongoDB de prueba.
3. Incorporar lectura pública y componentes parametrizados, luego router y editor administrativo con vista previa.
4. Probar guardar, cancelar, error, 409, 401 y persistencia; documentar la revisión inicial del teléfono y textos provisionales.
5. Para volver a la versión anterior, conservar `site_content` respaldado y restaurar el código previo: ese código no lo escribe. No borrar automáticamente el documento ni restaurar defaults sobre datos editados.
