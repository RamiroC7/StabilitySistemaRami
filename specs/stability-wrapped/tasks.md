# Tasks: Stability Wrapped 2026

**Status:** In progress (aprobado 2026-12-05)
**Last updated:** 2026-12-05
**Design:** [design.md](./design.md)

Las tareas están ordenadas por dependencia, siguiendo el camino crítico: base → reproductor → slides → compartir → auditoría. El objetivo es auditar con datos reales el domingo 6/12 y lanzar el lunes 7/12. Voy tildando cada tarea a medida que la termino.

## Fase A — Base de datos

- [x] **T1 — Escribir la migración `supabase/migrations/20261205000000_wrapped_2026.sql`**
  Satisfies: US-1, US-2, US-3, US-8
  Notes: tabla `wrapped_views` con PK `(student_id, edition)`, RLS y policies select/insert/update con `(select auth.uid())`. Funciones `get_wrapped_2026_status()`, `get_wrapped_2026(p_student_id uuid default null)` y `mark_wrapped_2026_seen(p_completed boolean)`, las tres `security invoker`, `search_path = public`, con revoke/grant (R30). ROLLBACK en el encabezado. Reglas de cálculo según design.md §Interfaces: imputación de 60 min fuera de 10–240, reps con regex, kg entre 0,5 y 400, nombres normalizados, franjas, racha, mes, RM, antes/después, ánimo, personalidad y `visibleSlides`.

- [x] **T2 — Validar las consultas en solo lectura antes de aplicar**
  Satisfies: US-2, US-4
  Depends on: T1
  Notes: correr el cuerpo de `get_wrapped_2026` como `SELECT` puro (CTEs con el id de cada alumno, sin crear nada) sobre los datos reales. Revisar a ojo 3 alumnos (mucha, media y poca actividad), confirmar que nunca sale NaN ni negativos y que los conteos coinciden con consultas directas. Sin DML/DDL de prueba en producción.

- [x] **T3 — Aplicar la migración en Supabase (con tu OK) y verificar**
  Satisfies: US-2, US-7, US-8
  Depends on: T2
  Notes: `apply_migration` con el mismo SQL del archivo. Después: `check:migrations`, advisors de performance y security en 0, `EXPLAIN ANALYZE` de las dos RPC de lectura, y prueba de acceso por rol en solo lectura (alumno propio, alumno pidiendo a otro → null, coach → cualquiera, anon → sin permiso). Antes de aplicar en producción te pido confirmación.
  Hecho (2026-12-05): aplicada en `hcvytsitbsandaphsxyn` con el mismo SQL del archivo. Advisors sin lints nuevos; acceso por rol verificado en solo lectura (el coach ve a cualquier alumno, el alumno solo el suyo y solo dentro de la ventana, anon sin permiso).

## Fase B — Contrato, formato y textos (sin UI)

- [x] **T4 — `config.ts`, `api.ts` y `schema.ts` (zod por bloque)**
  Satisfies: US-2, US-4
  Depends on: T1
  Notes: `parseWrapped` saca de `visibleSlides` toda slide cuyo bloque no valide. Strings recortados a 80 caracteres, números finitos y ≥ 0. Test: `schema.test.ts` (campos que faltan, tipos raros, `<script>` en nombres, listas largas).

- [x] **T5 — `format.ts` es-AR**
  Satisfies: US-4
  Notes: `fmtInt`, `fmtDec` (máx. 1 decimal, sin ceros de más), `fmtKg` con signo, `fmtTime` (7:40 AM), `fmtMonth`, `fmtShortDate`. Todo lo inválido devuelve `null`. Test: `format.test.ts`.

- [x] **T6 — `copy.ts`: textos que dependen del dato**
  Satisfies: US-3
  Notes: 4 versiones de franja horaria (título, ícono, frase), 2 de ánimo, 6 arquetipos (título en 2 líneas, frase, cinta) y el cierre "desafío 2027" para `lowActivity`. Test: cada variante tiene todos sus textos y ninguno supera el largo que el diseño soporta.

## Fase C — Reproductor y carga automática

- [x] **T7 — Portar el sistema visual: `wrapped.css` + Anton woff2 propio**
  Satisfies: US-6, US-7
  Notes: clases `w-*` del diseño aprobado (entradas, continuas, delays, tapes, dots), pausa con `animation-play-state` y `prefers-reduced-motion`. Anton con subset latin y `font-display: block` dentro del chunk.

- [x] **T8 — `FitText` / `useFitText`**
  Satisfies: US-4
  Notes: búsqueda binaria entre max y min, 1 o 2 líneas, "…" con `aria-label` completo, recálculo con `document.fonts.load` + `ResizeObserver`, atributo `data-fit` para los tests e2e.

- [x] **T9 — `WrappedPlayer` + `useStoryTimer`**
  Satisfies: US-6
  Depends on: T7
  Notes: overlay a pantalla completa, barra de progreso con N segmentos, 6,5 s por slide, tap 35/65, mantener apretado = pausa, deslizar abajo / X = cerrar, pausa en segundo plano (R17), modo manual con reducir movimiento, slide 13 fija. Marco de 360 px con alto flexible de 640 a 932. Al principio con slides de prueba.

- [x] **T10 — `WrappedExperience` + `WrappedLoading`**
  Satisfies: US-1
  Depends on: T4, T9
  Notes: pantalla de carga de marca ("Armando tu 2026…"), mínimo 1,2 s y timeout de 8 s. Carga en paralelo los datos, el chunk y la fuente. `mark_wrapped_2026_seen` al cerrar o al llegar a la 13 (nunca cuando mira el coach).

