# Spec Delta

## ADDED Requirements

### Requirement: Textos de catálogo administrados por categoría
El editor de contenido general SHALL indicar que títulos, descripciones y rótulos de catálogo se editan en Categorías. Los valores heredados SHALL conservarse para compatibilidad, pero no competir como fuente activa ni admitir publicaciones que los cambien desde el editor anterior.

#### Scenario: Abrir antiguos títulos de catálogo
- **WHEN** la administradora busca editar los títulos del catálogo en Contenido del sitio
- **THEN** encuentra un acceso claro a Categorías y no dos formularios que publiquen valores contradictorios

#### Scenario: Escritura heredada
- **WHEN** un cliente intenta publicar la sección antigua de catálogos o cambiar los rótulos de categoría antiguos de marca
- **THEN** recibe 409 con indicación de usar Categorías y no se modifican textos de categorías ni otros campos

#### Scenario: Contenido general
- **WHEN** se edita anuncio, presentación, historia, contacto u otra sección general permitida
- **THEN** se conserva el flujo de publicación, validación y vista previa existente sin modificar categorías
