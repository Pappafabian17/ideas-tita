# Tasks

## 1. Base documental y entorno

- [x] 1.1 Validar y sincronizar las tres specs del cambio original mediante openspec-sync-specs, sin archivarlo; verificar que aparecen en `openspec list --specs` y que los requisitos nuevos no duplican nombres de la base.
- [x] 1.2 Comprobar Node 24, npm, OpenSpec y Python 3.11 y recrear el entorno virtual local; fijar versiones backend compatibles y comprobar instalación, `npm ci`, build y lint sin modificar credenciales existentes.
- [x] 1.3 Crear instrucciones raíz/backend y corregir frontend/README con arranque desde raíz y backend, MongoDB y variables de ejemplo; permitir versionar solo esos ejemplos y verificar que los comandos funcionan y ningún secreto aparece en el diff.
- [x] 1.4 Centralizar configuración y comprobar secreto y conexión MongoDB al arrancar; agregar pruebas de secreto ausente/provisional y base inaccesible, verificando rechazo de arranque y diagnósticos sin credenciales.

## 2. Inicialización y sesión administrativa

- [x] 2.1 Añadir comando local de inicialización con contraseña oculta e índice único parcial de administradora, retirar alta remota y documentar su uso; probar cuenta nueva, cuenta existente, conflicto histórico y dos intentos concurrentes sin duplicar ni reemplazar cuentas.
- [x] 2.2 Agregar consulta autenticada de sesión y pruebas de token válido, vencido, inválido y usuario inexistente; verificar las respuestas esperadas con una base de prueba.
- [x] 2.3 Incorporar errores HTTP estructurados y estado de sesión compartido al cliente y AdminLayout; probar acceso directo con token inválido, 401 durante guardado, 403 y fallo de red, comprobando redirección solo por sesión inválida y reintento ante red caída.
- [x] 2.4 Documentar el flujo de login, expiración, cierre y nueva inicialización; verificar que la cuenta existente inicia sesión y que el endpoint público anterior no crea cuentas.

## 3. Datos de productos

- [x] 3.1 Validar nombre recortado y precio finito no negativo en altas y actualizaciones; probar espacios, vacío, negativos, no numéricos, no finitos y cero, verificando 422 sin escrituras y aceptación de valores válidos.
- [x] 3.2 Conservar image_url omitido y distinguir null explícito en actualización; probar edición de precio con imagen externa y documentar ambas variantes del contrato.
- [x] 3.3 Presentar validaciones de la API en español por campo y conservar el formulario; verificar mediante pruebas del formulario los errores 422 y la corrección posterior con un único producto.

## 4. Imágenes y persistencia

- [x] 4.1 Definir un directorio único de uploads y preparar inventario, respaldo y migración por copia de las dos ubicaciones históricas; verificar ausencia de sobrescrituras y URLs de todos los productos desde ambos directorios de ejecución.
- [x] 4.2 Añadir validación real de JPEG/PNG/WebP con límite de lectura de 5 MiB y 25 millones de píxeles; probar archivos válidos, vacíos, corruptos, formato disfrazado, límite exacto y exceso, comprobando 413/422 y conservación de la imagen previa.
- [x] 4.3 Implementar escritura temporal, nombres seguros, asociación y limpieza compensatoria; probar producto inexistente, error de disco, error de MongoDB y reemplazo de URL externa, sin huérfanos nuevos ni pérdida de imagen anterior en solicitudes fallidas.
- [x] 4.4 Documentar ubicación persistente, respaldo, migración y reconciliación tras caída abrupta; verificar la restauración de una copia en un directorio de prueba sin tocar los originales.

## 5. Recuperación del guardado

- [x] 5.1 Conservar el ID tras guardar datos y permitir reintentar imagen sobre ese producto; probar creación exitosa seguida de imagen fallida y reintento exitoso, comprobando que el número de productos no aumenta otra vez.
- [x] 5.2 Refrescar listado al salir del formulario parcialmente guardado y mostrar qué se conservó; probar salida y reapertura sin duplicación, y documentar revisión del listado cuando se pierde la respuesta de creación.

## 6. Catálogo público y navegación

- [x] 6.1 Agregar reintento al hook y representar carga, vacío, error y datos en ambos catálogos; probar fallo y recuperación, respuesta vacía y respuestas obsoletas sin mensajes falsos de ausencia de productos.
- [x] 6.2 Completar menú móvil y enlace accesible al panel; verificar a 360 píxeles y escritorio los destinos, WhatsApp, teclado, aria-expanded, Escape, retorno de foco y ausencia de desbordamiento de cabecera.
- [x] 6.3 Documentar la comprobación manual del catálogo y menú; ejecutar build, lint y las pruebas de comportamiento del frontend con resultados satisfactorios.

## 7. Verificación integrada

- [x] 7.1 Ejecutar con MongoDB de prueba el recorrido de inicio, login, alta, edición, reemplazo de imagen, fallo y reintento de imagen, consulta pública, borrado y expiración de sesión; registrar resultados y verificar persistencia tras reiniciar backend.
- [x] 7.2 Repetir el arranque siguiendo solo la documentación y comprobar los recorridos públicos y administrativos en celular y escritorio; registrar comandos y evidencias, ejecutar validación estricta de OpenSpec y dejar pendientes explícitos si alguna comprobación no puede ejecutarse.
