# Design

## Context

Ver `proposal.md` para la motivación. React usa un cliente fetch sin estado HTTP estructurado, y AdminLayout solo comprueba localStorage. ProductForm crea el producto y sube la imagen por separado; pierde el identificador si la segunda solicitud falla. La API comparte ProductIn para alta y actualización, acepta nombres vacíos y precios negativos y borra image_url si se omite. La subida escribe archivos antes de comprobar el producto. main.py y products.py usan una ruta relativa que ha generado `backend/backend/uploads`.

Las specs principales están vacías; las tres capacidades existentes solo están en el cambio original. Este cambio agrega requisitos con nombres distintos en las mismas rutas para poder combinar ambos conjuntos sin reemplazar contratos. La consolidación documental no certifica que el código cumpla todos los escenarios.

## Goals / Non-Goals

**Goals:** centralizar configuración y errores, preservar datos ante fallos y mantener la arquitectura actual con cambios acotados y comprobables.

**Non-Goals:** cambiar el mecanismo JWT por cookies, introducir almacenamiento cloud, hacer transacciones distribuidas entre MongoDB y disco o migrar las categorías existentes.

## Decisions

1. **Entorno explícito.** Documentar Node 24 LTS y Python 3.11 como candidatos, verificando instalación y compatibilidad antes de fijar versiones. Rehacer el venv local sin reutilizar referencias a otro Python. Mantener el lockfile del frontend y fijar dependencias backend comprobadas. Centralizar variables, resolver `.env` del backend y uploads desde la ubicación del proyecto, validar el secreto y ejecutar ping de MongoDB con timeout al arrancar. Los ejemplos se versionarán mediante excepciones a `**/.env*`. Se evita depender de variables globales o del directorio actual. Node/OpenSpec existen en `C:/Program Files/nodejs`; el sandbox requería ejecución con acceso ampliado, por lo que no corresponde reinstalarlos por ese diagnóstico.

2. **Sesión comprobada.** Incorporar un endpoint autenticado de sesión (por ejemplo GET /api/auth/me). Un estado React compartido maneja comprobación, sesión válida, error de red y expiración. El cliente conserva código HTTP y detalle estructurado; solo un 401 de peticiones administrativas invalida la sesión. Las consultas públicas no envían token. Un error de red permite reintentar y un 403 no borra credenciales. Se evita confiar en decodificar el JWT solamente en el navegador, pues eso no valida firma ni existencia de la cuenta.

3. **Alta inicial local.** Retirar la creación remota en signup y proporcionar un comando local con entrada de contraseña oculta. Crear un índice único parcial para role=admin antes de la inserción y capturar duplicados. Si hay varias cuentas históricas, detener la inicialización y reportar el conflicto sin borrar ninguna. Se conserva el login existente. Se descarta una contraseña inicial fija o un registro público temporal porque dependen de cerrar correctamente una ventana de exposición.

4. **Validación compartida.** Usar validadores Pydantic para nombre recortado y precio finito no negativo. Mantener categorías actuales y respuestas 422; traducir sus errores a mensajes por campo en el frontend. En PUT, distinguir omisión de image_url de null explícito mediante los campos realmente recibidos. Se evita cambiar toda la API a PATCH en esta etapa.

5. **Imágenes verificadas y reemplazables.** Añadir un decodificador de imágenes mantenido (Pillow) y comprobar JPEG/PNG/WebP, 5 MiB y 25 millones de píxeles. Leer con límite de bytes, validar el producto primero, generar nombre aleatorio con extensión determinada por formato y escribir temporalmente en el mismo volumen. Publicar mediante renombrado y actualizar MongoDB; si falla la asociación, retirar el archivo nuevo y conservar el anterior. Una asociación exitosa limpia image_url y hace efectiva la subida. Retirar el archivo previo solo después de confirmar la nueva referencia y si no lo usa otro producto. Se descartan extensiones originales y sobrescritura del archivo en uso. Una caída abrupta entre disco y MongoDB puede dejar un huérfano: documentar reconciliación sin borrado automático de archivos desconocidos.

6. **Guardado en dos pasos recuperable.** Conservar el ID retornado por el primer guardado en el estado del formulario y pasar a edición aunque falle la imagen. El reintento envía datos al mismo ID y/o reenvía la imagen; al salir se refresca el listado y se informa el resultado parcial. No se promete idempotencia ante una creación cuya respuesta se pierde en la red: ese caso se informa como resultado desconocido y requiere revisar el listado antes de repetir. Un endpoint multipart único se descarta para conservar contratos y limitar el cambio.

7. **Estados públicos y móvil.** El hook expone reintento, reinicia loading/error en cada intento y evita respuestas obsoletas. Cada catálogo representa carga/error/vacío/datos. Header incorpora un botón con aria-expanded/aria-controls, destinos existentes, cierre al navegar y Escape con retorno del foco. El acceso admin usa un enlace con nombre accesible. No se cambia el diseño general.

## Risks / Trade-offs

- Datos históricos inválidos → inventariarlos sin corregirlos automáticamente; aplicar reglas a escrituras nuevas y mostrar qué campo requiere corrección.
- Colisión de archivos históricos → inventario y copia con respaldo, sin sobrescrituras; conservar referencias y comprobar URLs antes de retirar originales.
- Base de datos local no disponible → preparar pruebas aisladas, pero no marcar la verificación integrada como completada hasta ejecutarla con MongoDB real de prueba.
- Cambios locales extensos preexistentes → limitar el diff a cada tarea y no revertir trabajo ajeno.
- Cierre inesperado durante una subida → reconciliación documentada de archivos; no se garantiza atomicidad entre disco y base ante caída del proceso.

## Migration Plan

1. Validar y sincronizar las specs del cambio original con el workflow de sync, conservándolo sin archivar; revisar la unión con los requisitos nuevos.
2. Respaldar MongoDB y ambos directorios de imágenes antes de modificar datos o índices. Usar una base de pruebas para los escenarios destructivos.
3. Preparar entorno reproducible y diagnóstico de configuración; documentar la nueva inicialización antes de retirar signup.
4. Implementar configuración, sesión y validaciones; luego migrar uploads mediante copia e inventario, conservando originales hasta verificar todas las referencias.
5. Incorporar recuperación de guardado, estados públicos y menú móvil; ejecutar pruebas dirigidas y recorrido integrado.
6. Registrar comandos y resultados reales en documentación de verificación. Para revertir, recuperar versión anterior y respaldo compatible de datos/archivos; conservar el secreto válido y no reabrir signup público. No eliminar originales ni publicar automáticamente.
