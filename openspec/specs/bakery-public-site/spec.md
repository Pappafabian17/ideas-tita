# bakery-public-site Specification

## Purpose

Define el comportamiento del sitio público de una sola página que presenta la marca Ideas Tita, su catálogo de productos y permite iniciar un pedido por WhatsApp.

## Requirements

### Requirement: Presentación de la marca y propuesta de valor
El sistema SHALL mostrar una sección principal (hero) con el nombre de la marca, un mensaje de propuesta de valor y llamados a la acción hacia el catálogo y WhatsApp, usando los textos publicados desde el panel.

#### Scenario: Carga del hero
- **WHEN** un visitante abre la landing
- **THEN** ve el hero con el mensaje principal y dos botones: uno que navega al catálogo de budines y otro que abre WhatsApp

#### Scenario: Presentación editada
- **WHEN** la administradora publica nuevos textos de presentación y un visitante carga el sitio
- **THEN** ve la marca, el mensaje y las etiquetas de botones publicados

### Requirement: Catálogo de budines
El sistema SHALL mostrar los productos de la categoría histórica budin con su presentación guardada y conservar el destino carta-budines. Cada producto SHALL mostrar imagen, nombre, precio, descripción, badge y tags cuando existan.

#### Scenario: Renderizado del catálogo de budines
- **WHEN** la landing carga el listado público de productos
- **THEN** muestra una tarjeta por cada producto de categoría budin con sus datos y el nombre publicado de esa categoría

#### Scenario: Catálogo vacío
- **WHEN** no hay productos de categoría budin disponibles
- **THEN** la sección se muestra sin tarjetas, sin generar un error visible

### Requirement: Catálogo de cosas dulces
El sistema SHALL mostrar los productos de la categoría histórica cosa-dulce con su presentación guardada y conservar el destino cosas-dulces. Cada producto SHALL mostrar imagen, nombre, precio por presentación y descripción.

#### Scenario: Renderizado del catálogo de cosas dulces
- **WHEN** la landing carga el listado público de productos
- **THEN** muestra una tarjeta por cada producto de categoría cosa-dulce con sus datos y el nombre publicado de esa categoría

### Requirement: Pedido por WhatsApp
El sistema SHALL generar, para cada producto del catálogo, un enlace de WhatsApp al número publicado con la plantilla publicada, sustituyendo {producto} por el nombre elegido y codificando el mensaje para su transporte en la URL.

#### Scenario: Click en pedir producto
- **WHEN** un visitante hace click en el botón de pedido de un producto
- **THEN** se abre un enlace de WhatsApp con un mensaje prearmado que incluye el nombre del producto

#### Scenario: Nombres con caracteres especiales
- **WHEN** se pide un producto cuyo nombre contiene espacios, tildes o signos especiales
- **THEN** el enlace conserva el mensaje completo y el nombre correcto al decodificarlo

### Requirement: Información de contacto y horarios
El sistema SHALL mostrar en el footer el número de WhatsApp y los horarios publicados desde el panel, junto con email e Instagram cuando estén configurados. El número visible y el usado por los enlaces SHALL proceder del mismo dato publicado.

#### Scenario: Visualización de datos de contacto
- **WHEN** un visitante llega al footer
- **THEN** ve el WhatsApp, el email y los horarios de atención configurados

#### Scenario: Contacto opcional vacío
- **WHEN** no se configura email o Instagram
- **THEN** se omiten sus elementos sin mostrar etiquetas vacías ni direcciones provisionales alternativas

### Requirement: Secciones informativas estáticas
El sistema SHALL presentar historia y pasos para encargar con estructura visual definida por la aplicación y textos publicados desde el panel. Cada una SHALL mostrarse solo cuando esté habilitada; sus títulos, descripciones y elementos SHALL ser editables.

#### Scenario: Visualización de la sección de filosofía
- **WHEN** un visitante hace scroll hasta la sección de filosofía habilitada con el contenido inicial
- **THEN** ve los tres pilares: 100% Casero, Ingredientes Reales, y Horneados Bajo Pedido

#### Scenario: Historia o pasos editados
- **WHEN** se publican cambios en una sección informativa habilitada
- **THEN** una nueva carga muestra esos textos manteniendo el diseño de sus tres elementos

#### Scenario: Historia oculta
- **WHEN** la historia está deshabilitada
- **THEN** no se muestra la sección ni un enlace de navegación que apunte a ella

### Requirement: Diseño responsivo
El sistema SHALL adaptar el layout de la landing a tamaños de pantalla de escritorio y de dispositivos móviles, manteniendo la navegación accesible.

#### Scenario: Visualización en móvil
- **WHEN** un visitante abre la landing desde un dispositivo con ancho de pantalla reducido
- **THEN** el contenido se reorganiza en una sola columna sin perder funcionalidad

### Requirement: Estados diferenciados del catálogo público
Cada sección de catálogo SHALL distinguir carga, respuesta vacía y fallo de consulta. Ante un fallo SHALL mostrar un mensaje en español con una acción de reintento, sin afirmar que no existen productos.

