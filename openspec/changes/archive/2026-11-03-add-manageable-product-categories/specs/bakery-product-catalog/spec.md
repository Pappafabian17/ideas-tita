# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Consultas por categorías registradas
El listado público SHALL permitir filtrar por identificador de categoría registrada y devolver solo sus productos. SHALL rechazar un filtro de categoría desconocida con 422 y mantener el listado completo cuando no se especifica filtro.

#### Scenario: Filtrar una categoría nueva
- **WHEN** un visitante consulta productos de una categoría nueva con productos asignados
- **THEN** recibe únicamente los productos de esa categoría

#### Scenario: Categoría registrada vacía
- **WHEN** se consulta una categoría registrada sin productos
- **THEN** se devuelve una lista vacía con 200
