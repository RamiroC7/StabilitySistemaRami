# Design: Wrapped guardado en el perfil del alumno

**Status:** Approved (2026-12-07) · Implementado
**Last updated:** 2026-12-07
**Requirements:** [requirements.md](./requirements.md) (aprobado 2026-12-07)

## Overview

Se separan dos ideas que hoy están juntas en el campo `available`:

- **`available`**: el alumno *puede abrir* su Wrapped. Pasa a ser "desde el
  7/12/2026, sin fecha de fin".
- **`featured`** (nuevo): estamos en la *ventana de lanzamiento* (7 al 20/12).
  Solo esto dispara la apertura automática y la tarjeta del Inicio.

En el front se suma una tarjeta nueva, `WrappedProfileCard`, en la pestaña
Perfil. Al tocarla llama a `openWrapped(false)`, igual que la tarjeta del
Inicio. El `WrappedGate` ya está montado en `TrainingLayout`, que envuelve
`/entrenamiento/perfil`, así que el reproductor es exactamente el mismo. Al
cerrarlo se vuelve al perfil sin cambiar de ruta.

No se guarda ninguna "foto" de los datos: el período está cerrado (1/3 al
5/12) y el Wrapped se calcula igual cada vez.

## Architecture

```mermaid
graph TD
  TL[TrainingLayout] --> G[WrappedGate<br/>auto-apertura solo si featured]
  TL --> O[Outlet]
  O --> H[TrainingHome] --> HC[WrappedHomeCard<br/>solo si featured]
  O --> P[TrainingProfile] --> PC[WrappedProfileCard NUEVA<br/>si eligible && available]
  HC -- openWrapped --> S[(wrappedStore)]
  PC -- openWrapped / loadStatus --> S
  G -- open --> X[WrappedExperience<br/>chunk diferido, sin cambios]
  S -- get_wrapped_2026_status --> DB[(Supabase)]
  X -- get_wrapped_2026 --> DB
```

## Data model

No hay tablas nuevas. Cambian dos funciones con una **migración nueva**
`supabase/migrations/20261207000000_wrapped_2026_guardado.sql`. La del 5/12 no
se toca. El encabezado lleva el ROLLBACK, que es volver a crear las dos
funciones como están hoy.

`get_wrapped_2026_status()` devuelve:

```jsonc
{
  "eligible":  true,   // sin cambios
  "available": true,   // CAMBIA: hoy_córdoba >= 2026-12-07 (antes: entre 7 y 20/12)
  "featured":  false,  // NUEVO: hoy_córdoba entre 2026-12-07 y 2026-12-20
  "seen":      true,   // sin cambios
  "sessions":  42      // sin cambios
}
```

En `get_wrapped_2026(p_student_id)` solo cambia
`v_available := hoy_córdoba >= date '2026-12-07'`. El resto del cuerpo se copia
igual, porque `create or replace` exige el cuerpo completo. Se verifica con un
diff contra la definición actual en la base (`pg_get_functiondef`). Los
permisos (revoke/grant, R30) se repiten igual.

**Compatibilidad con PWAs viejas en caché:**

- Dentro de la ventana, `available` vale lo mismo que antes.
- Después de la ventana, el front viejo no consulta nada, porque su
  `isWithinWindow()` corta antes.
- Por eso la migración se puede aplicar antes del deploy del front sin efectos
  raros.
- Si el front nuevo llega antes que la migración, `parseStatus` usa
  `featured = available` cuando falta el campo, así que se comporta igual que
  hoy.

## Interfaces / contracts

### `statusApi.ts`

```ts
export type WrappedStatus = { eligible: boolean; available: boolean; featured: boolean; seen: boolean; sessions: number };
// parseStatus: featured = typeof o.featured === "boolean" ? o.featured : o.available === true
```

### `config.ts`

```ts
/** Desde el 7/12/2026 (Córdoba) el Wrapped se puede abrir; no vence. */
export function isReleased(now?: Date): boolean   // today >= WRAPPED_AVAILABLE_FROM
// isWithinWindow() queda igual: ventana de lanzamiento (auto-apertura).
```

### `wrappedStore.loadStatus(userId)`

- Antes del 7/12 no hace ninguna request (`checked = true`). Hoy el corte es
  "fuera de la ventana"; pasa a ser `!isReleased()`.
