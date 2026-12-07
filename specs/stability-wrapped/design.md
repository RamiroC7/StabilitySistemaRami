# Design: Stability Wrapped 2026

**Status:** Approved (2026-12-05)
**Last updated:** 2026-12-05
**Requirements:** [requirements.md](./requirements.md)

## Overview

La base de datos calcula todo. Una función SQL (`get_wrapped_2026`) devuelve **un solo JSON** con las cifras ya resueltas para cada slide: duración imputada, reps convertidas, ejercicios agrupados, franja horaria elegida, personalidad, y qué slides se muestran o se ocultan. El navegador no calcula estadísticas: valida el JSON con zod, le da formato a los números y los dibuja en 13 componentes React que copian el diseño aprobado (Póster Impacto).

Una segunda función, muy liviana (`get_wrapped_2026_status`), responde si el alumno tiene Wrapped, si está disponible y si ya lo vio. Es lo único que se consulta en cada ingreso. El código del Wrapped (componentes, CSS, fuente Anton, generador de imágenes) vive en un chunk diferido que solo se baja cuando hay que mostrarlo.

Para compartir se renderiza la slide en versión estática a 1080 × 1920 fuera de pantalla y se convierte en PNG con `html-to-image` (importado de forma dinámica). Esa imagen va a una hoja de compartir con el estilo de Spotify: vista previa, Instagram, WhatsApp, Guardar y Más.

## Architecture

```mermaid
graph TD
  subgraph App ya existente
    TL[TrainingLayout alumno] --> WG[WrappedGate<br/>siempre montado, liviano]
    TH[TrainingHome] --> WC[WrappedHomeCard<br/>acceso para volver a verlo]
    SP[StudentProfile coach] --> WB[WrappedCoachButton]
  end

  WG -- 1 consulta liviana --> ST[(rpc get_wrapped_2026_status)]
  WC --> ST
  WB --> ST

  WG -- lazy import --> WX[WrappedExperience<br/>chunk diferido]
  WC -- lazy import --> WX
  WB -- lazy import --> WX

  subgraph Chunk wrapped (lazy)
    WX --> LD[WrappedLoading]
    WX --> PL[WrappedPlayer<br/>historias: avance, tap, pausa]
    PL --> SL[Slides 01..13]
    SL --> FT[useFitText / FitText]
    SL --> FMT[format.ts es-AR]
    PL --> SH[ShareSheet]
    SH --> IMG[renderShareImage<br/>import html-to-image]
  end

  WX -- 1 llamada --> RPC[(rpc get_wrapped_2026)]
  WX -- valida --> ZD[schema.ts zod]
  PL -- al cerrar o llegar a 13 --> SEEN[(rpc mark_wrapped_2026_seen)]
```

Los archivos nuevos van en `src/features/wrapped/`:

```
src/features/wrapped/
  config.ts                 fechas de la edición 2026 (ventana, corte, mínimo)
  api.ts                    fetchStatus / fetchWrapped / markSeen (supabase.rpc)
  schema.ts                 zod: WrappedData + parseo tolerante por slide
  format.ts                 formatos es-AR (fmtInt, fmtDec, fmtKg, fmtHour, ...)
  copy.ts                   textos que dependen del dato (franjas, ánimo, arquetipos, desafío 2027)
  WrappedGate.tsx           decide si abrir solo (estático, liviano)
  WrappedHomeCard.tsx       acceso en el inicio (estático, liviano)
  WrappedCoachButton.tsx    botón en el perfil del alumno (estático, liviano)
  experience/               ⇣ todo esto va en el chunk lazy
    WrappedExperience.tsx   carga + timeout + player
    WrappedLoading.tsx
    WrappedPlayer.tsx
    useStoryTimer.ts
    FitText.tsx / useFitText.ts
    ShareSheet.tsx
    renderShareImage.ts
    wrapped.css             estilos y animaciones portados del diseño (clases w-*)
    fonts/anton-latin.woff2
    slides/Slide01Intro.tsx … Slide13Resumen.tsx
    slides/registry.ts      orden, condición de visibilidad y componente por slide
```

## Data model

### Tabla nueva: `wrapped_views`

Guarda si el alumno ya vio el Wrapped, así no se vuelve a abrir solo en ningún dispositivo (US-1).

