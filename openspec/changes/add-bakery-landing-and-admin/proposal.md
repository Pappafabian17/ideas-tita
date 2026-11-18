# Proposal

## Why

La landing pública de Ideas Tita ya tiene un diseño aprobado en Stitch, y el backend (FastAPI + MongoDB) ya tiene un CRUD de productos parcialmente construido, pero ambas piezas están desconectadas: no existe ningún frontend que muestre el catálogo, el único endpoint de lectura de productos (`GET /api/products/`) exige autenticación de admin (bloqueando el acceso público), y no hay ninguna interfaz para que el admin cargue o edite productos sin usar herramientas como Postman. Esta propuesta conecta las tres piezas para tener un sitio funcional de punta a punta.

## What Changes

- Se agrega un endpoint público (sin autenticación) para listar productos, separado del endpoint administrativo existente.
- Se extiende el modelo de producto en MongoDB con: categoría (`budin` | `cosa-dulce`), badge opcional, lista de tags, y un campo de presentación (ej. "caja x6") para los productos que se venden por caja.
- Se construye el frontend público (React) de la landing de una sola página, fiel al diseño de Stitch: barra de anuncio, header, hero, filosofía, catálogo de budines, catálogo de cosas dulces, cómo encargar, banner de eventos y footer, con links de pedido por WhatsApp.
- Se construye un panel de administración simple (React) con login (reutilizando `/api/auth/login` existente) y CRUD de productos con subida de imagen, consumiendo los endpoints administrativos ya existentes/ampliados.
- Los datos de contacto (WhatsApp, email, horarios) y los precios se incorporan como valores placeholder claramente reemplazables, no como datos reales definitivos.

## Capabilities

### New Capabilities
- `bakery-product-catalog`: modelo de datos y API (lectura pública + CRUD administrativo) del catálogo de productos de la pastelería (budines y cosas dulces), incluida la subida de imágenes.
- `bakery-public-site`: sitio público de una sola página que presenta la marca, el catálogo y el flujo de pedido por WhatsApp, consumiendo `bakery-product-catalog`.
- `bakery-admin-dashboard`: panel administrativo en React para iniciar sesión y gestionar (crear, editar, eliminar) los productos del catálogo.

### Modified Capabilities
(ninguna — el proyecto todavía no tiene specs existentes)

## Impact

- **Backend** (`backend/app/routers/products.py`, `backend/app/db.py`): nuevo endpoint público de solo lectura, extensión del modelo `ProductIn`/`ProductOut`/documento Mongo con los campos nuevos.
- **Frontend** (`frontend/src/`): reemplazo completo del scaffold de Vite por la app real, con rutas separadas para el sitio público y el panel admin.
- **Sin impacto** en `backend/app/routers/auth.py` ni `backend/app/security.py` (se reutilizan tal cual).
- Dependencias nuevas probables en el frontend: React Router (para separar landing/admin) y un cliente HTTP (fetch nativo o axios).