- Sigue deduplicando: como máximo una consulta por usuario y por sesión de la
  app, la pida el gate o el perfil.

### `WrappedGate`

- Llama a `loadStatus` solo si `isWithinWindow()`. Después del 20/12 no
  consulta nada al abrir la app, así que el Inicio no paga ninguna request.
- `shouldAutoOpen` usa `status.featured` en lugar de `status.available`.
- El render cuando `open` es true no cambia: sirve para las dos tarjetas.

### `WrappedHomeCard`

- Se muestra solo si `eligible && featured`.

### `WrappedProfileCard` (nuevo, `src/features/wrapped/WrappedProfileCard.tsx`)

- Está en el bundle principal, junto a la tarjeta del Inicio. Es liviana: sin
  dependencias, solo Tailwind. Las slides siguen en su chunk diferido (R1/R2).
- Al montarse llama a `loadStatus(userId)` si es alumno y `isReleased()`.
- Para que no salte el perfil (US-3):
  - Se recuerda en el dispositivo que el alumno es elegible, con la clave
    `stability-wrapped-2026-eligible:<uid>`, que se escribe cuando el estado
    llega con `eligible`.
  - Si el dispositivo ya lo sabe, la tarjeta se dibuja de entrada, aunque la
    consulta esté en curso.
  - Si no lo sabe, aparece cuando llega la respuesta. Solo pasa la primera vez
    en ese celular.
- Se renderiza solo si `status.eligible && status.available`, o si el
  dispositivo la recuerda y la consulta sigue en curso.
- Si la consulta falla, se oculta y se loguea con `console.warn`, igual que
  hoy.
- Toque: `openWrapped(false)`.
- Va en `TrainingProfile`, entre `ProfileHeader` y las secciones
  desplegables, dentro del mismo `px-4`.

**Diseño visual:** mismo lenguaje que la tarjeta del Inicio, un poco más
grande porque es un "recuerdo":

```
┌──────────────────────────────────────────┐ fondo #0a0e1a + puntos
│ (logo) STABILITY WRAPPED 2026            │ 2026 en rojo
│ TU AÑO,                    ▒▒▒▒▒▒▒▒▒▒▒▒  │ banda roja diagonal decorativa
│ EN DATOS.                  ▒▒▒▒▒▒▒▒▒▒▒▒  │ Anton si ya está cargada; si no, font-black
│ 42 sesiones · 13 historias               │ gris claro
│ [ ▶ VER MI WRAPPED ]                     │ botón blanco
└──────────────────────────────────────────┘
```

- Se ve igual en modo claro y oscuro, porque la tarjeta siempre es oscura.
- Mide 100 % del ancho, con `rounded-2xl`, igual que las secciones.
- Tiene `active:scale-[0.98]` y `aria-label="Ver mi Stability Wrapped 2026"`.
- Usa la fuente del sistema con `font-black` y `tracking-tight`: no se trae
  Anton al bundle principal solo para la tarjeta.

## Key flows

```mermaid
sequenceDiagram
  participant A as Alumno
  participant P as Perfil (WrappedProfileCard)
  participant S as wrappedStore
  participant G as WrappedGate
  participant DB as Supabase
  A->>P: abre la pestaña Perfil (ej. 10/01/2027)
  P->>S: loadStatus(uid)  [isReleased()]
  S->>DB: get_wrapped_2026_status
  DB-->>S: eligible, available, featured=false
  S-->>P: muestra la tarjeta
  A->>P: toca "Ver mi Wrapped"
  P->>S: openWrapped(false)
  S-->>G: open = true
  G->>G: carga el chunk → pantalla de carga → slides (igual que hoy)
  A->>G: cierra
  G->>S: closeWrapped()  → vuelve al Perfil, misma ruta
```

## Trade-offs and alternatives considered

