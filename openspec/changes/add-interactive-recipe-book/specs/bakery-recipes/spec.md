# Spec Delta

## Purpose

Conservar recetas completas y sus fotografías, permitiendo prepararlas en privado y compartir únicamente las versiones publicadas por Ideas Tita.

## ADDED Requirements

### Requirement: Recetas persistentes con contenido ordenado
El sistema SHALL conservar cada receta con identidad estable, título, descripción opcional, imagen, ingredientes ordenados, pasos ordenados y etiquetas opcionales. SHALL permitir guardar un borrador con título aunque todavía falten los demás campos y recuperar sus datos después de reiniciar.

#### Scenario: Recuperar una receta completa
- **WHEN** se guarda una receta con foto, ingredientes y pasos y se reinicia la aplicación
- **THEN** conserva la misma identidad, contenido e imagen, con el orden original de ingredientes y pasos

#### Scenario: Descripción omitida y borrador incompleto
- **WHEN** se guarda un borrador con título y sin descripción, imagen o pasos
- **THEN** se guarda como contenido privado sin inventar valores ni publicarlo

### Requirement: Publicación explícita de recetas completas
El sistema SHALL publicar únicamente recetas con título, imagen válida, al menos un ingrediente y al menos un paso. Guardar cambios en un borrador SHALL conservar intacta la última versión pública hasta publicar de nuevo. SHALL permitir retirar una publicación sin borrar el borrador.

#### Scenario: Publicación incompleta rechazada
- **WHEN** se intenta publicar una receta sin imagen, ingredientes o pasos
- **THEN** se rechaza con 422 indicando los campos faltantes y no aparece una receta incompleta en el libro

#### Scenario: Edición posterior a la publicación
- **WHEN** se cambian textos o foto de una receta publicada y se guarda solamente el borrador
- **THEN** el administrador recupera sus cambios y los visitantes siguen recibiendo la versión publicada anterior

#### Scenario: Publicar o retirar
- **WHEN** la administradora confirma publicar una revisión completa o retirar una publicación
- **THEN** las nuevas consultas públicas muestran esa versión completa o dejan de ofrecer la receta, respectivamente

### Requirement: Lectura pública limitada a publicaciones
El sistema SHALL permitir leer recetas publicadas sin sesión y reservar borradores, escrituras y medios privados a una administradora autenticada. Las respuestas públicas SHALL excluir revisiones, rutas de disco y contenido no publicado. Un borrador o una publicación retirada SHALL responder como no disponible ante una consulta pública directa.

#### Scenario: Intento de acceso privado
- **WHEN** un cliente sin sesión válida solicita un borrador, su imagen privada o una escritura
- **THEN** recibe 401 y no se exponen ni modifican datos privados

#### Scenario: Identificador de borrador conocido
- **WHEN** un visitante consulta públicamente una receta que nunca se publicó o fue retirada
- **THEN** recibe 404 también para su imagen pública y no puede obtener la versión privada

#### Scenario: Libro todavía vacío
- **WHEN** se consultan publicaciones en una instalación sin recetas publicadas
- **THEN** se recibe 200 con una lista vacía, sin recetas ficticias ni borradores

### Requirement: Validación y concurrencia de recetas
El sistema SHALL validar tamaños, campos conocidos y contenido de ingredientes, pasos y etiquetas como texto literal. Las modificaciones, imágenes y publicaciones SHALL exigir la revisión vigente y rechazar una revisión obsoleta con 409, sin sobrescribir otra edición. Los errores de datos SHALL devolver 422 y los de disponibilidad 503.

#### Scenario: Datos fuera de límites
- **WHEN** se envían textos excesivos, elementos de espacios, orden inválido o campos desconocidos
- **THEN** se rechaza toda la operación sin alterar el borrador ni la publicación

#### Scenario: Dos pestañas guardan la misma revisión
- **WHEN** dos operaciones intentan modificar o publicar una receta desde la misma revisión
- **THEN** solo una se aplica y la otra recibe 409 sin perder el estado guardado

#### Scenario: Texto con etiquetas HTML
- **WHEN** una receta contiene etiquetas o scripts como parte de sus textos
- **THEN** se muestran literalmente en administrador, vista previa y libro, sin ejecutar código

### Requirement: Fotografías de receta validadas y conservadas
El sistema SHALL admitir JPEG, PNG y WebP reales de hasta 5 MiB y 25 millones de píxeles. SHALL conservar la foto efectiva cuando no se reemplaza y preservar las imágenes anteriores si falla una subida. Una imagen de borrador SHALL permanecer privada hasta que se publique la receta que la utiliza.

#### Scenario: Reemplazo fallido
- **WHEN** se sube un archivo corrupto, incompatible, excesivo o cuya asociación falla
- **THEN** se informa 422, 413 o un error de disponibilidad según corresponda, y la imagen previa continúa disponible

#### Scenario: Imagen nueva pendiente de publicación
- **WHEN** se reemplaza la foto de un borrador cuya receta ya tiene una publicación
- **THEN** la vista privada muestra la foto nueva y la publicación conserva la anterior hasta publicar otra vez

### Requirement: Etiquetas propias del recetario
Las recetas SHALL admitir varias etiquetas que actúan como categorías del cuaderno, independientes de las categorías de productos. La consulta pública SHALL ofrecer etiquetas y filtros obtenidos solo de recetas publicadas, comparando nombres equivalentes sin distinguir mayúsculas o espacios redundantes y manteniendo un orden estable de recetas.

#### Scenario: Etiquetas nuevas y equivalentes
- **WHEN** se publican recetas etiquetadas como «Para el mate» y « para EL mate »
- **THEN** el cuaderno ofrece una sola pestaña equivalente y el filtro recupera ambas recetas sin modificar productos

#### Scenario: Etiqueta privada o filtro sin coincidencias
- **WHEN** una etiqueta solo existe en borradores o se consulta un filtro sin publicaciones
- **THEN** no se revela la etiqueta privada y el filtro público devuelve una lista vacía válida
