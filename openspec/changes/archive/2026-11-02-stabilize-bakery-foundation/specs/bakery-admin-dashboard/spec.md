# Spec Delta

## Purpose

Permitir a la administradora gestionar su catálogo con una sesión comprobada y recuperar operaciones parcialmente completadas.

## ADDED Requirements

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
