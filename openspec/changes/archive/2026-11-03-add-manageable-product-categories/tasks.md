# Tasks

## 1. Registro de categorías y compatibilidad

- [x] 1.1 Crear modelos de categoría con ID estable, campos editables, revisión, normalización e índice único de nombre; probar vacíos, longitudes límite/exceso, Unicode, mayúsculas, espacios y orden inválido sin escrituras.
- [x] 1.2 Agregar preflight de datos históricos y documentar respaldo y pausa de escrituras en backend/README.md; probar detección de nombres duplicados y referencias desconocidas antes de modificar datos.
- [x] 1.3 Inicializar budin y cosa-dulce desde los títulos, textos y rótulos publicados, conservando IDs y productos; probar instalación nueva, datos personalizados, repetición, concurrencia y reinicio después de editar sin sobrescrituras.

## 2. API de categorías y productos

- [x] 2.1 Implementar lectura pública/administrativa, creación y edición por revisión; probar 200/201, 401, 404, 422, 409, 503, orden estable y ausencia de metadatos internos en lectura pública.
- [x] 2.2 Probar altas simultáneas con nombres equivalentes y ediciones simultáneas de la misma revisión: solo una debe guardarse en cada caso; documentar contratos, errores y recuperación de resultado desconocido.
- [x] 2.3 Sustituir la enumeración fija de productos por validación de categoría registrada en altas, actualizaciones y filtros; probar categorías históricas/nuevas/desconocidas, vacío 200 y conservación de otros datos ante rechazo.
- [x] 2.4 Rechazar publicaciones de catalogs y cambios de rótulos heredados de marca con 409 orientando a Categorías; probar que los campos heredados y las otras secciones no se alteran y documentar compatibilidad en backend/README.md.

## 3. Administración de categorías y productos

- [x] 3.1 Agregar ruta /admin/categorias y navegación protegida; probar acceso directo, sesión inválida/vencida y navegación móvil sin afectar Productos ni Contenido del sitio.
- [x] 3.2 Crear listado y formulario de categorías con nombre, rótulo opcional, descripción, orden y textos complementarios; probar alta, edición, cancelar, cambios pendientes y bloqueo de envíos repetidos.
- [x] 3.3 Conservar campos y mostrar mensajes en español ante 422, duplicado, conexión y conflicto de revisión; probar recarga con descarte explícito, sin sobrescritura automática ni falso éxito tras respuesta perdida.
- [x] 3.4 Cargar categorías guardadas en ProductForm y resolver sus nombres en AdminProducts; probar categoría nueva, selección conservada tras renombrar, cambio de categoría y recuperación de error sin opciones fijas de respaldo.
- [x] 3.5 Reemplazar los controles heredados del editor general por un acceso claro a Categorías, preservando sus valores al guardar otros campos; documentar y probar el flujo de edición de textos de catálogo desde su nueva ubicación.

## 4. Catálogo público y vista previa

- [x] 4.1 Agregar lectura compartida de categorías con carga/error/reintento y renderizar una sección por registro; probar categorías nuevas con/sin productos, orden y ausencia de categorías fijas como respaldo ante error.
- [x] 4.2 Conservar estilos, tarjetas y anclas históricas, y usar destinos estables para las nuevas categorías; probar renombre sin cambiar enlaces ni asociaciones, metadatos de producto y pedidos por WhatsApp.
- [x] 4.3 Incorporar menú de catálogo dinámico en móvil/escritorio y las mismas categorías en vista previa; probar lista numerosa, teclado, Escape, foco, cierre al navegar y ausencia de desbordamiento a 360 píxeles.
- [x] 4.4 Actualizar frontend/README.md con creación/edición de categorías y origen de textos, y ejecutar pruebas públicas y del editor para verificar que títulos heredados no compiten con los del registro.

## 5. Verificación integrada

- [x] 5.1 Ejecutar con MongoDB aislado y navegador crear Tartas, asignarle producto, mostrarlo públicamente, renombrar, cambiar orden y editar textos; verificar persistencia tras reiniciar y conservación de productos, imágenes y contenido previo.
- [x] 5.2 Verificar conflictos entre pestañas, sesión vencida, errores de carga y navegación a 360/1440 píxeles; ejecutar suites backend/frontend, build, lint y validación estricta de OpenSpec, registrando resultados en VERIFICACION.md y estado en ESTADO-ACTUAL.md.