#### Scenario: Carga en curso
- **WHEN** todavía no terminó la consulta del catálogo
- **THEN** se muestra un indicador de carga y no un mensaje de catálogo vacío

#### Scenario: Respuesta vacía válida
- **WHEN** la consulta termina exitosamente sin productos en la categoría
- **THEN** se muestra el estado vacío de esa sección sin error de conexión

#### Scenario: Error y recuperación
- **WHEN** falla la consulta y el visitante reintenta después de recuperar la conexión
- **THEN** el error se sustituye por el estado de carga y luego por los productos o el estado vacío según la respuesta

### Requirement: Navegación móvil accesible
La cabecera SHALL ofrecer acceso a las secciones habilitadas del sitio y a WhatsApp en pantallas móviles usando los rótulos publicados. El menú SHALL poder operarse mediante teclado, informar su estado expandido y cerrarse mediante Escape o al seleccionar un destino.

#### Scenario: Uso del menú en celular
- **WHEN** el visitante abre el menú a un ancho de 360 píxeles y selecciona una sección
- **THEN** llega al destino, el menú se cierra y no aparece desplazamiento horizontal por la cabecera

#### Scenario: Uso mediante teclado
- **WHEN** el visitante abre el menú mediante teclado y pulsa Escape
- **THEN** el menú se cierra y el foco vuelve al control que lo abrió

#### Scenario: Destinos ocultos
- **WHEN** una sección opcional está oculta
- **THEN** el menú no ofrece enlaces hacia esa sección y conserva los accesos a catálogos y WhatsApp

### Requirement: Acceso visible al panel
La cabecera SHALL ofrecer un enlace identificado como acceso de administración que conduzca al login o al panel según la sesión, tanto en móvil como en escritorio.

#### Scenario: Acceso sin sesión
- **WHEN** una persona sin sesión activa el acceso de administración
- **THEN** llega a la pantalla de login y no a una acción decorativa sin destino

### Requirement: Contenido publicado como fuente del sitio
El sitio SHALL usar el contenido general publicado para anuncio, marca, presentación, historia, instrucciones, eventos y pie. SHALL usar el registro publicado de categorías para títulos y textos de catálogos y sus enlaces, respetar bloques opcionales y conservar productos y acceso administrativo.

#### Scenario: Cambio de textos y bloques opcionales
- **WHEN** se publican textos nuevos y se ocultan anuncio, testimonio, garantía o eventos
- **THEN** una nueva carga muestra los textos y omite los bloques ocultos sin alterar productos ni sus precios

#### Scenario: Textos de categoría actualizados
- **WHEN** se edita una categoría desde Categorías y un visitante carga el sitio
- **THEN** el catálogo usa sus textos actualizados sin recuperar títulos antiguos del editor general

### Requirement: Estados de carga y error del contenido
El sitio SHALL distinguir carga y fallo de contenido, ofreciendo reintento en español. Ante un fallo SHALL evitar sustituir los valores publicados por contactos o textos comerciales provisionales; si conserva una lectura exitosa de la sesión, SHALL indicar que no pudo actualizarla.

#### Scenario: Primera consulta fallida
- **WHEN** falla la lectura de contenido antes de disponer de una respuesta válida
- **THEN** se muestra un error con reintento y acceso al login, sin enlaces comerciales con números de respaldo

#### Scenario: Reintento exitoso
- **WHEN** el visitante reintenta y la lectura termina correctamente
- **THEN** se presenta el contenido publicado y desaparece el error

### Requirement: Catálogo extensible por categorías
El sitio SHALL mostrar una sección y un destino estable por categoría registrada, ordenados según su configuración. SHALL incorporar automáticamente categorías nuevas sin un cambio de código y distinguir su carga, vacío y error con reintento.

#### Scenario: Nueva categoría con productos
- **WHEN** se crea Tartas y se le asignan productos
- **THEN** una nueva visita encuentra una sección Tartas con sus productos y enlaces de pedido existentes

#### Scenario: Nueva categoría vacía
- **WHEN** una categoría registrada todavía no tiene productos
- **THEN** se muestra su sección con el mensaje vacío configurado sin afirmar un error de conexión

#### Scenario: Error de categorías
- **WHEN** falla la consulta de categorías
- **THEN** se informa el error con reintento sin sustituir el registro por dos categorías fijas


### Requirement: Navegación de categorías sin límite fijo
La navegación pública SHALL permitir acceder a todas las categorías registradas en móvil y escritorio, usando sus rótulos y destinos estables sin desbordar la cabecera al crecer la lista. La vista previa SHALL usar las mismas categorías publicadas sin modificarlas.

#### Scenario: Categorías numerosas
- **WHEN** existen varias categorías, incluidas nuevas después de las originales
- **THEN** pueden recorrerse por teclado y desde el celular hasta su sección correspondiente
