# Proposal

## Why

La dueña puede gestionar productos, pero cambiar la presentación, los anuncios, los datos de contacto o las instrucciones de pedido todavía requiere editar código. Con la base estabilizada, el siguiente paso es darle autonomía para mantener el sitio actualizado desde formularios claros en el panel.

## What Changes

- Agregar las entradas Productos y Contenido del sitio a la navegación administrativa, con una pantalla protegida para editar por secciones.
- Permitir editar los textos comerciales de anuncio, marca y navegación, presentación, historia, encabezados de catálogos, instrucciones de pedido, eventos, pie de página, contacto y mensajes de WhatsApp.
- Ofrecer vista previa local, cancelar cambios y Guardar y publicar por sección; un guardado exitoso se refleja al cargar nuevamente el sitio público.
- Permitir ocultar anuncio, historia, instrucciones y eventos, además de testimonio y garantía; mantener presentación, catálogos, cabecera y pie accesibles.
- Persistir contenido validado en MongoDB, con acceso público de lectura y escrituras exclusivas de administradora, protección contra sobrescrituras entre pestañas y conservación de datos ante errores.
- Migrar una sola vez los valores actuales como punto de partida, identificando los datos provisionales. Un único número de WhatsApp alimenta tanto lo mostrado como los enlaces; las plantillas de pedidos conservan el nombre del producto.
- Sustituir el requisito previo de contenido fijo por contenido administrable. Los textos se guardan como texto plano; diseño, iconos, imágenes generales y estructura permanecen definidos por la aplicación.

Fuera de alcance: subir o editar logo/fotos generales, editor visual libre, HTML, cambios de tipografía o colores, reordenar secciones, borradores persistentes, historial de versiones, recetas, categorías nuevas, pagos y despliegue. Los mensajes de error y etiquetas funcionales de la aplicación no son contenido comercial editable.

## Capabilities

### New Capabilities

- `bakery-site-content`: almacenamiento, inicialización, lectura pública, validación y actualización controlada del contenido del sitio.

### Modified Capabilities

- `bakery-admin-dashboard`: navegación y edición protegida por secciones, vista previa, cancelación y publicación con resolución de conflictos.
- `bakery-public-site`: presentación y contacto desde contenido persistido, secciones informativas editables, visibilidad de bloques y enlaces coherentes de WhatsApp.

## Impact

Backend: nuevo router/modelos/defaults de contenido, colección `site_content` y conexión con el arranque existente. Frontend: nueva pantalla administrativa, navegación de AdminLayout, rutas, cliente de contenido y adaptación de PublicSite y sus componentes; reemplazo de la dependencia de siteConfig estático para contacto y plantillas. Se reutilizan React, FastAPI, MongoDB y la sesión actual, sin proveedor externo ni cambio del CRUD de productos. Las pruebas existentes deberán cargar contenido de prueba explícito y ampliar cobertura de persistencia, conflictos, vista previa y presentación móvil. La inicialización no sobrescribe contenido ya guardado y no afirma que los datos provisionales sean datos reales confirmados.