```sql
create table public.wrapped_views (
  student_id    uuid        not null references public.profiles(id) on delete cascade,
  edition       smallint    not null,            -- 2026
  first_seen_at timestamptz not null default now(),
  completed     boolean     not null default false, -- llegó a la slide 13
  primary key (student_id, edition)               -- el PK cubre el índice de la FK (R26)
);
alter table public.wrapped_views enable row level security;

-- Una policy por acción (R27), siempre con (select auth.uid()).
create policy wrapped_views_select on public.wrapped_views for select to authenticated
  using (student_id = (select auth.uid())
         or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach'));
create policy wrapped_views_insert on public.wrapped_views for insert to authenticated
  with check (student_id = (select auth.uid()));
create policy wrapped_views_update on public.wrapped_views for update to authenticated
  using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));
-- En la app se escribe solo a través de la RPC mark_wrapped_2026_seen.
```

### No hay tabla de snapshot

Los números quedan "congelados" porque el período es fijo (1/3/2026 al 5/12/2026, Córdoba), así que la misma función devuelve siempre lo mismo. Solo cambiarían si alguien edita o borra entrenamientos viejos (ver Trade-offs).

### Contrato JSON (`WrappedData`, validado con zod en `schema.ts`)

Todos los números llegan **crudos** (sin formato) y ya redondeados en SQL donde corresponde. Los textos de la base (nombre, ejercicios) llegan tal cual y React los escapa.

```ts
type TimeBand = "madrugada" | "manana" | "tarde" | "noche";
type Archetype = "maquina_constante" | "madrugador_imparable" | "fuerza_bruta"
               | "nocturno" | "en_ascenso" | "todo_terreno";        // default: todo_terreno

interface WrappedData {
  edition: 2026;
  student: { firstName: string };                       // "Juli"
  period: { from: "2026-03-01"; to: "2026-12-05" };
  lowActivity: boolean;                                 // sesiones < 10 → cierre "desafío 2027"
  sessions: {
    total: number;                                      // 142
    perWeek: number;                                    // 2.7 (1 decimal)
    activeWeeks: number;                                // semanas con ≥1 sesión
    weeksSinceStart: number;                            // semanas entre su 1ª sesión y el corte
  };
  volume: {
    hours: number;                                      // entero, con imputación de 60 min
    minutesPerSession: number;                          // entero
    sets: number;                                       // series hechas (series_log done=true)
    kgLifted: number;                                   // Σ kg×reps válidos, entero
  };
  bestMonth: null | { month: 1..12; days: number; trainedDays: number[] /* 1..31 */ };
  streak: null | { weeks: number; fromWeek: string; toWeek: string;   // ISO lunes
                   weekGrid: boolean[] };               // semanas desde marzo hasta el corte
  schedule: { band: TimeBand; typicalTime: string /* "07:40" */; favDay: 1..7;
              byWeekday: number[7] /* sesiones por día lun..dom */ };
  topExercises: { name: string; logs: number; maxKg: number | null }[]; // 0..5
  beforeAfter: null | { name: string; firstKg: number; lastKg: number;
                        firstDate: string; lastDate: string };
  records: { name: string; rmKg: number; deltaKg: number | null }[];   // 0..4
  effort: { avgRpe: number; hardest: { date: string; dayName: string;
            durationMin: number; rpe: number; daysUntilNext: number | null } };
  mood: { variant: "bajon" | "excelente"; sadArrivals: number;
          leftHighAfterSad: number; excellentFinishes: number };
  personality: { archetype: Archetype; traits: { key: string; score: number /*0..100*/ }[] };
  visibleSlides: number[];                              // ej. [1,2,3,4,6,7,9,10,11,12,13]
}
```

`visibleSlides` se calcula en SQL con la tabla de US-3, pero el cliente **también** la revisa: si la validación de zod falla en el bloque de una slide, esa slide se saca de la lista y las demás siguen (US-4). Los bloques que fallan se reemplazan por `null` con `schema.safeParse` hecho bloque por bloque, no con un parseo de todo o nada.

## Interfaces / contracts

### `get_wrapped_2026_status()` → `jsonb`

- **Input:** nada (usa `auth.uid()`).
- **Output:** `{ eligible: boolean, available: boolean, seen: boolean, sessions: number }`.
  - `eligible`: no archivado y ≥ 8 sesiones entre el 1/3 y el 5/12 (Córdoba).
  - `available`: la fecha de hoy en Córdoba está entre el 7/12 y el 20/12/2026.
  - Es un `count(*)` sobre el índice existente `workout_completions(student_id, completed_at)` más un lookup por PK en `wrapped_views`.
