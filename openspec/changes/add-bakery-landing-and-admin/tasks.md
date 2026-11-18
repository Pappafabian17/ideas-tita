# Tasks

## 1. Backend: catálogo de productos

- [x] 1.1 Extender `ProductIn`/`ProductOut` en `backend/app/routers/products.py` con `category` (`"budin"` | `"cosa-dulce"`), `badge: Optional[str]`, `tags: Optional[List[str]]` y `presentation: Optional[str]`; verificar que crear y actualizar un producto guarda y devuelve estos campos.
- [x] 1.2 Validar que `category` solo acepte `"budin"` o `"cosa-dulce"` (usando `Literal` o `Enum`); verificar que un valor distinto devuelve 422.
- [x] 1.3 Agregar `GET /api/products/public` sin dependencia de `get_admin`, devolviendo una forma reducida sin `image_path`; verificar con una request sin header `Authorization` que responde 200 con la lista completa.
- [x] 1.4 Montar `backend/uploads` como directorio estático en `backend/app/main.py`; verificar que una imagen subida vía `/{id}/image` queda accesible por URL pública.

## 2. Frontend: setup del proyecto

- [x] 2.1 Instalar y configurar Tailwind CSS en `frontend/`, con los tokens de color (`plum-deep`, `plum-primary`, lavanda, cremas, dorado) y tipografías (Playfair Display, Plus Jakarta Sans) en `tailwind.config.js`; verificar que una clase custom como `bg-plum-deep` renderiza el color esperado.
- [x] 2.2 Instalar React Router y definir rutas base: `/` (sitio público) y `/admin/*` (panel admin); verificar que ambas rutas renderizan el componente correcto.
- [x] 2.3 Crear `src/config/siteConfig.js` con los placeholders de WhatsApp, email, horarios y plantilla de mensaje de pedido; verificar que se importa sin errores desde un componente.
- [x] 2.4 Crear un cliente HTTP (`src/api/client.js`) que agregue el header `Authorization` cuando hay token guardado; verificar con una llamada de prueba a `GET /api/products/public`.

## 3. Frontend: sitio público

- [x] 3.1 Implementar barra de anuncio y header sticky con navegación, replicando el diseño de Stitch; verificar visualmente en desktop y mobile.
- [x] 3.2 Implementar sección hero con CTAs hacia el catálogo y WhatsApp; verificar que el botón de WhatsApp abre un link `wa.me` con mensaje prearmado (spec `bakery-public-site` - Pedido por WhatsApp).
- [x] 3.3 Implementar sección de filosofía con los tres pilares (100% Casero, Ingredientes Reales, Horneados Bajo Pedido); verificar contra el diseño de Stitch.
- [x] 3.4 Implementar catálogo de budines consumiendo `GET /api/products/public` filtrado por `category=budin`; verificar que renderiza una tarjeta por producto y que el catálogo vacío no rompe la UI (spec `bakery-public-site` - Catálogo de budines).
- [x] 3.5 Implementar catálogo de cosas dulces consumiendo el mismo endpoint filtrado por `category=cosa-dulce`; verificar renderizado análogo a 3.4 (spec `bakery-public-site` - Catálogo de cosas dulces).
- [x] 3.6 Implementar sección "Cómo Encargar" y banner de eventos; verificar contra el diseño de Stitch.
- [x] 3.7 Implementar footer con datos de contacto leídos desde `siteConfig.js`; verificar que ningún valor de contacto está hardcodeado en el componente (spec `bakery-public-site` - Información de contacto y horarios).
- [x] 3.8 Verificar la responsividad completa de la landing en viewport mobile y desktop (spec `bakery-public-site` - Diseño responsivo).

## 4. Frontend: panel admin

- [x] 4.1 Implementar pantalla de login que llama a `/api/auth/login` y guarda el token devuelto; verificar login exitoso y login fallido (spec `bakery-admin-dashboard` - Inicio de sesión de administrador).
- [x] 4.2 Implementar guard de rutas `/admin/*` que redirige a `/admin/login` sin token válido; verificar accediendo sin sesión iniciada (spec `bakery-admin-dashboard` - Acceso restringido al panel).
- [x] 4.3 Implementar listado administrativo de productos consumiendo `GET /api/products/`; verificar que muestra todos los productos con acciones de editar y eliminar (spec `bakery-admin-dashboard` - Listado administrativo de productos).
- [x] 4.4 Implementar formulario de alta/edición de producto (incluida subida de imagen) conectado a `POST`/`PUT`/`POST .../image`; verificar que crear y editar un producto se refleja en el listado (spec `bakery-admin-dashboard` - Alta y edición de producto).
- [x] 4.5 Implementar eliminación de producto con confirmación, conectada a `DELETE /api/products/{id}`; verificar que el producto desaparece del listado admin y del sitio público (spec `bakery-admin-dashboard` - Eliminación de producto).

## 5. Integración y cierre

- [x] 5.1 Probar el flujo end-to-end: crear un producto desde el admin con imagen y categoría, y verificar que aparece en la sección correcta del sitio público.
- [x] 5.2 Revisar que `GET /api/products/public` no expone datos administrativos sensibles como `image_path` (spec `bakery-product-catalog` - Listado público de productos).
- [x] 5.3 Documentar en `frontend/README.md` cómo reemplazar los placeholders de `siteConfig.js` y los precios/datos de productos por los valores reales antes de producción.
