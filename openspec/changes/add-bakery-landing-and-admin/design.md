# Design

## Context

El backend (FastAPI + Motor/MongoDB) ya tiene un router `products` con CRUD protegido por JWT de admin, y un router `auth` con signup/login de un único administrador (ver proposal.md - Why). El frontend es todavía el scaffold por defecto de Vite + React, sin Tailwind ni React Router instalados. El diseño de Stitch exporta HTML con clases de utilidad (`bg-plum-deep`, `rounded-2xl`, etc.), lo que indica que fue construido pensando en Tailwind CSS.

## Goals / Non-Goals

**Goals:**
- Reutilizar el backend existente, extendiéndolo en vez de reescribirlo.
- Llevar el diseño de Stitch al frontend con la mayor fidelidad posible, de forma eficiente.
- Dar al admin una forma de gestionar el catálogo sin herramientas externas.

**Non-Goals:**
- Carrito de compras, checkout o pagos online (el pedido se cierra por WhatsApp).
- Múltiples roles o múltiples cuentas de administrador.
- Migración del almacenamiento de imágenes a un proveedor cloud.
- Edición de los textos estáticos (hero, filosofía, cómo encargar) desde el panel admin — solo el catálogo de productos es dinámico.

## Decisions

### Un solo `products` collection con campo `category`
Se extiende la colección existente agregando `category` (`budin` | `cosa-dulce`), `badge`, `tags` y `presentation`, en vez de crear dos colecciones separadas. Alternativa considerada: colecciones separadas `budines` y `cosas_dulces` — descartada porque ambos tipos comparten el mismo CRUD y forma básica; separar solo agregaría duplicación de endpoints sin beneficio real.

### Nuevo endpoint público de solo lectura
Se agrega `GET /api/products/public` sin autenticación, que devuelve una forma reducida del producto (sin `image_path` ni metadata administrativa). El endpoint `GET /api/products/` existente se mantiene admin-only tal cual está, para no romper el contrato que ya usará el panel admin.

### Imágenes servidas como archivos estáticos
Las imágenes se siguen guardando en disco (`backend/uploads/`, ya implementado), y se monta ese directorio como estático en FastAPI (`StaticFiles`) para que el frontend pueda mostrarlas por URL. No se agrega almacenamiento en la nube en esta propuesta.

### Una sola app de React con rutas separadas
Se usa React Router dentro de la misma app Vite: `/` para el sitio público y `/admin/*` para el panel administrativo, con un guard simple que redirige a `/admin/login` si no hay token válido guardado. Alternativa considerada: dos proyectos Vite separados — descartada por agregar complejidad de build/despliegue innecesaria para este tamaño de proyecto.

### Tailwind CSS para el frontend
Se instala Tailwind CSS y se configuran los tokens de diseño de Stitch (colores `plum-deep`, `plum-primary`, `lavender`, `gold-crocante`, cremas; tipografías Playfair Display + Plus Jakarta Sans) en `tailwind.config.js`. Esto permite portar el HTML exportado por Stitch de forma casi directa a componentes React, en vez de reescribir estilos a mano.

### Sesión de admin con JWT en localStorage
El panel admin guarda el token devuelto por `/api/auth/login` en `localStorage` y lo manda como `Authorization: Bearer <token>` en cada request administrativa. No se modifica el mecanismo de auth existente (bearer token), solo se consume desde el frontend.

### Datos de contacto y precios centralizados
El WhatsApp, email, horarios y mensajes prearmados de pedido se centralizan en un único archivo de configuración del frontend (ej. `src/config/siteConfig.js`), marcado como placeholder, para que reemplazarlos por los datos reales de la pastelería sea un solo cambio en un solo lugar.

## Risks / Trade-offs

- [Imágenes en disco local] → se pierden si el backend corre en un entorno de filesystem efímero (ej. muchos PaaS) → Mitigación: aceptable para esta primera versión; evaluar almacenamiento cloud (S3/Cloudinary) en una propuesta futura si el despliegue lo requiere.
- [Token JWT en `localStorage`] → expuesto ante un XSS si se introdujera código malicioso → Mitigación: el panel admin no renderiza contenido de terceros sin sanitizar, y es de uso interno (un solo usuario).
- [Precios y datos de contacto placeholder] → riesgo de publicar información incorrecta si se despliega sin reemplazarlos → Mitigación: centralizados en un único archivo de configuración (ver Decisions) y marcados como tarea explícita previa a producción en tasks.md.
- [Un solo admin sin roles] → cualquiera con esas credenciales tiene control total del catálogo → Mitigación: aceptable para este negocio unipersonal; se reevalúa si se suman más usuarios.

## Migration Plan

1. Desplegar primero los cambios de backend (endpoint público, extensión del modelo, montaje de archivos estáticos) — son compatibles hacia atrás, no rompen el endpoint admin existente.
2. Desplegar el frontend (sitio público + panel admin) apuntando al backend actualizado.
3. El admin inicia sesión (el signup de la primera cuenta admin ya existe) y carga los productos reales, reemplazando los placeholders de contenido y contacto.

## Open Questions

- Los valores reales de WhatsApp, email, horarios y precios quedan pendientes de que la pastelería los confirme; no afectan el enfoque técnico ni las specs, solo el contenido final cargado en `siteConfig.js` y en los productos.