- **Errores:** si quien llama no es alumno, devuelve `eligible = false`.

### `get_wrapped_2026(p_student_id uuid default null)` → `jsonb | null`

- **Input:** `p_student_id`. Si es `null`, se usa `auth.uid()`.
- **Reglas de acceso** (dentro de la función, además de la RLS):
  - alumno: solo `p_student_id` nulo o igual al suyo, y solo si `available`. Si no, devuelve `null`.
  - coach: cualquier alumno, en cualquier fecha (vista previa, US-8).
  - No elegible (archivado o < 8 sesiones): `null` para el alumno. Para el coach devuelve `{ "eligible": false, "sessions": N, "archived": bool }`, así puede mostrar el motivo.
- **Output:** `WrappedData` (arriba).
- **Implementación:** `language sql stable security invoker set search_path = public`, con CTEs:
  1. `s`: sesiones del período con `completed_at at time zone 'America/Argentina/Cordoba'` y `dur = case when duration_minutes between 10 and 240 then duration_minutes else 60 end`.
  2. `sets`: `jsonb_each(series_log)` con `done = true` para contar series; `jsonb_array_elements(sets_detail)` para cargas, con `reps_int = case when actual_reps ~ '^\s*\d+(\.\d+)?\s*$' then trunc(actual_reps::numeric)::int end` filtrado a 1–100 y `kg` entre 0,5 y 400.
  3. `ex`: agrupación por `lower(regexp_replace(btrim(exercise_name), '\s+', ' ', 'g'))`, mostrando el nombre original más usado (`mode() within group`).
  4. Mes más fuerte, racha (semanas ISO consecutivas con ≥ 1 sesión), franja según la hora del modo/mediana, día favorito, RM (1ª serie, `kg × (1 + reps/30)`, igual que `calculateRm`), antes/después (ejercicio con mayor subida absoluta entre su primer y último registro con ≥ 2 registros), sesión más dura (mayor RPE y, si empatan, más larga), ánimo y personalidad (reglas fijas abajo).
- **Errores:** ninguna excepción hacia el cliente por datos raros; cada bloque sin datos devuelve `null` o una lista vacía.

### `mark_wrapped_2026_seen(p_completed boolean)` → `void`

- `security invoker`, con `insert (student_id, edition, completed) values ((select auth.uid()), 2026, p_completed) on conflict (student_id, edition) do update set completed = wrapped_views.completed or excluded.completed`. No recibe parámetros de identidad.
- Para que el invoker pueda escribir, `wrapped_views` lleva dos policies más, `for insert` y `for update` `to authenticated`, con `student_id = (select auth.uid())` (R27). Ninguna función nueva es `SECURITY DEFINER`.
- No se llama cuando el que mira es el coach (US-8).

Las tres funciones: `REVOKE EXECUTE … FROM public, anon, authenticated; GRANT EXECUTE … TO authenticated` (R30). Migración `supabase/migrations/20261205000000_wrapped_2026.sql` con ROLLBACK en el encabezado.

### Reglas de personalidad (fijas, en SQL, en este orden)

| Arquetipo | Condición (datos del alumno) |
|---|---|
| La máquina constante | racha ≥ 8 semanas **o** semanas activas ≥ 80% de las semanas desde su 1ª sesión |
| Madrugador imparable | ≥ 60% de las sesiones antes de las 9 h |
| Nocturno incansable | ≥ 60% de las sesiones desde las 19 h |
| Fuerza bruta | mayor subida de antes/después ≥ 20 kg **o** ≥ 3 récords |
| En ascenso | sesiones del último trimestre > sesiones del primero |
| Todo terreno | por defecto |

Los "rasgos" de la slide 12 (3 barras 0–100) salen de: constancia = semanas activas / semanas desde el inicio; horario = % de sesiones en su franja dominante; progreso = mín(100, subida % promedio de sus top ejercicios × 2); esfuerzo = RPE promedio × 10. Se muestran los 3 más altos.

### Frontend

