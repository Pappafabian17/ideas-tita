# bakery-site-content Specification

## Purpose

Conservar y publicar el contenido comercial del sitio para que la dueña pueda mantenerlo actualizado sin editar código.

## Requirements

### Requirement: Contenido inicial persistente sin sobrescritura
El sistema SHALL inicializar el contenido con los textos actuales únicamente cuando todavía no exista contenido guardado. SHALL conservarlo entre reinicios e identificar en el panel que los valores iniciales requieren revisión comercial.

#### Scenario: Primera instalación
- **WHEN** se inicia una instalación sin contenido guardado
- **THEN** existe un conjunto completo de valores iniciales para las secciones editables sin crear productos ni modificar cuentas

#### Scenario: Reinicio después de editar
- **WHEN** se reinicia la aplicación después de publicar una sección
- **THEN** se conservan sus cambios y no se restauran los valores iniciales

### Requirement: Lectura pública y escritura administrativa de contenido
El sistema SHALL permitir leer el contenido publicado sin autenticación y modificarlo solo con sesión de administradora válida. La lectura pública SHALL excluir información de cuenta, datos internos y cambios locales no guardados.

#### Scenario: Visitante consulta contenido
- **WHEN** un visitante sin token solicita el contenido público
- **THEN** recibe únicamente la información publicada necesaria para presentar el sitio

#### Scenario: Escritura sin sesión válida
- **WHEN** un cliente sin sesión de administradora válida intenta cambiar una sección
- **THEN** la operación se rechaza con 401 sin modificar el contenido

### Requirement: Validación y actualización completa de una sección
El sistema SHALL validar los campos conocidos, sus límites y los datos de contacto antes de guardar una sección. SHALL aceptar texto plano, rechazar campos desconocidos y guardar cada sección de forma completa, sin modificar las restantes ni aceptar escrituras parciales ante errores.

#### Scenario: Datos inválidos
- **WHEN** se envían campos desconocidos, un campo requerido vacío, texto excesivo, teléfono inválido o email inválido
- **THEN** se devuelve 422 con identificación del campo y se conserva el contenido previamente publicado

#### Scenario: Sección válida publicada
- **WHEN** se guarda una sección válida con la revisión vigente
- **THEN** todos sus campos se publican juntos y las otras secciones conservan sus valores

#### Scenario: Texto con etiquetas
- **WHEN** una administradora guarda un texto que contiene etiquetas HTML o scripts dentro de los límites
- **THEN** se conserva como texto literal y nunca se ejecuta como código en panel, vista previa o sitio público

### Requirement: Protección frente a ediciones concurrentes
El sistema SHALL rechazar con 409 una actualización basada en una revisión anterior a la publicada, sin sobrescribir el trabajo más reciente. El panel SHALL conservar la edición local para compararla y ofrecer recargar los valores publicados.

#### Scenario: Dos pestañas editan una revisión
- **WHEN** una pestaña publica y otra intenta guardar con la revisión previa
- **THEN** la segunda recibe 409, conserva sus campos y no modifica lo publicado por la primera

### Requirement: Contacto y plantillas coherentes
El sistema SHALL conservar un único número internacional de WhatsApp para su presentación y todos los enlaces. SHALL permitir configurar los mensajes general, de eventos y de producto; la plantilla de producto SHALL contener exactamente una variable {producto} y no aceptar variables desconocidas.

#### Scenario: Nuevo número y plantilla de producto
- **WHEN** se publica un número y una plantilla válida con {producto}
- **THEN** todos los enlaces cargados después usan ese número y el mensaje de cada producto sustituye la variable por su nombre

#### Scenario: Plantilla sin nombre de producto
- **WHEN** se intenta guardar una plantilla de producto sin {producto} o con variables desconocidas
- **THEN** se rechaza con 422 sin modificar las plantillas publicadas

### Requirement: Textos de catálogo administrados por categoría
El editor de contenido general SHALL indicar que títulos, descripciones y rótulos de catálogo se editan en Categorías. Los valores heredados SHALL conservarse para compatibilidad, pero no competir como fuente activa ni admitir publicaciones que los cambien desde el editor anterior.

#### Scenario: Abrir antiguos títulos de catálogo
- **WHEN** la administradora busca editar los títulos del catálogo en Contenido del sitio
- **THEN** encuentra un acceso claro a Categorías y no dos formularios que publiquen valores contradictorios

#### Scenario: Escritura heredada
- **WHEN** un cliente intenta publicar la sección antigua de catálogos o cambiar los rótulos de categoría antiguos de marca
- **THEN** recibe 409 con indicación de usar Categorías y no se modifican textos de categorías ni otros campos

#### Scenario: Contenido general
- **WHEN** se edita anuncio, presentación, historia, contacto u otra sección general permitida
- **THEN** se conserva el flujo de publicación, validación y vista previa existente sin modificar categorías
