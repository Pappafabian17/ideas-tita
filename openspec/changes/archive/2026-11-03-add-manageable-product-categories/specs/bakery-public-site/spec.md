# Spec Delta

## MODIFIED Requirements

### Requirement: Catálogo de budines
El sistema SHALL mostrar los productos de la categoría histórica budin con su presentación guardada y conservar el destino carta-budines. Cada producto SHALL mostrar imagen, nombre, precio, descripción, badge y tags cuando existan.

#### Scenario: Renderizado del catálogo de budines
- **WHEN** la landing carga el listado público de productos
- **THEN** muestra una tarjeta por cada producto de categoría budin con sus datos y el nombre publicado de esa categoría

#### Scenario: Catálogo vacío
- **WHEN** no hay productos de categoría budin disponibles
- **THEN** la sección se muestra sin tarjetas, sin generar un error visible

### Requirement: Catálogo de cosas dulces
El sistema SHALL mostrar los productos de la categoría histórica cosa-dulce con su presentación guardada y conservar el destino cosas-dulces. Cada producto SHALL mostrar imagen, nombre, precio por presentación y descripción.

#### Scenario: Renderizado del catálogo de cosas dulces
- **WHEN** la landing carga el listado público de productos
- **THEN** muestra una tarjeta por cada producto de categoría cosa-dulce con sus datos y el nombre publicado de esa categoría

### Requirement: Contenido publicado como fuente del sitio
El sitio SHALL usar el contenido general publicado para anuncio, marca, presentación, historia, instrucciones, eventos y pie. SHALL usar el registro publicado de categorías para títulos y textos de catálogos y sus enlaces, respetar bloques opcionales y conservar productos y acceso administrativo.

#### Scenario: Cambio de textos y bloques opcionales
- **WHEN** se publican textos nuevos y se ocultan anuncio, testimonio, garantía o eventos
- **THEN** una nueva carga muestra los textos y omite los bloques ocultos sin alterar productos ni sus precios

#### Scenario: Textos de categoría actualizados
- **WHEN** se edita una categoría desde Categorías y un visitante carga el sitio
- **THEN** el catálogo usa sus textos actualizados sin recuperar títulos antiguos del editor general

## ADDED Requirements

### Requirement: Catálogo extensible por categorías
El sitio SHALL mostrar una sección y un destino estable por categoría registrada, ordenados según su configuración. SHALL incorporar automáticamente categorías nuevas sin un cambio de código y distinguir su carga, vacío y error con reintento.

#### Scenario: Nueva categoría con productos
- **WHEN** se crea Tartas y se le asignan productos
- **THEN** una nueva visita encuentra una sección Tartas con sus productos y enlaces de pedido existentes

#### Scenario: Nueva categoría vacía
- **WHEN** una categoría registrada todavía no tiene productos
- **THEN** se muestra su sección con el mensaje vacío configurado sin afirmar un error de conexión

#### Scenario: Error de categorías
- **WHEN** falla la consulta de categorías
- **THEN** se informa el error con reintento sin sustituir el registro por dos categorías fijas

### Requirement: Navegación de categorías sin límite fijo
La navegación pública SHALL permitir acceder a todas las categorías registradas en móvil y escritorio, usando sus rótulos y destinos estables sin desbordar la cabecera al crecer la lista. La vista previa SHALL usar las mismas categorías publicadas sin modificarlas.

#### Scenario: Categorías numerosas
- **WHEN** existen varias categorías, incluidas nuevas después de las originales
- **THEN** pueden recorrerse por teclado y desde el celular hasta su sección correspondiente
