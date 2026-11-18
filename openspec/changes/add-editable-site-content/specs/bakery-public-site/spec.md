# Spec Delta

## MODIFIED Requirements

### Requirement: Presentación de la marca y propuesta de valor
El sistema SHALL mostrar una sección principal (hero) con el nombre de la marca, un mensaje de propuesta de valor y llamados a la acción hacia el catálogo y WhatsApp, usando los textos publicados desde el panel.

#### Scenario: Carga del hero
- **WHEN** un visitante abre la landing
- **THEN** ve el hero con el mensaje principal y dos botones: uno que navega al catálogo de budines y otro que abre WhatsApp

#### Scenario: Presentación editada
- **WHEN** la administradora publica nuevos textos de presentación y un visitante carga el sitio
- **THEN** ve la marca, el mensaje y las etiquetas de botones publicados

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

## ADDED Requirements

### Requirement: Contenido publicado como fuente del sitio
El sitio SHALL usar el contenido publicado para anuncio, marca, navegación, presentación, historia, títulos y descripciones de catálogos, instrucciones, eventos y pie de página. SHALL respetar la visibilidad de bloques opcionales y conservar las consultas de productos y el acceso administrativo existentes.

#### Scenario: Cambio de textos y bloques opcionales
- **WHEN** se publican textos nuevos y se ocultan anuncio, testimonio, garantía o eventos
- **THEN** una nueva carga muestra los textos y omite los bloques ocultos sin alterar productos ni sus precios

### Requirement: Estados de carga y error del contenido
El sitio SHALL distinguir carga y fallo de contenido, ofreciendo reintento en español. Ante un fallo SHALL evitar sustituir los valores publicados por contactos o textos comerciales provisionales; si conserva una lectura exitosa de la sesión, SHALL indicar que no pudo actualizarla.

#### Scenario: Primera consulta fallida
- **WHEN** falla la lectura de contenido antes de disponer de una respuesta válida
- **THEN** se muestra un error con reintento y acceso al login, sin enlaces comerciales con números de respaldo

#### Scenario: Reintento exitoso
- **WHEN** el visitante reintenta y la lectura termina correctamente
- **THEN** se presenta el contenido publicado y desaparece el error
