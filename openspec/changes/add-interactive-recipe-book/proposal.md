# Proposal

## Why

Ideas Tita necesita compartir recetas completas en una experiencia que conserve el carácter artesanal de la marca. Un cuaderno interactivo permite recorrerlas como un libro real, mientras la administradora mantiene el contenido sin editar código.

## What Changes

- Ruta pública `/recetas` con tapa inicialmente cerrada, logo de Ideas Tita y título «Libro de recetas de Ideas Tita».
- Apertura y paso de hojas desde una esquina con ratón o tacto, pliegue y sombras; botones y teclado equivalentes, lectura sin movimiento y adaptación a móvil.
- Hojas de cuaderno con título, descripción opcional, foto inclinada dentro de un marco polaroid con clip, ingredientes y pasos numerados. Las recetas largas continúan en las hojas necesarias sin recortarse.
- Índice y categorías presentadas como etiquetas/pestañas del cuaderno, con filtro y opción Todas. Son etiquetas de recetas independientes de las categorías comerciales de productos.
- Backend persistente para recetas, imágenes y etiquetas, con lectura pública limitada a publicaciones y gestión autenticada.
- Pantalla `/admin/recetas` para crear, editar, ordenar ingredientes y pasos, guardar borradores, previsualizar, publicar y retirar de publicación. Publicar exige receta completa e imagen válida.
- Revisiones para evitar sobrescrituras y recuperación de errores sin perder el formulario ni duplicar altas.
- Accesos al libro desde el sitio público y a Recetas desde el panel existente.

## Capabilities

### New Capabilities

- `bakery-recipes`: datos, imágenes, etiquetas, borradores, publicación y acceso seguro a recetas persistentes.
- `bakery-recipe-book`: experiencia pública de cuaderno cerrado, apertura, hojas interactivas, composición editorial, índice y lectura accesible.

### Modified Capabilities

- `bakery-admin-dashboard`: incorporación de Recetas y editor protegido con gestión de borradores y publicación.
- `bakery-public-site`: navegación hacia la ruta del libro y retorno al catálogo sin perder los destinos existentes.

## Impact

Se ampliarán FastAPI/MongoDB con una colección `recipes` y rutas `/api/recipes`, reutilizando la autenticación y validación de imágenes existentes. El frontend incorporará rutas, formularios y un motor de hojas HTML cargado solo para el recetario. Los estilos conservarán la paleta actual; polaroid, clip y papel se dibujarán con CSS/SVG. Se agregan pruebas de API, interfaz y navegador con MongoDB aislado.

Se conserva el catálogo, sus categorías y el contenido publicado. No se incluyen comentarios, favoritos, cuentas de visitantes, vídeo, exportación PDF, colaboración simultánea ni administración independiente de etiquetas. El alcance permite guardar y retirar recetas; la eliminación definitiva queda fuera de esta etapa.
