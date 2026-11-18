# Spec Delta

## Purpose

Ofrecer un catálogo público con estados comprensibles y navegación utilizable desde dispositivos móviles y escritorio.

## ADDED Requirements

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
La cabecera SHALL ofrecer acceso a las mismas secciones del sitio y a WhatsApp en pantallas móviles. El menú SHALL poder operarse mediante teclado, informar su estado expandido y cerrarse mediante Escape o al seleccionar un destino.

#### Scenario: Uso del menú en celular
- **WHEN** el visitante abre el menú a un ancho de 360 píxeles y selecciona una sección
- **THEN** llega al destino, el menú se cierra y no aparece desplazamiento horizontal por la cabecera

#### Scenario: Uso mediante teclado
- **WHEN** el visitante abre el menú mediante teclado y pulsa Escape
- **THEN** el menú se cierra y el foco vuelve al control que lo abrió

### Requirement: Acceso visible al panel
La cabecera SHALL ofrecer un enlace identificado como acceso de administración que conduzca al login o al panel según la sesión, tanto en móvil como en escritorio.

#### Scenario: Acceso sin sesión
- **WHEN** una persona sin sesión activa el acceso de administración
- **THEN** llega a la pantalla de login y no a una acción decorativa sin destino
