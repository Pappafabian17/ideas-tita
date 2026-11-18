# Spec Delta

## Purpose

Define el modelo de datos y la API (lectura pública y administración) del catálogo de productos de la pastelería, incluida su categorización y la gestión de imágenes.

## ADDED Requirements

### Requirement: Categorización de productos
El sistema SHALL almacenar cada producto con una categoría cuyo valor sea `budin` o `cosa-dulce`.

#### Scenario: Alta de producto con categoría válida
- **WHEN** se crea un producto con categoría `budin` o `cosa-dulce`
- **THEN** el producto se guarda exitosamente con esa categoría

#### Scenario: Rechazo de categoría inválida
- **WHEN** se intenta crear un producto con una categoría distinta a `budin` o `cosa-dulce`
- **THEN** el sistema rechaza la operación con un error de validación

### Requirement: Precio del producto
El sistema SHALL requerir un precio numérico para cada producto, tanto en la creación como en la actualización.

#### Scenario: Alta sin precio
- **WHEN** se intenta crear un producto sin especificar el precio
- **THEN** el sistema rechaza la operación con un error de validación

### Requirement: Metadatos de presentación de producto
El sistema SHALL permitir asociar a cada producto un badge opcional, una lista de tags, y un texto de presentación (por ejemplo "Caja x6") para productos vendidos por unidad agrupada.

#### Scenario: Producto con badge y tags
- **WHEN** se crea un producto incluyendo badge y una lista de tags
- **THEN** esos valores quedan asociados al producto y se devuelven en las consultas posteriores

#### Scenario: Producto sin metadatos opcionales
- **WHEN** se crea un producto sin badge, tags ni presentación
- **THEN** el producto se guarda correctamente con esos campos vacíos o ausentes

### Requirement: Listado público de productos
El sistema SHALL exponer un endpoint de lectura que no requiere autenticación y que devuelve los productos disponibles.

#### Scenario: Acceso público sin token
- **WHEN** un cliente sin token de autenticación solicita el listado público de productos
- **THEN** el sistema responde con la lista de productos (200) sin exigir credenciales

#### Scenario: Datos administrativos no expuestos
- **WHEN** se consulta el listado público de productos
- **THEN** la respuesta no incluye información interna de administración, como la ruta de archivo en disco de la imagen

### Requirement: Gestión administrativa del catálogo
El sistema SHALL permitir a un usuario administrador autenticado crear, actualizar, listar y eliminar productos.

#### Scenario: CRUD requiere autenticación de admin
- **WHEN** un cliente sin rol de administrador intenta crear, actualizar o eliminar un producto
- **THEN** el sistema rechaza la operación con un error de autorización

#### Scenario: Admin autenticado gestiona productos
- **WHEN** un administrador autenticado envía una solicitud de creación, actualización o eliminación de un producto
- **THEN** el sistema aplica el cambio y devuelve el estado actualizado del producto

### Requirement: Subida de imagen de producto
El sistema SHALL permitir a un administrador autenticado subir una imagen asociada a un producto existente.

#### Scenario: Subida exitosa de imagen
- **WHEN** un administrador autenticado sube un archivo de imagen para un producto existente
- **THEN** el sistema almacena la imagen y la asocia al producto

#### Scenario: Producto inexistente
- **WHEN** se intenta subir una imagen para un id de producto que no existe
- **THEN** el sistema responde con un error 404
