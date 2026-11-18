# Spec Delta

## Purpose

Presentar las recetas publicadas de Ideas Tita como un cuaderno de cocina que se puede abrir y recorrer pasando hojas, con lectura completa en móvil y escritorio.

## ADDED Requirements

### Requirement: Cuaderno inicialmente cerrado
La ruta pública `/recetas` SHALL comenzar con el cuaderno cerrado, el logo de Ideas Tita y el título «Libro de recetas de Ideas Tita». SHALL permitir abrir la tapa mediante su esquina o un control identificado y volver a cerrarla. Cada nueva entrada normal a la ruta SHALL comenzar por la tapa.

#### Scenario: Primera visita
- **WHEN** un visitante entra directamente o desde la navegación del sitio
- **THEN** encuentra la tapa cerrada y una indicación accesible para abrir el libro, sin exponer hojas por encima de la tapa

#### Scenario: Abrir y cerrar
- **WHEN** se abre la tapa y luego se activa Cerrar libro
- **THEN** se accede al índice y se puede regresar al estado cerrado sin salir de la ruta

### Requirement: Paso de hojas desde una esquina
El cuaderno SHALL permitir agarrar una esquina exterior y arrastrarla para avanzar o retroceder con ratón o tacto, mostrando el pliegue y las sombras mientras sigue el gesto. Al soltar SHALL completar un giro o devolver la hoja a su lugar. SHALL impedir giros simultáneos y respetar los extremos del libro.

#### Scenario: Arrastre completado y cancelado
- **WHEN** el visitante arrastra suficientemente la esquina y suelta, o la devuelve antes de completar el gesto
- **THEN** pasa exactamente una hoja o conserva la hoja original, respectivamente, sin saltos ni contenido duplicado

#### Scenario: Primera y última hoja
- **WHEN** se intenta retroceder desde la tapa o avanzar más allá de la última hoja
- **THEN** el cuaderno permanece en un estado válido y los controles indican ese límite

#### Scenario: Interacción táctil
- **WHEN** se pasa una hoja desde su esquina en un celular y luego se desplaza la página fuera del área de arrastre
- **THEN** ambas acciones funcionan sin bloquear el desplazamiento normal de la página ni activar una receta por accidente

### Requirement: Receta con presentación de cuadernillo y polaroid
Las hojas SHALL presentar título, descripción cuando exista, ingredientes y pasos numerados sobre un diseño de papel de cuaderno. La imagen SHALL mostrarse ligeramente inclinada dentro de un marco tipo polaroid, con un clip visual que la sujeta a la hoja, sin tapar información. El clip SHALL ser decorativo y la foto tener alternativa textual.

#### Scenario: Hoja completa
- **WHEN** se abre una receta publicada con imagen y descripción
- **THEN** se leen sus campos y se ve la fotografía enmarcada e inclinada con el clip, manteniendo la identidad visual de Ideas Tita

#### Scenario: Descripción ausente o foto no disponible
- **WHEN** falta descripción o falla la carga de la fotografía
- **THEN** se omite el bloque opcional o se muestra un estado de imagen identificable, y permanecen legibles los ingredientes y pasos

### Requirement: Continuación íntegra en hojas legibles
El cuaderno SHALL repartir las recetas largas entre las hojas necesarias sin truncar, solapar ni omitir texto. SHALL conservar orden y numeración de ingredientes y pasos y señalar las continuaciones. Al cambiar tamaño o terminar de cargar fuentes e imágenes SHALL mantener el punto de lectura sin perder contenido.

#### Scenario: Receta con muchos pasos
- **WHEN** ingredientes o pasos exceden la capacidad de una hoja
- **THEN** continúan en las siguientes con el mismo orden, incluida la continuación de un paso individual demasiado largo

#### Scenario: Adaptación de pantalla
- **WHEN** se lee a 360 píxeles o se cambia entre una y dos páginas visibles
- **THEN** el contenido sigue completo, con tamaño de texto legible y sin desplazamiento horizontal ni reinicio innecesario a la tapa

### Requirement: Índice y pestañas de categorías
El libro SHALL ofrecer un índice de recetas publicadas y etiquetas como pestañas seleccionables del cuaderno, incluida Todas. Elegir una receta SHALL llevar a su primera hoja; filtrar SHALL mantener el libro abierto y actualizar índice y secuencia de lectura. Una lista numerosa de pestañas SHALL seguir siendo accesible sin desbordamiento.

#### Scenario: Elegir una receta por índice
- **WHEN** se selecciona el título de una receta
- **THEN** se abre su comienzo y desde allí se puede continuar pasando hojas hacia adelante y atrás

#### Scenario: Seleccionar categoría
- **WHEN** se activa una pestaña de etiqueta o Todas
- **THEN** el índice y las recetas recorribles corresponden al filtro, y se identifica la selección activa

### Requirement: Lectura accesible y movimiento opcional
El libro SHALL ofrecer Anterior, Siguiente, Índice y Cerrar libro operables por teclado, con foco visible y anuncio del cambio de hoja. SHALL proporcionar lectura lineal del mismo contenido y respetar la preferencia de movimiento reducido sin animación de pliegue. Las páginas ocultas SHALL quedar fuera de la lectura y tabulación activas.

#### Scenario: Navegación sin arrastrar
- **WHEN** una persona usa Tab, botones o flechas en el lector sin estar escribiendo en un control
- **THEN** puede recorrer todo el contenido sin ratón, sin perder el foco y sin activar elementos de hojas ocultas

#### Scenario: Movimiento reducido o motor no disponible
- **WHEN** está activado movimiento reducido o no se puede inicializar la animación
- **THEN** se ofrece el mismo contenido y navegación sin pliegues, sin bloquear el acceso a las recetas

### Requirement: Estados honestos de carga y recuperación
El libro SHALL distinguir carga, vacío y error de consulta, con reintento en español. SHALL mostrar una página de cuaderno sin recetas cuando no hay publicaciones y nunca sustituir un fallo por recetas ficticias ni mostrar borradores.

#### Scenario: Abrir un libro vacío
- **WHEN** la carga termina sin recetas publicadas y se abre la tapa
- **THEN** aparece un mensaje de cuaderno todavía vacío que permite volver a cerrarlo

#### Scenario: Error durante la lectura
- **WHEN** falla la carga de una receta o deja de estar publicada
- **THEN** se informa la situación, se permite reintentar o volver al índice y se conserva un estado navegable del libro
