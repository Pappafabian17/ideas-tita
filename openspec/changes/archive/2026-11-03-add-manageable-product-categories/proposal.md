# Proposal

## Why

Las categorías están fijadas en código como `budin` y `cosa-dulce`, por lo que ampliar o reorganizar la oferta exige modificar la aplicación. La dueña necesita guardarlas y editarlas desde el panel, y confirmó que las nuevas categorías también deben aparecer automáticamente en el sitio público.

## What Changes

- Agregar Categorías al panel para crear, listar y editar nombres, textos de presentación y orden del catálogo.
- Guardar categorías en MongoDB con identificadores estables: renombrarlas no cambia la asociación de productos ni sus enlaces.
- Cargar las opciones de categoría desde la API en el formulario de productos y validar que toda categoría asignada exista.
- Generar una sección pública por categoría, con estados de carga, vacío y error y enlaces utilizables desde móvil y escritorio.
- Conservar los productos actuales, sus categorías y los textos de catálogo ya editados, inicializando las dos categorías originales sin duplicarlas ni sobrescribirlas al reiniciar.
- Centralizar los textos de cada categoría en Categorías. El editor de contenido general indicará dónde editarlos, evitando dos lugares que compitan por el mismo título.
- **BREAKING**: reemplazar la enumeración fija de categorías por un registro persistente; las escrituras de los campos antiguos de títulos de catálogo se derivarán a Categorías. Los IDs históricos y las anclas públicas existentes se conservan.

Fuera de alcance: borrar o desactivar categorías, fusionarlas, reasignar productos en masa, subcategorías, múltiples categorías por producto y fotos de categoría. Se podrá cambiar la categoría de un producto desde su formulario actual.

## Capabilities

### New Capabilities

- `bakery-categories`: registro persistente de categorías, edición validada, orden público e inicialización compatible con los datos existentes.

### Modified Capabilities

- `bakery-product-catalog`: asociación a categorías registradas y filtros dinámicos en consultas públicas.
- `bakery-admin-dashboard`: pantalla de categorías y selector de categorías guardadas al crear o editar productos.
- `bakery-public-site`: catálogo y navegación que incorporan categorías nuevas automáticamente.
- `bakery-site-content`: propiedad de los textos de categoría trasladada al registro de categorías, conservando la edición de contenido general.

## Impact

Backend: nueva colección y router `categories`, validación de referencias en products, inicialización/migración desde `site_content.catalogs` y control de campos de contenido heredados. Frontend: rutas y navegación administrativa, formulario/listado de categorías, ProductForm/AdminProducts, catálogo público, Header/Hero y vista previa. Las tarjetas existentes y las anclas `carta-budines` y `cosas-dulces` se conservan para sus IDs históricos. Requiere respaldo y comprobación de datos previos, pruebas de persistencia, nombres duplicados, concurrencia, productos y contenido editable. La base contractual del editor de contenido se sincronizó sin archivar ese cambio; esta propuesta depende de su implementación existente.