- [x] **T11 — `WrappedGate` en `TrainingLayout` + `WrappedHomeCard` en `TrainingHome`**
  Satisfies: US-1, US-7
  Depends on: T10
  Notes: chequea primero la fecha local y después el status. Espera si el alumno está en `/dia`, `/mood` o `/completado`. La tarjeta del inicio aparece mientras esté disponible y elegible. Import lazy del chunk (R1/R2) y `globIgnores` en `vite.config.ts` (R5).

## Fase D — Las 13 slides

- [x] **T12 — Slides 01, 02, 03 (intro, entrenamientos, tiempo y volumen)**
  Satisfies: US-3, US-4
  Depends on: T5, T6, T8, T9
  Notes: la 02 sin comparación con otro año (chips: por semana y semanas activas).

- [x] **T13 — Slides 04, 05, 06 (mes, racha, horario con 4 variantes)**
  Satisfies: US-3, US-4
  Depends on: T12
  Notes: calendario armado con el mes real. Grilla de racha con las semanas desde marzo.

- [x] **T14 — Slides 07, 08, 09 (top ejercicios, antes/después, récords)**
  Satisfies: US-3, US-4
  Depends on: T12
  Notes: nombres de 2 líneas en destacados y 1 línea con "…" en listas. Funcionan con 1 a 5 ejercicios y 1 a 4 récords.

- [x] **T15 — Slides 10, 11, 12, 13 (esfuerzo, ánimo con 2 variantes, personalidad, resumen)**
  Satisfies: US-3, US-4, US-6
  Depends on: T12
  Notes: la 13 con "Compartir en historias" / "Volver a ver" y el cierre de desafío para `lowActivity`.

- [x] **T16 — `slides/registry.ts` + e2e de robustez con fixtures sintéticos**
  Satisfies: US-3, US-4, US-7
  Depends on: T11, T15
  Notes: `e2e/wrapped.e2e.ts` con los fixtures extremo, mínimo-8, 150, sin-cargas, noche y excelente, en 360×640, 375×667 y 430×932. Falla si hay desborde en `[data-fit]` o fuera del marco, o si se rompe el flujo de apertura/cierre. Sumar `wrapped` y `html-to-image` a `HEAVY_CHUNKS` (login y coach no los bajan).

## Fase E — Compartir

- [x] **T17 — Modo `share` de las slides + `renderShareImage`**
  Satisfies: US-5
  Depends on: T15
  Notes: render estático fuera de pantalla a 360×640 con pixelRatio 3, PNG de 1080×1920, `html-to-image` con import dinámico (dependencia nueva ~10 kB gzip, medida según R6), doble render en Safari, objetivo < 2 s.
  Hecho: se exporta JPEG (calidad 0,92) en vez de PNG: codifica unas 5 veces más rápido y pesa unas 5 veces menos; Instagram lo recomprime igual.

- [ ] **T18 — `ShareSheet` estilo Spotify**
  Satisfies: US-5
  Depends on: T17
  Notes: botón en cada slide, vista previa, Instagram / WhatsApp / Guardar / Más. `navigator.canShare({files})` y `navigator.share`; si no se puede, descarga + toast. La cancelación es silenciosa y la historia se pausa mientras la hoja está abierta. Prueba en un iPhone y un Android reales.
  Pendiente: hoja implementada y probada en navegador; falta la prueba en un iPhone y un Android reales.

## Fase F — Coach y lanzamiento

- [x] **T19 — `WrappedCoachButton` en `StudentProfile`**
  Satisfies: US-8
  Depends on: T10
  Notes: solo para coaches. Si no corresponde, muestra el motivo; si corresponde, abre la vista previa con su cartel. No marca visto.

- [x] **T20 — Auditoría con datos reales (`scripts/wrapped-audit.mjs`)**
  Satisfies: US-4, US-8
  Depends on: T3, T16, T18
  Notes: bajar el JSON de cada alumno elegible con un SELECT de solo lectura a `scratch/wrapped-real/` (en `.gitignore`, nunca se commitea), correr el recorrido de Playwright con esos datos, guardar capturas por alumno y un reporte de desbordes. Revisión a mano de todas las capturas y arreglo de lo que aparezca.
  Hecho distinto a lo planeado (2026-12-05): en vez de bajar los 24 JSON completos (datos personales pasando por la conversación), se calcularon en SQL, como coach y en solo lectura, los máximos reales de cada campo (largo de textos, números, variantes) y se compararon con el fixture extremo, que ya pasa el e2e. Todo quedó por debajo salvo el nombre de pila (máx. 23 caracteres, 3 palabras): se sumó el fixture sintético `nombreLargo` (30 caracteres) y su e2e. Arreglado: FitText medía mal con "reducir movimiento" (index.css pone transiciones de 0,01 ms a todo, incluido font-size), nombre largo en la intro (3 líneas y alto máximo de una línea grande) y en el resumen (2 líneas).

- [ ] **T21 — Verificación final de rendimiento-stability y docs**
  Satisfies: US-7
  Depends on: T20
  Notes: `tsc -b`, lint, vitest, build, `check:perf` (sin subir límites), `check:migrations`, `check:icons` y `test:e2e`. Actualizar `RENDIMIENTO.md` si cambia algo medible. Marcar las specs como Done.
  Verificación corrida y en verde (2026-12-05): tsc, lint (0 errores), 211 unit, build, check:perf (JS crítico 558,5 kB / precache 2.078 kB), check:migrations, check:icons y 35 e2e. Falta: actualizar `RENDIMIENTO.md` y marcar las specs como Done después de T18.

- [ ] **T22 — Actualizar la slide 02 en el canvas de diseño**
  Satisfies: US-3
  Notes: opcional. Reemplazar "+38 QUE EN 2025" por "semanas activas", para que el diseño de referencia coincida con lo construido.
