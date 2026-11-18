# Spec Delta

## Purpose

Define el comportamiento del sitio público de una sola página que presenta la marca Ideas Tita, su catálogo de productos y permite iniciar un pedido por WhatsApp.

## ADDED Requirements

### Requirement: Presentación de la marca y propuesta de valor
El sistema SHALL mostrar una sección principal (hero) con el nombre de la marca, un mensaje de propuesta de valor, y llamados a la acción hacia el catálogo y hacia WhatsApp.

#### Scenario: Carga del hero
- **WHEN** un visitante abre la landing
- **THEN** ve el hero con el mensaje principal y dos botones: uno que navega al catálogo de budines y otro que abre WhatsApp

### Requirement: Catálogo de budines
El sistema SHALL mostrar los productos de categoría `budin` obtenidos del listado público, cada uno con imagen, nombre, precio, descripción, badge y tags cuando existan.

#### Scenario: Renderizado del catálogo de budines
- **WHEN** la landing carga el listado público de productos
- **THEN** muestra una tarjeta por cada producto de categoría `budin` con sus datos

#### Scenario: Catálogo vacío
- **WHEN** no hay productos de categoría `budin` disponibles
- **THEN** la sección se muestra sin tarjetas, sin generar un error visible

### Requirement: Catálogo de cosas dulces
El sistema SHALL mostrar los productos de categoría `cosa-dulce`, cada uno con imagen, nombre, precio por presentación (por ejemplo "Caja x6") y descripción.

#### Scenario: Renderizado del catálogo de cosas dulces
- **WHEN** la landing carga el listado público de productos
- **THEN** muestra una tarjeta por cada producto de categoría `cosa-dulce` con sus datos

### Requirement: Pedido por WhatsApp
El sistema SHALL generar, para cada producto del catálogo, un enlace de WhatsApp con un mensaje prearmado que identifica el producto elegido.

#### Scenario: Click en pedir producto
- **WHEN** un visitante hace click en el botón de pedido de un producto
- **THEN** se abre un enlace de WhatsApp con un mensaje prearmado que incluye el nombre del producto

### Requirement: Información de contacto y horarios
El sistema SHALL mostrar en el footer el número de WhatsApp, el email de contacto y los horarios de atención como valores configurables.

#### Scenario: Visualización de datos de contacto
- **WHEN** un visitante llega al footer
- **THEN** ve el WhatsApp, el email y los horarios de atención configurados

### Requirement: Secciones informativas estáticas
El sistema SHALL mostrar las secciones de filosofía del taller y de pasos para encargar, con contenido fijo definido por el equipo de la pastelería.

#### Scenario: Visualización de la sección de filosofía
- **WHEN** un visitante hace scroll hasta la sección de filosofía
- **THEN** ve los tres pilares: 100% Casero, Ingredientes Reales, y Horneados Bajo Pedido

### Requirement: Diseño responsivo
El sistema SHALL adaptar el layout de la landing a tamaños de pantalla de escritorio y de dispositivos móviles, manteniendo la navegación accesible.

#### Scenario: Visualización en móvil
- **WHEN** un visitante abre la landing desde un dispositivo con ancho de pantalla reducido
- **THEN** el contenido se reorganiza en una sola columna sin perder funcionalidad
