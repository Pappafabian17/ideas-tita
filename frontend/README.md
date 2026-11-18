# Frontend de Ideas Tita

## Libro de recetas

El libro público está en `/recetas` y la gestión privada en `/admin/recetas`. El enlace Libro de recetas de la landing conduce a una tapa cerrada con el logo de Ideas Tita. Abrir libro o arrastrar una esquina permite comenzar; Anterior/Siguiente, Índice y Cerrar libro ofrecen alternativas por teclado. En móvil se ve una hoja; en escritorio, dos cuando caben. Las pestañas de etiquetas filtran el índice y Todas restaura la selección completa. Las etiquetas son propias del recetario y no cambian categorías de productos.

En Recetas, crear una receta con título y Guardar borrador permite continuar otro día. Se pueden agregar, quitar y subir/bajar ingredientes y pasos sin arrastrarlos. Descripción y etiquetas son opcionales. La fotografía admite JPEG/PNG/WebP reales de hasta 5 MiB; publicar requiere título, foto, ingrediente y paso completos. El nombre de la receta se usa como alternativa textual de la foto.

Guardar borrador no publica. Publicar confirma el guardado de los campos y la imagen antes de publicar la revisión nueva. Si ya existe una publicación, continúa intacta mientras se edita el borrador. Retirar publicación conserva el borrador para más adelante. Los estados distinguen Borrador, Publicada y Con cambios pendientes. No se incluye eliminación definitiva.

La vista previa usa campos locales y la foto seleccionada sin publicarlos. Volver a editar conserva el formulario. Cancelar o navegar con cambios pendientes permite descartarlos explícitamente; una sesión vencida vuelve al login. Ante 422, corregir los campos; ante conflicto, copiar lo necesario y Recargar receta confirmando el descarte. Un fallo de imagen se reintenta sobre el ID guardado. Si se pierde la respuesta de un alta, Volver al listado permite revisar antes de repetirla.

Las fotos privadas se consultan con autenticación como blobs temporales; sus URLs se revocan al reemplazarlas o salir. No contienen el token y no se guardan en la carpeta pública de productos. El lector público solo consulta versiones publicadas.

Las hojas muestran foto tipo polaroid inclinada con clip decorativo, ingredientes y pasos numerados. Las recetas largas continúan en más hojas; el punto lógico se conserva al cambiar tamaño. Lectura simple ofrece un artículo completo. Con movimiento reducido, o si falla el motor, permanece disponible la navegación sin pliegues. Los controles anuncian cambios, conservan foco visible y los clones visuales no reciben tabulación ni lectura duplicada. El motor `page-flip` 2.0.7 se descarga solo para el libro/vista previa y su adaptador limpia el ciclo de animación y listeners al salir.

React + Vite + Tailwind. Node 24.14.0 y npm 11.9.0 comprobados.

Desde frontend: `npm ci`, luego `npm run dev`. El backend debe iniciarse siguiendo [su README](../backend/README.md). La URL por defecto es http://localhost:8000; copiá .env.example a .env si necesitás cambiar VITE_API_URL. Reiniciá Vite después de cambiarla.

## Administración

Abrí /admin/login. La primera cuenta se crea localmente mediante app.bootstrap; ya no existe registro público. El panel comprueba la sesión con el servidor. Si vence, pide login nuevamente; ante fallo de conexión permite reintentar.

El formulario valida nombre y precio, muestra errores en español y conserva los valores. Si los datos se guardaron pero falla la imagen, el producto ya existe: corregí la imagen y guardá nuevamente sobre el mismo producto o elegí Volver al listado. Si se pierde la respuesta del alta, revisá el listado antes de repetir: no puede confirmarse si se creó.

Las imágenes admitidas son JPEG/PNG/WebP de hasta 5 MiB y 25 millones de píxeles. Editar otros datos conserva la imagen anterior.

## Comprobación

`npm run test` ejecuta las pruebas de comportamiento; `npm run build` y `npm run lint` validan compilación y estilo. `npm run test:e2e` verifica navegador a 360 px y escritorio. Instalá Chromium con `npx playwright install chromium` una vez.

En el sitio público, verificá carga, catálogo vacío, error y Reintentar en las dos categorías. En celular abrí Menú con teclado, comprobá aria-expanded, cerrá con Escape y verificá retorno del foco; seleccioná cada sección y WhatsApp. Administración debe conducir a login o al panel según la sesión.

## Contenido previo a publicación

Contactos y mensajes se editan en Contenido del sitio. Los valores provisionales y las imágenes externas de hero/header requieren revisión con la dueña antes de publicar. Productos se cargan desde /admin/productos. Las recetas se gestionan en /admin/recetas y se consultan en /recetas.

