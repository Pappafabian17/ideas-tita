# Tasks

## 1. Modelo e inicialización del contenido

- [x] 1.1 Crear modelos tipados para las nueve secciones y sus límites, listas de tres elementos y campos desconocidos prohibidos; probar vacíos requeridos, valores opcionales, longitudes límite y exceso, y título principal compuesto vacío.
- [x] 1.2 Capturar los textos comerciales existentes como defaults backend y documentar su correspondencia con los componentes y el ajuste del teléfono visible; verificar que todas las secciones tienen valores válidos y ningún dato nuevo se presenta como real confirmado.
- [x] 1.3 Inicializar site_content con upsert al arrancar después de conectar MongoDB, sin sobrescribir documentos existentes; probar primera carga, repetición, dos inicializaciones concurrentes, versión no soportada y reinicio posterior a una edición con base aislada.
- [x] 1.4 Documentar respaldo y restauración de site_content en backend/README.md y probar una copia en otra base de prueba conservando productos y cuentas.

## 2. API de contenido y contacto

- [x] 2.1 Implementar lectura pública y administrativa y escritura autenticada por sección con validación y revisión atómica; probar 200, 401, 404, 422, 503, persistencia y ausencia de metadatos administrativos en la respuesta pública.
- [x] 2.2 Implementar normalización del teléfono, validación de email/Instagram y de la variable {producto}; probar formatos válidos e inválidos, variable ausente/repetida/desconocida y que los rechazos no escriben contenido.
- [x] 2.3 Probar dos escrituras simultáneas con igual revisión: exactamente una debe publicar y la otra recibir 409, sin alterar otras secciones; documentar endpoints, payloads, códigos y publicación inmediata en backend/README.md.

## 3. Sitio público desde contenido persistido

- [x] 3.1 Agregar cliente y contenedor de contenido público sin token con carga, error y reintento; probar primera consulta fallida, recuperación y respuesta obsoleta sin restaurar contactos provisionales.
- [x] 3.2 Extraer la presentación pública para recibir contenido explícito y adaptar anuncio, cabecera, hero, historia, títulos de catálogos, pasos, eventos y footer; probar valores publicados y que ningún texto comercial editable siga dependiendo de constantes en los componentes.
- [x] 3.3 Reemplazar helpers de contacto estáticos por funciones que reciban contenido y compartan teléfono/plantillas; probar todos los enlaces generales, de eventos y de productos con tildes y caracteres especiales, comparando el número visible con el de los enlaces.
- [x] 3.4 Aplicar visibilidad de secciones, testimonio y garantía sin borrar datos; probar ocultar/reactivar y ausencia de enlaces a historia oculta, conservando anclas de catálogo, sus productos y sus estados de error.
- [x] 3.5 Documentar la fuente de textos y el comportamiento de carga en frontend/README.md; probar renderizado literal de etiquetas/script y ejecutar las pruebas públicas existentes con contenido de prueba explícito.

## 4. Navegación y formularios administrativos

- [x] 4.1 Migrar a router de datos conservando todas las rutas y agregar Contenido del sitio protegido junto a Productos; probar navegación directa, login, redirección de sesión vencida y atrás/adelante sin regresiones.
- [x] 4.2 Crear selector de sección y formularios etiquetados para todas las secciones del diseño, con interruptores, ayuda y aviso de datos provisionales; verificar carga de valores y validación por campo en pruebas de interfaz.
- [x] 4.3 Implementar Guardar y publicar por sección, actualización de revisión y bloqueo de envíos duplicados; probar éxito, 422, 503, pérdida de respuesta y 401, conservando campos cuando corresponda y sin confirmación falsa de publicación.
- [x] 4.4 Manejar 409 conservando la edición local y ofreciendo comparación/recarga con descarte explícito; probar dos pestañas o clientes y comprobar que nunca se reenvían automáticamente cambios con revisión renovada.
- [x] 4.5 Implementar cancelar, bloqueo de navegación con useBlocker, cambio de sección y beforeunload con cambios pendientes; probar permanecer/descartar, valores restaurados y que una expiración de sesión no queda bloqueada por el formulario.
- [x] 4.6 Documentar edición, publicación inmediata, conflicto, cancelación y pérdida de cambios por cierre de sesión; verificar que los ejemplos describen las acciones y mensajes realmente implementados.

## 5. Vista previa

- [x] 5.1 Crear vista previa local de la sección editada combinada con contenido publicado mediante los mismos componentes públicos; probar cambios visibles solo en preview, regreso sin perder campos y que abrir/cerrar preview no realiza escrituras.
- [x] 5.2 Mostrar identificación de cambios sin publicar y tamaños móvil/escritorio, deshabilitando salidas comerciales dentro de preview; verificar teclado, lectura de campos y ausencia de navegación externa accidental, y documentar sus límites.

## 6. Verificación integrada

- [x] 6.1 Ejecutar con MongoDB aislado y navegador los recorridos de editar/previsualizar/cancelar/publicar anuncio, presentación, historia y contacto, ocultar/reactivar bloques y guardar desde dos pestañas; comprobar cambios públicos después de recargar y persistencia después de reiniciar backend.
- [x] 6.2 Verificar a 360 y 1440 píxeles la navegación administrativa y pública, formularios con textos largos, preview, foco y ausencia de desbordamiento; ejecutar suites backend/frontend, build, lint y validación estricta de OpenSpec, registrando evidencia en VERIFICACION.md y estado actualizado en ESTADO-ACTUAL.md.
