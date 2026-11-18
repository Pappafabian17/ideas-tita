# Spec Delta

## ADDED Requirements

### Requirement: Navegación pública al libro de recetas
El sitio SHALL ofrecer un enlace identificado como Libro de recetas hacia `/recetas` en móvil y escritorio. Desde el libro SHALL poder volverse al sitio y al catálogo con destinos válidos. La navegación SHALL conservar el acceso a categorías, WhatsApp y administración y funcionar al abrir o recargar directamente la ruta del libro.

#### Scenario: Abrir el libro desde la landing
- **WHEN** un visitante activa Libro de recetas en la navegación móvil o de escritorio
- **THEN** llega a `/recetas` con el cuaderno cerrado y el menú móvil se cierra si estaba abierto

#### Scenario: Volver al catálogo
- **WHEN** se elige un enlace al catálogo desde el libro
- **THEN** se navega a la ruta y sección correspondientes de la landing y no a un ancla inexistente dentro de `/recetas`
