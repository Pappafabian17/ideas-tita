# bakery-product-catalog Specification

## Purpose

Define el modelo de datos y la API (lectura pública y administración) del catálogo de productos de la pastelería, incluida su categorización y la gestión de imágenes.

## Requirements

### Requirement: Categorización de productos
El sistema SHALL almacenar cada producto con el identificador de una categoría existente en el registro persistente. SHALL aceptar nuevas categorías registradas y conservar las referencias históricas budin y cosa-dulce.

#### Scenario: Alta de producto con categoría válida
- **WHEN** se crea un producto con una categoría registrada, incluida budin o cosa-dulce
- **THEN** el producto se guarda exitosamente con ese identificador de categoría

#### Scenario: Rechazo de categoría inválida
- **WHEN** se intenta crear o actualizar un producto con una categoría no registrada
- **THEN** el sistema rechaza la operación con 422 sin escribir datos

#### Scenario: Categoría nueva
- **WHEN** se crea Tartas en el panel y se asigna a un producto
- **THEN** se guarda su identificador sin requerir cambios de código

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

### Requirement: Validación de nombre y precio en el servidor
La API SHALL requerir un nombre con contenido después de quitar espacios de los extremos y un precio numérico finito mayor o igual a cero al crear o actualizar productos. SHALL rechazar datos inválidos con 422 sin modificar el catálogo.

#### Scenario: Rechazo de datos inválidos
- **WHEN** se crea o actualiza un producto con nombre vacío o de espacios, precio negativo, no numérico o no finito
- **THEN** se recibe 422 y no se inserta ni modifica el producto

#### Scenario: Precio cero y nombre válido
- **WHEN** una solicitud autorizada contiene nombre válido y precio cero
- **THEN** se acepta y se conserva el nombre sin espacios en sus extremos

### Requirement: Conservación de imagen al editar datos
La API SHALL conservar la imagen existente cuando la actualización omite image_url. Un image_url explícitamente nulo SHALL quitar la referencia externa; una subida exitosa SHALL reemplazar la imagen efectiva también cuando antes existía una URL externa.

#### Scenario: Actualización sin imagen
- **WHEN** se edita el precio de un producto sin enviar image_url ni subir otra imagen
- **THEN** se conserva su imagen efectiva tanto en el panel como en el catálogo público

#### Scenario: Reemplazo de imagen externa
- **WHEN** se sube exitosamente una imagen para un producto con URL externa
- **THEN** el panel y el catálogo público muestran la nueva imagen subida

### Requirement: Validación de archivos de imagen
La API SHALL aceptar solamente imágenes JPEG, PNG o WebP decodificables de hasta 5 MiB inclusive y hasta 25 millones de píxeles. SHALL verificar el contenido real sin confiar en nombre o tipo declarado y rechazar formatos incompatibles, archivos vacíos, corruptos o excesivos sin alterar la imagen previa.

#### Scenario: Archivo válido
- **WHEN** una administradora sube una imagen compatible dentro de los límites para un producto existente
- **THEN** se guarda con un nombre seguro y se devuelve una URL pública utilizable

#### Scenario: Archivo inválido
- **WHEN** el archivo está vacío, corrupto, tiene formato incompatible o excede los límites
- **THEN** se rechaza con 413 para exceso de bytes o 422 para contenido inválido y la imagen previa permanece disponible

### Requirement: Sustitución de imagen sin archivos huérfanos por fallo
La API SHALL comprobar la existencia del producto antes de persistir una imagen y SHALL preservar la referencia y archivo previos si falla la escritura o asociación. SHALL limpiar archivos nuevos de solicitudes fallidas.

#### Scenario: Producto inexistente
- **WHEN** se sube una imagen para un identificador válido sin producto asociado
- **THEN** se devuelve 404 sin crear archivos persistentes

#### Scenario: Fallo de persistencia
- **WHEN** falla la escritura o asociación de una imagen nueva
- **THEN** se informa el error, se conserva la imagen anterior y no queda el archivo nuevo sin asociación

### Requirement: Consultas por categorías registradas
El listado público SHALL permitir filtrar por identificador de categoría registrada y devolver solo sus productos. SHALL rechazar un filtro de categoría desconocida con 422 y mantener el listado completo cuando no se especifica filtro.

#### Scenario: Filtrar una categoría nueva
- **WHEN** un visitante consulta productos de una categoría nueva con productos asignados
- **THEN** recibe únicamente los productos de esa categoría

#### Scenario: Categoría registrada vacía
- **WHEN** se consulta una categoría registrada sin productos
- **THEN** se devuelve una lista vacía con 200