```ts
// api.ts
fetchWrappedStatus(): Promise<WrappedStatus>            // rpc get_wrapped_2026_status
fetchWrapped(studentId?: string): Promise<unknown>      // rpc get_wrapped_2026
markWrappedSeen(completed: boolean): Promise<void>

// schema.ts
parseWrapped(raw: unknown): ParsedWrapped | null        // null = sin Wrapped; slides rotas fuera de visibleSlides

// format.ts (Intl.NumberFormat('es-AR'), con tests)
fmtInt(186400) === "186.400";  fmtDec(62.5) === "62,5";  fmtDec(60) === "60";
fmtKg(22.5, { sign: true }) === "+22,5";  safe(NaN) === null  // nunca "NaN"
fmtTime("07:40") === "7:40 AM";  fmtMonth(8) === "AGOSTO";  fmtShortDate("2026-05-14") === "MIÉ 14 MAY"

// FitText: achica la fuente entre max y min hasta que entra (ancho y alto), 1 o 2 líneas;
// si no entra ni con el mínimo, recorta con "…" y deja el texto completo en aria-label.
<FitText max={228} min={120} lines={1} className="w-anton">{fmtInt(total)}</FitText>
```

`FitText` mide con `scrollWidth/scrollHeight` contra el contenedor: primero después de `document.fonts.load('400 1em Anton')` y después con `ResizeObserver`. Usa búsqueda binaria (6 pasos como mucho) y no mide por frame.

## Key flows

### Apertura automática (US-1)

```mermaid
sequenceDiagram
  participant A as Alumno
  participant G as WrappedGate
  participant DB as Supabase
  participant X as WrappedExperience (lazy)
  A->>G: entra a /entrenamiento (cualquier ruta salvo /dia/...)
  G->>G: hoy (Córdoba) dentro de 7/12–20/12? si no → nada, 0 requests
  G->>DB: get_wrapped_2026_status()
  DB-->>G: {eligible, available, seen}
  alt eligible && available && !seen
    G->>X: import() del chunk + overlay de carga
    par
      X->>DB: get_wrapped_2026()
      X->>X: document.fonts.load(Anton)
    end
    X->>X: espera mín. 1,2 s; timeout 8 s → cierra, queda la tarjeta del inicio
    X->>A: slide 1 (TOCÁ PARA EMPEZAR)
    A->>X: cierra (X / deslizar) o llega a la slide 13
    X->>DB: mark_wrapped_2026_seen(completed)
  else ya visto
    G-->>A: nada (la tarjeta del inicio queda para volver a verlo)
  end
```

- `WrappedGate` se monta en `TrainingLayout`. Escucha la ruta: si el alumno está en `/entrenamiento/dia/*`, `/mood/*` o `/completado`, espera a que salga y recién ahí abre.
- El estado se guarda en memoria (Zustand chico o `useState` en el gate) para que no se repita la consulta al cambiar de pestaña. TTL de la sesión.
- Antes de pedir nada, el cliente compara la fecha con `config.ts`. Igual el servidor es el que manda (`available`), así que cambiar la hora del teléfono no habilita nada.

### Reproductor (US-6)

- Es un overlay `fixed inset-0 z-[100]`, con `100dvh` y la slide centrada. El diseño base es de 360 px de ancho; la altura es flexible entre 640 y 932 px (bloques de arriba en flujo normal, los de abajo con `bottom`), y en pantallas más anchas se escala con `transform: scale()`.
- `useStoryTimer`: un solo `requestAnimationFrame` que avanza el progreso (6,5 s). Se pausa con dedo apoyado (`pointerdown` sostenido más de 180 ms), con `visibilitychange` hidden (R17), con la hoja de compartir abierta y con `prefers-reduced-motion` (modo manual). Las animaciones CSS se pausan con `animation-play-state: paused` en el contenedor.
- Tap: `pointerup` rápido; x < 35% → atrás, si no → adelante. Deslizar hacia abajo > 90 px → cerrar.
- Cada slide se monta al entrar (`key`) para que las animaciones de entrada vuelvan a correr. La siguiente slide se pre-renderiza oculta para medir `FitText` sin saltos.
- Slide 13: no avanza sola. Tiene "Compartir en historias" y "Volver a ver".

### Compartir (US-5)

```mermaid
sequenceDiagram
  participant A as Alumno
  participant P as Player
  participant S as ShareSheet
  participant R as renderShareImage
  A->>P: toca "Compartir"
  P->>P: pausa
  P->>S: abre la hoja (sube desde abajo)
  S->>R: render offscreen de la slide en modo estático 360×640, pixelRatio 3
  R->>R: import('html-to-image') → toBlob (PNG 1080×1920)
  R-->>S: blob + vista previa (objectURL)
  A->>S: Instagram / WhatsApp / Más
  S->>S: navigator.canShare({files}) → navigator.share({files:[png], title})
  A->>S: Guardar imagen
  S->>S: descarga <a download> + toast "Imagen guardada: subila a tu historia"
  S-->>P: cerrar → reanuda
```

