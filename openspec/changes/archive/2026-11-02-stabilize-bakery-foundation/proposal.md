# Proposal

## Why

La aplicación tiene una base funcional, pero las sesiones vencidas, el guardado parcial de imágenes y la falta de validaciones pueden provocar pérdida de información o confusión al administrar el catálogo. Antes de incorporar contenido editable y recetas, necesitamos una ejecución local reproducible y recorridos confiables en escritorio y celular.

## What Changes

- Documentar y verificar el arranque de React, FastAPI y MongoDB con versiones compatibles, configuración de ejemplo sin secretos y diagnóstico de fallos.
- Validar la sesión al entrar al panel y cerrar la sesión local cuando una petición administrativa recibe 401.
- Validar nombres y precios en la API y presentar los errores en español en el formulario.
- Validar formato real y tamaño de imágenes, unificar su almacenamiento y conservar la imagen anterior cuando una actualización falla.
- Conservar imágenes externas al editar otros campos y permitir reintentar una imagen fallida sin duplicar el producto ya creado.
- Distinguir carga, catálogo vacío y error de conexión, con reintento; completar navegación móvil y acceso al panel.
- **BREAKING**: rechazar el arranque sin `JWT_SECRET` válido y reemplazar el alta pública de la primera administradora por un procedimiento local explícito, protegido contra altas concurrentes. Las cuentas existentes se conservan.
- Agregar pruebas dirigidas a estos comportamientos y registrar una verificación integrada con MongoDB.

Fuera de alcance: editor de contenido, recetario, categorías administrables, carrito, pagos, rediseño completo, publicación y sustitución de datos comerciales sin información de la dueña.

## Capabilities

### New Capabilities

El inventario principal está vacío. Las tres capacidades `bakery-*` ya aparecen en el cambio pendiente `add-bakery-landing-and-admin`: se reutilizan sus rutas con requisitos adicionales de nombres distintos, sin redefinir sus requisitos originales. La sincronización de la base pendiente será un prerrequisito de implementación; no se archivará ni dará por verificado automáticamente ese cambio.

- `bakery-runtime`: configuración, arranque local reproducible y almacenamiento persistente de imágenes.
- `bakery-admin-dashboard`: validación de sesión, recuperación del guardado parcial y alta inicial controlada.
- `bakery-product-catalog`: validación de datos y conservación y sustitución segura de imágenes.
- `bakery-public-site`: estados de consulta diferenciados y navegación móvil operable.

### Modified Capabilities

Ninguna especificación consolidada existe todavía en `openspec/specs/`.

## Impact

Backend: `app/main.py`, `db.py`, `security.py`, `routers/auth.py`, `routers/products.py`, dependencias y herramientas de inicialización y pruebas. Frontend: cliente HTTP, autenticación, panel y formulario de productos, hook del catálogo, secciones públicas y cabecera. Documentación: README raíz/backend/frontend, archivos de ejemplo de entorno y reglas de exclusión. Se conserva React + FastAPI + MongoDB y los endpoints de productos, salvo el contrato documentado para actualización de imagen; el alta inicial cambia de procedimiento. Los archivos existentes en ambas ubicaciones de uploads requieren inventario y migración sin sobrescritura.
