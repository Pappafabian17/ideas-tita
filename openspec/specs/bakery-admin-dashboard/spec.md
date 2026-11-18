# bakery-admin-dashboard Specification

## Purpose

Define el comportamiento del panel administrativo en React que permite a la pastelería iniciar sesión y gestionar su catálogo de productos sin depender de herramientas externas.

## Requirements

### Requirement: Inicio de sesión de administrador
El sistema SHALL permitir a un administrador iniciar sesión con usuario y contraseña, usando el endpoint de autenticación existente.

#### Scenario: Login exitoso
- **WHEN** el administrador ingresa credenciales válidas
- **THEN** el sistema lo autentica y lo redirige al panel de gestión de productos

#### Scenario: Login fallido
- **WHEN** el administrador ingresa credenciales inválidas
- **THEN** el sistema muestra un mensaje de error y no otorga acceso

### Requirement: Acceso restringido al panel
El sistema SHALL impedir el acceso a las pantallas de gestión de productos a cualquier usuario que no tenga una sesión de administrador válida.

#### Scenario: Acceso sin sesión
- **WHEN** un usuario sin sesión iniciada intenta acceder a una ruta del panel admin
- **THEN** el sistema lo redirige a la pantalla de login

### Requirement: Listado administrativo de productos
El sistema SHALL mostrar, dentro del panel admin, el listado completo de productos con sus datos y una acción de editar y eliminar por producto.

#### Scenario: Visualización del listado
- **WHEN** el administrador autenticado abre el panel
- **THEN** ve la lista de todos los productos existentes con opciones de editar y eliminar

### Requirement: Alta y edición de producto
El sistema SHALL permitir al administrador crear un producto nuevo o editar uno existente mediante un formulario con nombre, descripción, categoría, precio, badge, tags, presentación e imagen.

#### Scenario: Creación de producto
- **WHEN** el administrador completa el formulario de alta y lo envía
- **THEN** el producto se crea y aparece en el listado administrativo

#### Scenario: Edición de producto
- **WHEN** el administrador modifica los datos de un producto existente y guarda
- **THEN** los cambios se reflejan en el listado administrativo y en el sitio público

### Requirement: Eliminación de producto
El sistema SHALL permitir al administrador eliminar un producto existente, pidiendo confirmación antes de ejecutar la acción.

#### Scenario: Eliminación confirmada
- **WHEN** el administrador confirma la eliminación de un producto
- **THEN** el producto se elimina y deja de aparecer en el listado administrativo y en el sitio público

### Requirement: Comprobación y vencimiento de sesión administrativa
El panel SHALL comprobar la sesión con el servidor antes de mostrar pantallas de gestión. Ante un 401 en una petición administrativa SHALL eliminar el token local y redirigir al login con un mensaje comprensible en español.

#### Scenario: Token vencido al entrar
- **WHEN** se abre una ruta administrativa con un token vencido o inválido
- **THEN** no se muestran las herramientas de gestión y se solicita iniciar sesión nuevamente

#### Scenario: Sesión vence durante una operación
- **WHEN** una operación administrativa recibe 401
- **THEN** se elimina el token y se vuelve al login sin mostrar un guardado exitoso

#### Scenario: Error de conexión al comprobar sesión
- **WHEN** el servidor no puede ser consultado por un fallo de red
- **THEN** se muestra un error con reintento, sin borrar el token ni habilitar las herramientas de gestión

### Requirement: Recuperación del guardado parcial de producto
El panel SHALL distinguir un producto guardado cuya imagen falló de un producto no guardado. SHALL conservar el identificador guardado, permitir reintentar la imagen sobre él e informar que el producto existe si se abandona el formulario.

#### Scenario: Imagen rechazada después del alta
- **WHEN** la creación del producto termina correctamente pero la subida de imagen falla
- **THEN** se informa que los datos se guardaron y la imagen no, y el reintento utiliza el mismo producto sin crear otro

#### Scenario: Salida después de guardado parcial
- **WHEN** la administradora cierra el formulario después de que solamente los datos se guardaron
- **THEN** el listado se actualiza y muestra el producto existente sin afirmar que la operación completa fue cancelada

### Requirement: Presentación de errores de formulario
El panel SHALL presentar en español los errores de validación de producto e imagen y conservar los valores ingresados para su corrección.

#### Scenario: Datos rechazados por la API
- **WHEN** la API rechaza un nombre, precio o imagen inválidos
- **THEN** el formulario muestra un mensaje legible, conserva los campos y permite corregirlos sin duplicar productos

### Requirement: Inicialización controlada de administradora única
El sistema SHALL permitir crear la primera administradora mediante un procedimiento local explícito, sin un registro público habilitado. SHALL conservar cuentas existentes y garantizar una sola administradora aun ante intentos simultáneos.

#### Scenario: Inicialización de una instalación nueva
- **WHEN** se ejecuta el procedimiento local con credenciales válidas sin administradora existente
- **THEN** se crea una cuenta y se puede iniciar sesión con ella sin registrar su contraseña en archivos versionados ni logs

#### Scenario: Segunda inicialización o concurrencia
- **WHEN** se intenta crear otra administradora, secuencial o simultáneamente
- **THEN** queda una única cuenta y se informa el rechazo sin modificar sus credenciales

#### Scenario: Registro remoto
- **WHEN** un cliente llama al antiguo endpoint público de signup
- **THEN** no se crea ninguna cuenta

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

### Requirement: Gestión administrativa de categorías
El panel SHALL ofrecer Categorías junto a Productos y Contenido del sitio, con una pantalla protegida para listar, crear y editar categorías y su orden. SHALL confirmar éxito solo al guardar y conservar el formulario ante errores.

#### Scenario: Crear categoría
- **WHEN** la administradora abre Categorías y guarda un nombre válido
- **THEN** la categoría aparece en el listado y queda disponible para asignarla a productos

#### Scenario: Editar presentación y orden
- **WHEN** la administradora cambia textos u orden de una categoría y guarda
- **THEN** una nueva carga del catálogo muestra esos valores y el orden elegido

#### Scenario: Error o sesión vencida
- **WHEN** una operación falla por validación, conexión o sesión vencida
- **THEN** se muestra un mensaje en español, no se confirma éxito y ante 401 se aplica el retorno al login existente


### Requirement: Selector de categoría desde datos guardados
El formulario de productos SHALL cargar las categorías guardadas, mostrar sus nombres y conservar la categoría seleccionada de un producto existente. Durante carga o error SHALL impedir guardados con una selección inventada y ofrecer reintento.

#### Scenario: Elegir categoría nueva
- **WHEN** la administradora abre un producto después de crear Tartas
- **THEN** puede seleccionar Tartas y guardar el producto con su identificador

#### Scenario: Editar producto después de renombrar categoría
- **WHEN** se abre un producto cuya categoría fue renombrada
- **THEN** sigue seleccionada la misma categoría con su nombre actualizado

#### Scenario: Error al cargar opciones
- **WHEN** no se pueden consultar las categorías
- **THEN** el formulario conserva sus campos, informa el error y permite reintentar antes de guardar