- **Modo estático:** cada slide acepta `mode="share"`: sin animaciones (todas en su estado final), sin barra de progreso ni botones, con logo y `@stability.ar` abajo, en un marco 9:16. Se monta en un portal fuera de pantalla (`position:fixed; left:-10000px`) y se rasteriza.
- La imagen se genera **al abrir la hoja**, no al tocar el destino. Así el `navigator.share` sale dentro del gesto del usuario, que es lo que exige iOS/Safari.
- Si no hay `navigator.canShare({ files })` (desktop, algunos Android), "Instagram/WhatsApp/Más" pasan a ser "Guardar imagen" con el toast.
- Si el usuario cancela (`AbortError`), no se muestra nada.
- `html-to-image` embebe las fuentes leyendo los `@font-face` del documento. Anton ya está cargada (la usó el player) y sale de la caché HTTP, así que funciona sin red. En Safari se llama `toBlob` dos veces (el primer render de foreignObject a veces sale sin fuentes: es un problema conocido).

### Vista previa del coach (US-8)

`WrappedCoachButton` va en el header de `StudentProfile` y solo aparece si el usuario es coach. Al tocarlo abre `WrappedExperience` con `viewer="coach"` y `studentId`, que llama a `get_wrapped_2026(p_student_id)`. Si devuelve `eligible: false`, en lugar del reproductor muestra el motivo: "Tiene N sesiones, el mínimo es 8" o "Alumno archivado". En modo coach no se marca visto y sale un cartel chico "Vista previa del coach".

## Robustez ante datos reales (US-4)

Hay tres capas, cada una con su test:

1. **SQL:** limpia y resume (imputa duración, convierte reps, filtra kg, agrupa nombres, `round()` donde corresponde). Nunca devuelve `NaN` (`nullif` en todas las divisiones).
2. **zod + format:** números finitos y ≥ 0, strings recortados a 80 caracteres, listas cortadas a su máximo. `format.ts` es lo único que convierte números en texto, y si recibe algo inválido devuelve `null` y el elemento no se dibuja.
3. **Layout:** `FitText` en toda cifra o título grande. Los nombres de ejercicio usan `line-clamp` (2 líneas en destacados, 1 en listas) y `overflow-wrap:anywhere`.

**Tests:**

- `format.test.ts` y `schema.test.ts` (vitest): casos `NaN`, `null`, negativos, `"9.5"`, 0, 999.999, strings con `<script>`, campos que faltan → slide oculta.
- `e2e/wrapped.e2e.ts` (Playwright, ya está en CI): `seedSession(student)` + `page.route` del RPC con fixtures sintéticos (`wrapped-extremo`, `wrapped-minimo-8`, `wrapped-150`, `wrapped-sin-cargas`, `wrapped-noche`, `wrapped-excelente`). Recorre cada slide visible en 360×640, 375×667 y 430×932 y **falla si algún nodo `[data-fit]` desborda** (`scrollWidth > clientWidth + 1`) o si algún texto se sale del marco de la slide. También prueba que el chunk wrapped no se baja en `/login` ni para el coach en `/inicio`.
- **Revisión de lanzamiento con datos reales:** `scripts/wrapped-audit.mjs` corre el mismo recorrido de Playwright usando como fixtures los JSON reales de cada alumno elegible. Esos JSON se sacan con un `SELECT get_wrapped_2026(id)` de solo lectura como coach y se guardan en `scratch/wrapped-real/` (en `.gitignore`: tienen datos personales y nunca se commitean). El script deja capturas por alumno para revisarlas a mano y un reporte de desbordes. Lo corro yo antes del 7/12, y además reviso con la vista previa del coach.

## Rendimiento (US-7)

- `WrappedGate`, `WrappedHomeCard` y `WrappedCoachButton` son componentes estáticos chicos (< 3 kB). No importan nada del chunk.
- El chunk `wrapped-*` (slides + CSS + Anton woff2 ~25 kB, solo subset latin) y `html-to-image` (~10 kB gzip) se cargan con `import()`. Los dos van en `workbox.globIgnores` (R5) para no inflar el precache. Una vez bajados quedan en la caché de runtime de JS.
- Se agregan `wrapped` y `html-to-image` a `HEAVY_CHUNKS` en `e2e/helpers.ts`, así el test de login también protege esto.
- `check:perf` sin tocar límites. Fuera de la ventana (y para el coach) no se hace ninguna request.
- Las RPC usan los índices que ya existen sobre `student_id` (se verifica con `EXPLAIN ANALYZE` como lectura, R26). Rutina de base: advisors en 0 después de la migración.

