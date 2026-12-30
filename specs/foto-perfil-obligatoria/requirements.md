# Requirements: Foto de perfil obligatoria

**Status:** Draft
**Last updated:** 2026-12-30
**Ticket:** STAB-48

## Summary

Ningún alumno puede quedar sin foto de perfil: no puede terminar de registrarse sin cargar una. La foto es de libre elección.

## Goals

- Todo alumno nuevo termina el registro con una foto guardada.
- Los alumnos ya registrados sin foto cargan una antes de seguir usando la app (propuesta, ver preguntas abiertas).

## Non-goals

- Revisar o moderar el contenido de la foto.
- Exigir foto a los coaches.
- Cambiar la base de datos (el control es en la app).
- Quitar la imagen predeterminada (STAB-44): sigue como respaldo si una foto no carga.

## User stories

### US-1: Foto en el registro

Como coach, quiero que el alumno no pueda avanzar sin foto, para reconocer a todos.

**Criterios de aceptación:**

- WHILE el alumno no eligió una foto THE SYSTEM SHALL impedir avanzar del paso "Datos de Contacto" y SHALL indicar que la foto es obligatoria.
- IF el archivo no es una imagen admitida o supera 5 MB THEN THE SYSTEM SHALL rechazarlo con un mensaje y SHALL NOT contarlo como foto.
- IF la subida de la foto falla THEN THE SYSTEM SHALL mostrar el error, permitir reintentar sin perder los datos cargados y SHALL NOT crear el perfil sin foto.

### US-2: Alumnos ya registrados sin foto

Como coach, quiero que los que hoy no tienen foto también la carguen.

**Criterios de aceptación:**

- WHEN un alumno con perfil completo y sin foto abre la app THE SYSTEM SHALL pedirle la foto antes de mostrar el resto.
- WHEN la foto se guarda THE SYSTEM SHALL dejarlo seguir sin repetir ningún otro dato.
- IF el alumno tiene un entrenamiento en curso THEN THE SYSTEM SHALL NOT interrumpirlo.
- THE SYSTEM SHALL permitirle cerrar sesión desde esa pantalla.

## Constraints

- La subida pasa por la compresión existente (regla R35 de rendimiento).
- Al 2026-12-30: 55 alumnos, 13 sin foto (3 de ellos sin el perfil completo).

## Open questions

1. ¿US-2 entra? El ticket habla solo del registro.
