# Spec Delta

## ADDED Requirements

### Requirement: Navegación y editor protegido de contenido
El panel SHALL ofrecer Productos y Contenido del sitio con navegación utilizable en móvil y escritorio. El editor SHALL exigir la misma comprobación de sesión que productos y agrupar campos con nombres comprensibles por sección comercial.

#### Scenario: Administradora abre contenido
- **WHEN** una administradora con sesión válida elige Contenido del sitio
- **THEN** puede abrir formularios de anuncio, marca y navegación, presentación, historia, títulos de catálogos, cómo encargar, eventos, pie de página y contacto y mensajes

#### Scenario: Acceso directo sin sesión
- **WHEN** se abre directamente la ruta del editor sin sesión válida
- **THEN** no se muestran sus herramientas y se solicita iniciar sesión

### Requirement: Edición comercial guiada
El editor SHALL permitir cambiar los textos comerciales, rótulos de navegación y botones de pedido, los tres pilares de historia y los tres pasos de pedido mediante campos de texto. SHALL permitir ocultar anuncio, historia, cómo encargar, eventos, testimonio y garantía sin borrar sus textos.

#### Scenario: Cambio de anuncio y visibilidad
- **WHEN** la administradora modifica el anuncio, lo oculta y guarda
- **THEN** la sección conserva el texto editado y puede volver a mostrarse mediante otra edición

#### Scenario: Campos de catálogo
- **WHEN** se edita un encabezado o texto descriptivo del catálogo
- **THEN** no cambian los productos, categorías ni precios existentes

### Requirement: Vista previa y cancelación sin publicar
El editor SHALL ofrecer una vista previa identificada de la edición local con el diseño público y permitir cancelarla. Cambiar de sección, salir del editor o recargar con cambios sin guardar SHALL advertir su pérdida y permitir permanecer en la edición cuando el navegador lo soporte.

#### Scenario: Previsualizar sin guardar
- **WHEN** la administradora modifica una sección y abre su vista previa
- **THEN** ve esos cambios con el resto del contenido publicado y ningún visitante los recibe

#### Scenario: Cancelar cambios
- **WHEN** la administradora confirma cancelar una edición local
- **THEN** se recuperan los últimos valores publicados y no se realiza una escritura

#### Scenario: Navegar con cambios pendientes
- **WHEN** la administradora intenta pasar a otra sección o pantalla del panel con cambios sin guardar
- **THEN** puede elegir permanecer con sus cambios o descartarlos antes de salir

### Requirement: Publicación explícita y recuperación de errores
El editor SHALL ofrecer Guardar y publicar por sección, deshabilitar envíos duplicados mientras guarda y confirmar éxito solo tras respuesta del servidor. Ante validación, conflicto o fallo de conexión SHALL conservar los campos; ante 401 SHALL aplicar el flujo de sesión vencida existente.

#### Scenario: Guardado exitoso
- **WHEN** el servidor acepta la sección y devuelve la nueva revisión
- **THEN** el panel confirma publicación y una nueva carga del sitio muestra esos valores

#### Scenario: Error de guardado o conflicto
- **WHEN** el servidor rechaza los datos, detecta otra revisión o no se puede confirmar la respuesta
- **THEN** el panel muestra un mensaje en español, conserva los cambios y ofrece corregir, reintentar o recargar sin sobrescribir silenciosamente
