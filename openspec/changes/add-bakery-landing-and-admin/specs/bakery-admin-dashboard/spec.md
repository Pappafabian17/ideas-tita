# Spec Delta

## Purpose

Define el comportamiento del panel administrativo en React que permite a la pastelería iniciar sesión y gestionar su catálogo de productos sin depender de herramientas externas.

## ADDED Requirements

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
