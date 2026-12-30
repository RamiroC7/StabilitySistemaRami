# Design: Foto de perfil obligatoria

**Status:** Approved
**Last updated:** 2026-12-30
**Requirements:** [requirements.md](./requirements.md)

## Overview

Control solo en la app, sin cambios de base de datos: el registro exige la foto, y una compuerta en las rutas del alumno manda a una pantalla "Subí tu foto" a quien no la tiene.

## Architecture

1. **Registro** (`StudentProfileSetup`): el paso 3 no avanza sin archivo; el texto pasa de "Subir Foto (Opcional)" a "Subir Foto *", con error visible debajo.
2. **`completeStudentProfile`** (`authStore`): deja de tragarse el error de subida. Sin foto o con subida fallida, lanza el error y no inserta el perfil.
3. **Compuerta** (`RequireCompletedProfile`): tras el control de perfil completo, controla la foto.
4. **Pantalla nueva** `/register/foto` (`StudentPhotoRequired`, con `lazy()`): elegir foto y cerrar sesión. Reusa `useProfileImageUpload`, que ya comprime, guarda en la base y actualiza la sesión.

## Data model

Sin cambios. Se usa `student_profiles.profile_image_url`.

## Interfaces / contracts

### `mustUploadPhoto({ role, profileImage, workoutInProgress, pathname }): boolean`

Función pura. `true` solo si es alumno, sin foto, sin entrenamiento en curso (`currentDay` y `pendingDayId`) y fuera de `/entrenamiento/completado`.

## Key flows

La sesión guardada en el teléfono no se refresca al abrir la app, así que "sin foto" puede estar desactualizado (la subió en otro dispositivo).

```mermaid
graph TD
    A[Ruta de alumno] --> B{mustUploadPhoto}
    B -- no --> C[Pantalla pedida]
    B -- sí --> D{Consultar la foto en la base}
    D -- tiene --> E[Actualizar sesión] --> C
    D -- no tiene --> F[/register/foto/]
    D -- error o sin conexión --> C
    F -- foto guardada --> G[/entrenamiento/]
```

La consulta solo ocurre cuando la sesión local dice que no hay foto; a los demás no les agrega nada. Mientras consulta se muestra el indicador de carga.

## Trade-offs and alternatives considered

| Opción | Pros | Contras | ¿Elegida? |
|---|---|---|---|
| Control en la app | Sin migración, rápido de revertir | Saltable llamando a la API a mano | Sí |
| `NOT NULL` o trigger en la base | No se puede saltar | Choca con los 13 alumnos sin foto | No |
| Dejar pasar si falla la consulta | No bloquea a nadie sin señal | Alguien sin foto entra hasta la próxima vez | Sí |
| Mandar a los ya registrados al formulario completo | Sin pantalla nueva | Les haría cargar todo de nuevo | No |

## Requirement traceability

- US-1, no avanzar sin foto: punto 1. Archivo inválido: validación que ya existe. Subida fallida: punto 2 (el formulario conserva lo cargado).
- US-2, pedirla al abrir y no repetir datos: puntos 3 y 4. No interrumpir un entrenamiento: `mustUploadPhoto`. Cerrar sesión: punto 4.

## Pruebas

Unitarias de `mustUploadPhoto`; e2e con Supabase simulado: registro sin foto, alumno existente sin foto, alumno con entrenamiento en curso.

## Open questions / risks

- Los e2e actuales que simulan un alumno sin foto habrá que darles una.
- Verificar con `check:perf` que la compuerta no agrande el JS crítico.
- `/register/student` es una maqueta que no guarda nada y no se toca.
