# Spec Delta

## ADDED Requirements

### Requirement: Gestión protegida de recetas
El panel SHALL ofrecer Recetas en `/admin/recetas` junto a las secciones existentes. SHALL listar recetas, distinguir borradores y publicaciones y permitir crear o editar título, descripción opcional, imagen, ingredientes, pasos y etiquetas. SHALL reutilizar la comprobación de sesión y el retorno al login ante 401.

#### Scenario: Acceso administrativo
- **WHEN** una administradora entra a Recetas con sesión válida
- **THEN** puede listar y editar sus recetas sin afectar Productos, Categorías ni Contenido del sitio

#### Scenario: Acceso directo sin autorización
- **WHEN** se abre la ruta sin sesión válida o la sesión vence durante una operación
- **THEN** no se habilita gestión sin autorización y se aplica el flujo de login existente sin afirmar un guardado exitoso

### Requirement: Editor de ingredientes y pasos ordenados
El editor SHALL permitir agregar, corregir, eliminar y mover ingredientes y pasos mediante controles utilizables en móvil y por teclado. SHALL permitir guardar borradores incompletos, cancelar con descarte explícito y previsualizar la composición del cuaderno sin publicar los cambios.

#### Scenario: Reordenar la preparación
- **WHEN** se mueve un paso y se guarda un borrador
- **THEN** se conserva su nuevo lugar y la numeración de la receta se actualiza sin perder el texto

#### Scenario: Previsualizar y cancelar
- **WHEN** se modifican campos, se abre la vista previa y luego se cancela confirmando el descarte
- **THEN** se muestran primero los cambios locales en el diseño del libro y después los últimos datos guardados, sin realizar una publicación

#### Scenario: Salir con cambios pendientes
- **WHEN** se navega o se intenta cerrar sesión con cambios sin guardar
- **THEN** se permite permanecer editando o confirmar el descarte antes de salir, salvo vencimiento de sesión

### Requirement: Publicación y recuperación de recetas en el panel
El editor SHALL diferenciar Guardar borrador, Publicar y Retirar publicación. SHALL bloquear envíos repetidos, confirmar éxito solo con respuesta del servidor y conservar campos ante validación, conflicto o red. Una imagen fallida SHALL poder reintentarse sobre el mismo borrador; una respuesta de alta desconocida SHALL exigir revisar el listado antes de repetirla.

#### Scenario: Publicar una receta completa
- **WHEN** se guarda la receta y su imagen y se confirma Publicar
- **THEN** el panel indica la versión publicada y una nueva visita al libro recibe esa receta completa

#### Scenario: Imagen fallida o conflicto
- **WHEN** falla la imagen o se rechaza una revisión obsoleta
- **THEN** se conserva el formulario, se informa en español y se permite reintentar sobre el mismo borrador o recargar tras confirmar el descarte

#### Scenario: Cambios pendientes de publicar
- **WHEN** se guarda un borrador diferente de su última publicación
- **THEN** el panel identifica que hay cambios pendientes y no presenta Guardar borrador como una publicación
