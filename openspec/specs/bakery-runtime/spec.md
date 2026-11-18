# bakery-runtime Specification

## Purpose

Permitir una ejecución local reproducible de la aplicación y conservar sus datos e imágenes entre reinicios.

## Requirements

### Requirement: Inicio local documentado
El proyecto SHALL documentar versiones compatibles, instalación, variables de entorno, MongoDB, creación inicial de administradora, comandos de arranque y verificaciones de frontend y backend, sin publicar secretos.

#### Scenario: Instalación desde una copia nueva
- **WHEN** una persona sigue los pasos documentados con los prerrequisitos instalados y configura los ejemplos de entorno
- **THEN** puede iniciar frontend y backend, conectar MongoDB, iniciar sesión y consultar el catálogo, usando los comandos documentados

### Requirement: Configuración inválida detectada al arrancar
El backend SHALL rechazar el arranque cuando falta JWT_SECRET, está vacío o usa el valor provisional conocido; SHALL comprobar la conexión con MongoDB e informar un error de arranque sin revelar credenciales cuando no está disponible.

#### Scenario: Secreto ausente
- **WHEN** se intenta iniciar el backend sin JWT_SECRET válido
- **THEN** el proceso informa qué configuración falta y no acepta solicitudes

#### Scenario: Base de datos inaccesible
- **WHEN** MongoDB no responde durante el arranque
- **THEN** el backend termina con un diagnóstico que no contiene la URI con credenciales

### Requirement: Almacenamiento de imágenes independiente del directorio actual
El backend SHALL usar un único directorio de imágenes persistentes, independiente del directorio desde el que se ejecuta, y mantener sus URLs públicas después de reiniciar.

#### Scenario: Cambio del directorio de ejecución
- **WHEN** se inicia el backend con los comandos documentados desde la raíz o desde backend
- **THEN** sirve los mismos archivos mediante /uploads y no crea otro directorio de imágenes anidado

#### Scenario: Conservación de imágenes anteriores
- **WHEN** se migran los archivos de las ubicaciones históricas al directorio único
- **THEN** las imágenes asociadas a productos siguen accesibles y las colisiones se informan sin sobrescribir archivos