| Opción | Pros | Contras | ¿Elegida? |
|---|---|---|---|
| Quitar la fecha de fin en el servidor y calcularlo en vivo | Sin tablas nuevas; los datos ya son fijos (período cerrado) | Si un coach borra sesiones viejas del período, los números cambian | **Sí** |
| Guardar una foto (tabla `wrapped_snapshots`) al verlo por primera vez | Números congelados para siempre | Tabla nueva, RLS, escritura y lógica de "cuándo guardar" para un riesgo chico | No: más superficie para casi ningún beneficio |
| Mantener `available` como la ventana y sumar `saved` | No cambia el significado de un campo | `get_wrapped_2026` igual debería abrirse después del 20/12; dos nombres para "se puede abrir" | No: `available` = "se puede abrir" es más claro |
| Poner el acceso en Progreso o en el Inicio para siempre | Más visible | El Inicio ya es denso; el usuario pidió el perfil | No |
| Ruta propia `/entrenamiento/wrapped` | Link directo | Cambia la navegación; el usuario pidió que funcione igual que ahora | No |

## Requirement traceability

| Requisito | Dónde se cumple |
|---|---|
| US-1 tarjeta en el perfil, abre igual, vuelve al perfil | `WrappedProfileCard` + `openWrapped` + `WrappedGate` sin cambios |
| US-1 no elegible / error, sin tarjeta | condición `eligible && available`; `catch` del store |
| US-2 para siempre desde el 7/12 | migración (`available` sin fin) + `isReleased()` |
| US-2 sin auto-apertura ni tarjeta del Inicio después del 20/12 | `featured` en el gate y en `WrappedHomeCard`; el gate no consulta fuera de la ventana |
| US-2 mismos números | período fijo en SQL (sin cambios) |
| US-3 estilo, 320 px, claro/oscuro | diseño de la tarjeta (siempre oscura) |
| US-3 chunk diferido, una consulta | store deduplicado; las slides siguen en `lazy()` |
| US-3 sin saltos | `stability-wrapped-2026-eligible:<uid>` en el dispositivo |

## Testing

- **Unit:**
  - `parseStatus`: `featured` presente o ausente (fallback).
  - `isReleased`: 6/12, 7/12 y 2027.
  - El store no consulta antes del 7/12 y deduplica.
- **e2e** (`e2e/wrapped.e2e.ts`, con reloj fijo y RPC mockeadas):
  1. 10/01/2027, elegible: no se abre solo, no hay tarjeta en el Inicio, hay
     tarjeta en el Perfil. Al tocarla se abre el reproductor; al cerrarlo
     sigue en `/entrenamiento/perfil`.
  2. No elegible: el Perfil no muestra la tarjeta.
  3. Dentro de la ventana: lo de hoy sigue igual (auto-apertura y tarjeta del
     Inicio) y además aparece la tarjeta en el Perfil.
  4. 5/12 (antes del lanzamiento): cero requests del Wrapped también en el
     Perfil.
- **Base:**
  - Diff de `pg_get_functiondef` antes y después: solo cambia la condición de
    fecha y el campo `featured`.
  - Advisors `performance` y `security` sin lints nuevos.
  - Sin DML de prueba en producción.
- **Captura:** la tarjeta en el Perfil a 360 px, en claro y en oscuro.

## Cambio 2026-12-07: sin tarjeta del Inicio y puntito en Perfil

- Se borra `WrappedHomeCard.tsx` y su uso en `TrainingHome`.
- `wrappedStore` suma:
  - la clave `stability-wrapped-2026-profile-visited:<uid>` y la función `wasProfileVisited(uid)`;
  - `markProfileVisited(uid)`, que escribe la clave y pone `profileDotCleared: true` para que se redibuje.
- Hook `useWrappedProfileDot()` (`src/features/wrapped/useWrappedProfileDot.ts`). Devuelve `true` si se cumple todo esto:
  - es alumno;
  - no lo apagó en esta sesión;
  - no visitó el Perfil en este dispositivo;
  - el estado cargado dice `eligible && available && seen`. Si no hay estado cargado, alcanza con que el dispositivo recuerde que es elegible y que ya lo vio.
- `TrainingLayout`:
  - la pestaña Perfil reutiliza el puntito de Comunidad (`showDot`);
  - el punto lleva `data-wr-profile-dot` para los e2e.
- `WrappedProfileCard`: al montarse con el puntito prendido llama a `markProfileVisited(userId)`.
- Por qué se guarda en el dispositivo y no en el servidor: es una ayuda de navegación, no un dato. No justifica una columna ni una escritura. En otro celular puede volver a aparecer una vez, y es aceptable.