## Editor de contenido

La fuente comercial ahora es GET /api/site-content/public. src/config/siteConfig.js conserva solo helpers puros para construir enlaces a partir del contenido recibido; ya no se editan allí los contactos. El sitio muestra carga, error y Reintentar si no puede leer contenido, sin reemplazarlo silenciosamente por teléfonos de respaldo. Una nueva visita carga lo publicado; una pestaña ya abierta no se actualiza en tiempo real.

En el panel, elegí Contenido del sitio (/admin/contenido), luego una sección. Los formularios permiten cambiar anuncio, marca/navegación general, presentación, historia, cómo encargar, eventos, pie y contacto/mensajes. La opción Títulos del catálogo dirige a Categorías, donde se editan esos textos. Revisá los datos provisionales iniciales. Logo y fotos generales, iconos y colores no forman parte de este editor.

- Vista previa muestra la edición local con el diseño público a 360 o 1440 píxeles. No guarda ni publica. Los enlaces se deshabilitan para evitar salir o abrir WhatsApp desde esa vista.
- Guardar y publicar publica toda la sección al confirmar el servidor. El botón queda deshabilitado durante el envío y cuando no hay cambios. El éxito se indica con Guardado y publicado.
- Cancelar confirma el descarte si hay cambios y recupera la última lectura publicada. Cambiar de sección o navegar con cambios pendientes permite permanecer o descartarlos; el navegador puede advertir también al recargar/cerrar.
- Si hay error de validación, corregí los campos indicados. Un fallo de conexión conserva la edición y no confirma publicación: usá Consultar lo publicado antes de reintentar.
- Si otra pestaña publicó, se muestra el conflicto y Consultar lo publicado permite comparar sin cambiar los campos locales. Recargar y descartar mi edición reemplaza esos campos solo después de confirmar. Para rescatar textos distintos, copialos antes de recargar y volvé a editarlos: no hay sobrescritura automática.
- Si vence la sesión o se cierra, se vuelve al login y los cambios sin publicar no se conservan. No hay borradores persistentes.

WhatsApp tiene un único número internacional que se muestra como + y los mismos dígitos usados en los enlaces. La plantilla de producto contiene una sola vez {producto}; los mensajes general y de eventos son texto literal. Email e Instagram son opcionales.

Las secciones opcionales pueden ocultarse sin borrar sus textos. Ocultar historia quita también su enlace del menú. Los productos, imágenes y precios se gestionan en Productos; los nombres y textos de sus categorías, en Categorías.

Las pruebas usan contenido de prueba explícito; frontend/e2e/content.spec.js cubre vista previa sin escrituras, cancelación, publicación, contacto coherente, ocultar/reactivar, conflictos y navegación con cambios pendientes.

## Crear y editar categorías

1. Abrí /admin/categorias desde el panel y elegí Nueva categoría.
2. Ingresá el nombre y el orden (un número menor aparece antes). El rótulo corto opcional se usa en el menú; vacío utiliza el nombre. La descripción aparece debajo del título. Textos complementarios permite cambiar etiqueta superior, nota y mensaje sin productos.
3. Guardá y esperá la confirmación. La categoría ya aparece en el selector de Productos y en el catálogo público, incluso si todavía está vacía. No hace falta modificar código.
4. Creá o editá un producto, elegí su categoría y guardá. Cada categoría tiene una sección y un enlace de navegación propios.
5. Para renombrar o cambiar textos/orden, usá Editar en Categorías. Los productos conservan su asociación y las URLs no cambian. En esta etapa las categorías se crean y editan; no se eliminan.

Cada nueva visita lee GET /api/categories/public; la vista previa del editor general utiliza ese mismo registro guardado. No previsualiza cambios sin guardar en el formulario de categorías. Los títulos heredados en site_content.catalogs y los dos rótulos antiguos de marca se conservan por compatibilidad, pero no alimentan los componentes públicos ni se ofrecen como controles editables.

Si falla la carga, usá Reintentar categorías; el selector no ofrece opciones fijas de respaldo. El nombre del producto y otros campos se conservan. Ante errores de guardado, los campos de categoría también se conservan. Un nombre equivalente a otro existente se rechaza; si otra pestaña guardó, copiá lo que quieras conservar y usá Recargar categoría, confirmando el descarte. Un alta de respuesta desconocida exige volver al listado antes de repetirla. Cancelar o navegar con cambios pendientes pide descartarlos. Una sesión vencida vuelve al login.

El menú de catálogo de escritorio se abre con Catálogo y permite flechas/Escape; el menú móvil muestra una lista desplazable. Las categorías históricas conservan #carta-budines y #cosas-dulces; las nuevas usan #categoria-{id}, independientemente del nombre.
