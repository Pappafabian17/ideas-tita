# Spec Delta

## ADDED Requirements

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
