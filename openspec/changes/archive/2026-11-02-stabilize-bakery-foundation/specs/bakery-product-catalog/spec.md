# Spec Delta

## Purpose

Conservar un catálogo coherente mediante validación de datos y manejo de imágenes que protege la información existente.

## ADDED Requirements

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
