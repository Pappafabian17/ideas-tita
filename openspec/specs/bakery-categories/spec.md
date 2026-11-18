# bakery-categories Specification

## Purpose

Conservar las categorías del emprendimiento y permitir que crezcan y cambien sin modificar código ni perder asociaciones de productos.

## Requirements


### Requirement: Categorías persistentes con identidad estable
El sistema SHALL guardar cada categoría con un identificador inmutable, un nombre, textos opcionales de presentación, rótulo opcional de navegación y orden. SHALL conservar sus datos entre reinicios y mantener asociados sus productos cuando se renombre.

#### Scenario: Crear y recuperar una categoría
- **WHEN** una administradora crea Tartas y vuelve a abrir el panel después de reiniciar la aplicación
- **THEN** la categoría sigue disponible con el mismo identificador y sus valores guardados

#### Scenario: Renombrar categoría con productos
- **WHEN** una administradora cambia el nombre de una categoría que tiene productos
- **THEN** el nombre actualizado se muestra en el panel y como título público, sin cambiar los identificadores de categoría o producto ni sus asociaciones


### Requirement: Validación y unicidad de categorías
El sistema SHALL exigir nombre de 1 a 200 caracteres con contenido, limitar los textos, validar orden entero no negativo y rechazar nombres duplicados ignorando mayúsculas y espacios redundantes. Los errores SHALL conservar los datos anteriores.

#### Scenario: Nombre inválido o repetido
- **WHEN** se crea o edita una categoría con nombre vacío, excesivo o equivalente al de otra
- **THEN** se rechaza sin insertar ni modificar una categoría, con 422 para datos inválidos o 409 para duplicados

#### Scenario: Altas simultáneas equivalentes
- **WHEN** dos solicitudes intentan crear categorías con el mismo nombre normalizado
- **THEN** solo una se guarda y la otra recibe 409


### Requirement: Acceso público de lectura y administración protegida
El sistema SHALL permitir consultar las categorías públicas sin token y reservar creación y edición a una administradora con sesión válida. SHALL ordenarlas por orden y desempate estable y excluir datos internos de la lectura pública.

#### Scenario: Lectura sin sesión
- **WHEN** un visitante consulta las categorías
- **THEN** recibe nombres, textos y destinos públicos en el mismo orden que usa el catálogo

#### Scenario: Escritura sin autorización
- **WHEN** un cliente sin sesión válida intenta crear o editar una categoría
- **THEN** recibe 401 sin modificar datos


### Requirement: Edición de categorías sin sobrescritura silenciosa
El sistema SHALL rechazar una edición basada en una revisión obsoleta con 409. El formulario SHALL conservar los campos locales y permitir recargar la categoría publicada después de confirmar el descarte.

#### Scenario: Dos pestañas editan una categoría
- **WHEN** una pestaña guarda y otra intenta guardar la revisión anterior
- **THEN** la segunda conserva su edición, informa el conflicto y no sobrescribe los cambios de la primera


### Requirement: Inicialización compatible de categorías históricas
El sistema SHALL conservar los identificadores budin y cosa-dulce, los productos que los usan y los textos de catálogo ya publicados al inicializar el registro. SHALL evitar duplicados y no restablecer valores iniciales sobre categorías editadas.

#### Scenario: Instalación existente con textos personalizados
- **WHEN** se inicializan las categorías a partir de una instalación existente
- **THEN** los títulos, descripciones y rótulos personalizados se conservan en las dos categorías históricas y los productos mantienen sus referencias

#### Scenario: Reinicialización
- **WHEN** se repite la inicialización después de editar una categoría
- **THEN** se conservan los valores editados sin duplicar registros
