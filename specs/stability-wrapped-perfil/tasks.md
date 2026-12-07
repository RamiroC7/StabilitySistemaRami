# Tasks: Wrapped guardado en el perfil del alumno

**Status:** Done (2026-12-07), sin commit
**Design:** [design.md](./design.md) (aprobado 2026-12-07)

## Base de datos

- [x] **T1.** Leer la definición actual de `get_wrapped_2026_status` y `get_wrapped_2026` en la base con `pg_get_functiondef`, en solo lectura, y confirmar que coincide con la migración del 5/12. _(US-2)_
- [x] **T2.** Escribir `supabase/migrations/20261207000000_wrapped_2026_guardado.sql`: _(US-2)_
  - En `get_wrapped_2026_status`, `available` pasa a ser `>= 2026-12-07` y se suma `featured` (entre el 7 y el 20/12).
  - En `get_wrapped_2026`, `v_available` pasa a ser `>= 2026-12-07`; el resto del cuerpo queda igual.
  - Se repiten los permisos (R30).
  - El encabezado lleva el ROLLBACK.
  - Se corre `npm run check:migrations`.
- [x] **T3.** Diff entre la definición en la base y la migración: solo pueden cambiar las fechas y `featured`. _(US-2)_
- [x] **T4.** ⚠️ **Pedirte permiso** y aplicar la migración en producción con `apply_migration`, con el mismo SQL del archivo. Después, advisors `performance` y `security` sin lints nuevos. _(US-2)_

## Front

- [x] **T5.** `statusApi.ts`: campo `featured` en el tipo, con fallback `featured = available` si el servidor no lo manda. Tests en `statusApi.test.ts`. _(US-2)_
- [x] **T6.** `config.ts`: `isReleased(now)`, con tests para el 6/12, el 7/12 y 2027. _(US-2)_
- [x] **T7.** `wrappedStore.ts`: _(US-2, US-3)_
  - El corte sin request pasa a ser `!isReleased()`.
  - Se recuerda la elegibilidad en `stability-wrapped-2026-eligible:<uid>` y se exporta `wasEligibleOnDevice(uid)`.
  - Tests: no consulta antes del 7/12 y deduplica.
- [x] **T8.** `WrappedGate.tsx`: llama a `loadStatus` solo dentro de la ventana, y `shouldAutoOpen` usa `featured`. `WrappedHomeCard.tsx` también usa `featured`. _(US-2)_
- [x] **T9.** `WrappedProfileCard.tsx` nueva, según el diseño (siempre oscura, sesiones, botón, aria-label), montada en `TrainingProfile` entre `ProfileHeader` y las secciones. _(US-1, US-3)_

## Verificación

- [x] **T10.** e2e en `e2e/wrapped.e2e.ts` (el mock devuelve `featured`): _(US-1, US-2)_
  - 10/01/2027 con alumno elegible: no se abre solo y no hay tarjeta en el Inicio. La tarjeta del Perfil abre el reproductor y al cerrarlo sigue en `/entrenamiento/perfil`.
  - Alumno no elegible: sin tarjeta en el Perfil.
  - Dentro de la ventana: además de lo de hoy, aparece la tarjeta en el Perfil.
  - 5/12: cero requests del Wrapped en el Perfil.
- [x] **T11.** Correr todos los chequeos de `rendimiento-stability`: tsc, lint, vitest, build, `check:perf`, `check:migrations`, `check:icons` y e2e completos. _(US-3)_
- [x] **T12.** Capturas de la tarjeta en el Perfil a 360 px, en modo claro y en oscuro, para vos, y verla por ngrok desde el celu. _(US-3)_
- [x] **T13.** Marcar el estado final en los specs y anotar en `RENDIMIENTO.md` si cambió algo de los presupuestos. Sin commit hasta que lo pidas.

## Notas de implementación

- T1: la definición en la base coincide byte a byte (md5 de `prosrc`) con la migración del 5/12.
- T10: 4 e2e nuevos en `e2e/wrapped.e2e.ts`; unit en `src/features/wrapped/wrappedPerfil.test.ts`.
- T12: el laboratorio suma `?mode=perfil` (y `&theme=dark`) para ver la tarjeta sin sesión.
- T4: aplicada el 2026-12-07 como `wrapped_2026_guardado` con el SQL idéntico (md5 de `prosrc` igual al del archivo); `anon` sin execute; advisors sin lints nuevos (solo los preexistentes).
- T13: presupuestos sin cambios relevantes (JS crítico 558,5 kB / 170,3 gzip), no hace falta tocar `RENDIMIENTO.md`.

## Cambio 2026-12-07

- [x] **T14.** Sacar `WrappedHomeCard` del Inicio y borrar el archivo. _(Cambio)_
- [x] **T15.** Store: `wasProfileVisited`, `markProfileVisited(uid)` y `profileDotCleared`. Hook `useWrappedProfileDot`. _(US-4)_
- [x] **T16.** Puntito en la pestaña Perfil (`TrainingLayout`) y apagado al entrar (`WrappedProfileCard`). _(US-4)_
- [x] **T17.** Tests:
  - unit: apagado del puntito y que no pase entre usuarios;
  - e2e: se abre solo, al cerrarlo aparece el puntito, al entrar al Perfil se apaga y sigue apagado al recargar;
  - e2e: si ya lo vio, el puntito está prendido y no se abre solo. _(US-4)_
- [x] **T18.** Laboratorio `?mode=app` (Inicio y Perfil reales con la barra; `&reset=1` vuelve a prender el puntito). _(US-4)_

## Cambio 2026-12-07 (tarde): alumnos desde el 8/12

- [x] **T19.** Migración `20261207120000_wrapped_2026_desde_8.sql`: los alumnos lo ven desde el 8/12 (`available >= 2026-12-08`, `featured` del 8 al 20/12). El coach lo ve siempre. Aplicada con el SQL idéntico (md5 de `prosrc` igual al del archivo).
- [x] **T20.** Front: `WRAPPED_AVAILABLE_FROM = "2026-12-08"` y tests ajustados.