## Trade-offs and alternatives considered

| Decisión | Opción elegida | Alternativa descartada y por qué |
|---|---|---|
| Dónde calcular | RPC SQL que devuelve un JSON | Calcular en el cliente bajando tablas: viola R20, tiene el corte de 1.000 filas y es lento en el teléfono. |
| "Congelar" números | Período fijo en la función | Tabla de snapshot llenada en lote: exige escribir en producción y un proceso extra. Con el corte fijo el resultado ya es estable; solo cambia si se edita un entrenamiento viejo, cosa rara y que en ese caso es más correcta. |
| Imagen para compartir | `html-to-image` sobre la slide en modo estático (una sola fuente de verdad del diseño) | **Canvas 2D a mano:** pixel-perfect y sin dudas en Safari, pero son 13 diseños duplicados para mantener. **html2canvas** (ya instalado): no soporta bien `letter-spacing`, `text-stroke`, `gap` ni `clip-path`, que el diseño usa mucho. |
| Seguimiento de "visto" | Tabla `wrapped_views` | `localStorage`: no funciona entre dispositivos (lo pide US-1). Columna en `student_profiles`: mezcla una edición puntual con el perfil. |
| Disponibilidad | Fecha validada en el servidor + chequeo previo en el cliente | Solo en el cliente: se habilita cambiando la hora del teléfono. |
| Fuente Anton | woff2 propio dentro del chunk | Google Fonts: la pediría la primera vez que se comparte y dependería de la red; además rompe el recorte de Material Symbols si se mezcla (R10). |
| Formato de las slides | Ancho 360 fijo + altura flexible 640–932 | Escalar todo el póster 360×720: en teléfonos 9:16 quedaría con franjas o recortado, y no serviría para la imagen 1080×1920. |

## Requirement traceability

| Requisito | Dónde |
|---|---|
| US-1 aparece solo, carga 1,2–8 s, visto entre dispositivos, acceso en el inicio, nunca en un entrenamiento | WrappedGate, flujo "Apertura automática", `wrapped_views`, `mark_wrapped_2026_seen`, WrappedHomeCard |
| US-2 una llamada, solo sus datos, Córdoba, período, imputación 60 min, reps, kg, nombres, congelado | `get_wrapped_2026` (CTEs 1–4), reglas de acceso, sección "No hay tabla de snapshot" |
| US-3 visibilidad por slide, segmentos, variantes 06/11, desafío 2027, personalidad, omitir ceros | `visibleSlides`, `slides/registry.ts`, `copy.ts`, reglas de personalidad, `lowActivity` |
| US-4 es-AR, nunca NaN, auto-ajuste, 2 líneas/…, escape, validación por slide, tests extremos | "Robustez", `format.ts`, `FitText`, `schema.ts`, `wrapped.e2e.ts` |
| US-5 hoja tipo Spotify, 1080×1920, por slide y resumen, sin red, fallback, pausa, cancelar, < 2 s | Flujo "Compartir", `ShareSheet`, `renderShareImage` |
| US-6 historias, 6,5 s, 65/35, mantener, cerrar, segundo plano, reducir movimiento, slide 13 fija | "Reproductor", `useStoryTimer` |
| US-7 lazy, check:perf, consulta liviana | "Rendimiento", `get_wrapped_2026_status` |
| US-8 vista previa del coach, motivo, no marca visto, acceso, revisión de lanzamiento | "Vista previa del coach", reglas de acceso, `wrapped-audit.mjs` |

## Open questions / risks

- **Safari iOS + foreignObject:** es el riesgo principal para compartir. Lo mitigo con el doble render y lo pruebo en un iPhone real en la primera entrega. Si falla, la salida es dibujar en Canvas 2D **solo la tarjeta resumen** (la más compartida) y dejar `html-to-image` para el resto.
- **Instagram directo:** desde la web siempre pasa por el menú del teléfono (ya está aclarado en US-5).
- **Datos que cambian después del corte:** si el coach edita un entrenamiento anterior al 5/12, el Wrapped de ese alumno cambia. Lo acepto (ver Trade-offs).
- **Lanzamiento el 7/12:** quedan 2 días con fin de semana en el medio. El orden de tareas prioriza el camino crítico (RPC → player → slides → compartir) para poder auditar con datos reales el domingo 6/12.
