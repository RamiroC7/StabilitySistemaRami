# Design: Ejercicios y circuitos por tiempo

**Status:** Approved (2026-12-31)
**Last updated:** 2026-12-31
**Requirements:** [requirements.md](./requirements.md)

## Overview

Cada ejercicio del plan suma un dato opcional, `timing`, con sus tiempos. Con eso,
una función pura arma la **línea de tiempo** completa (cuenta previa, trabajo, pausa,
descanso entre series…) y un único reloj la recorre. Todos los casos relevados son
líneas de tiempo distintas, no pantallas distintas.

Los ejercicios sin `timing` siguen exactamente por el camino actual.

## Architecture

```mermaid
graph LR
    subgraph Profesor
      H[Encabezado del circuito] --> T[timing por ejercicio]
      P[Panel del ejercicio] --> T
    end
    T -->|guardar| DB[(training_plan_exercises.timing)]
    T -.->|texto de respaldo| R[(reps, pause)]
    DB --> L[buildTimeline]
    subgraph Alumno
      L --> K[TimedPlayer: reloj]
      K --> S[seriesLog: series hechas]
    end
```

| Pieza | Qué hace |
|---|---|
| `src/lib/exerciseTiming.ts` (nuevo) | Tipo, validación, lectura de tiempos (`40`, `1'`, `1:30`), formato, duración y texto de respaldo. Lo usan el planificador, el alumno, la vista previa y el PDF |
| `src/features/training/utils/timeline.ts` (nuevo) | `buildTimeline` y `locatePhase`. Puro, sin React |
| `src/features/training/hooks/useTimedPlayer.ts` (nuevo) | Reloj, sonido, vibración, pantalla prendida, marcar series |
| `src/features/training/TimedPlayer.tsx` (nuevo) | Dibuja el reloj y los botones |
| `src/features/training/ExerciseDetailTimed.tsx` (nuevo) | Pantalla del alumno para un circuito o ejercicio por tiempo |
| `src/features/plans/CircuitTimingFields.tsx` y `ExerciseTimingPanel.tsx` (nuevos) | Campos del profesor. Aparte para no agrandar `NewPlan.tsx` (1.443 líneas) |
| `src/features/plans/planTiming.ts` (nuevo) | Cambios de tiempos sobre la lista de ejercicios, `syncCircuitTiming`, validación y texto de respaldo. Puro |

## Data models

Una columna nueva en `training_plan_exercises`, opcional:

```sql
-- ROLLBACK: alter table public.training_plan_exercises drop column if exists timing;
alter table public.training_plan_exercises
  add column timing jsonb
  constraint training_plan_exercises_timing_is_object
  check (timing is null or jsonb_typeof(timing) = 'object');
```

No modifica filas existentes ni necesita índice, porque nunca se busca por ella. Los
permisos de la tabla ya alcanzan a la columna, incluidos los del conector (MCP).

```ts
interface TimingSegment {
  work: number;          // segundos, >= 1
  rest: number;          // segundos, >= 0
  reps: number;          // veces que se repite trabajo + pausa, >= 1
}

interface ExerciseTiming {
  v: 1;
  scope: "circuit" | "exercise"; // circuito por tiempo, o ejercicio con intervalos
  restKind: "pausa" | "suave";
  startWith: "work" | "rest";
  segments: TimingSegment[];     // en "circuit" siempre uno, con reps = 1
  segmentsAre: "tramos" | "series"; // seguidos en cada serie, o uno por serie
  custom?: boolean;              // este ejercicio no sigue los tiempos del circuito
}
```

- **Series** y **descanso entre series** siguen en `series` y `pause`, como hoy. En un
  circuito, el descanso es el `pause` del último ejercicio.
- Un circuito es "por tiempo" cuando sus ejercicios tienen `scope: "circuit"`. Los
  tiempos del encabezado son los del primer ejercicio que no tenga `custom`.
- `segmentsAre: "series"`: la serie 1 usa el primer tramo, la 2 el segundo, etc., y la
  cantidad de series queda fija en la cantidad de tramos.
- Si el dato guardado es inválido, `parseTiming` devuelve `null` y el ejercicio se ve
  con su texto de respaldo.

### Cómo queda cada caso

| Caso | `scope` | Tramos |
|---|---|---|
| C1 circuito 40/20 | circuit | 40/20 ×1 en cada ejercicio |
| C2 tiempos distintos | circuit | el ejercicio cambiado lleva `custom` |
| C3 elíptico 5' de 20/40 | exercise | 20/40 ×5 |
| C4, C5 suave / empieza suave | exercise | `restKind: suave`, `startWith: rest` |
| C6 (20x10) 3' + (30x30) 3' | exercise | dos tramos, `tramos` |
| C7 serie 1 y serie 2 distintas | exercise | dos tramos, `series` |
| C8 bici 15x15 en circuito de fuerza | exercise, con `circuit_group` | 15/15 ×4 |
| C9 tiempo corrido | sin `timing` | sigue con `cardio_duration_min` |
| C10 sin pausa | circuit | `rest: 0` |

### Texto de respaldo (US-7 y US-8)

Al guardar, `reps` se completa con un resumen (`40" x 20"`, `5' de 20" x 40"`). En un
circuito por tiempo, `pause` de los ejercicios que no son el último guarda la pausa.
Así, un alumno con la app sin actualizar lee los tiempos y puede marcar y descansar a
mano, y el PDF, el asistente y el conector ya muestran algo correcto.

El respaldo se genera solo desde `timing`; nunca se lee para armar el reloj.

## Interfaces

```ts
// exerciseTiming.ts
parseTiming(raw: unknown): ExerciseTiming | null
parseSeconds(text: string): number | null       // 40 · 40" · 1' · 1'30" · 1:30
formatSeconds(seconds: number): string          // 40" · 1' · 1'30"
repsForSeconds(seg, seconds: number): number    // la más cercana, mínimo 1
timingSummary(timing): string

// planTiming.ts
withTimingFallback(exercises): PlanExercise[]   // lo que se guarda, con su texto

// timeline.ts
type PhaseKind = "prep" | "work" | "rest" | "seriesRest";
interface Phase { kind: PhaseKind; seconds: number; exercise: number; series: number }
buildTimeline(exercises: Exercise[], series: number, restBetweenSeries: number): Phase[]
locatePhase(phases: Phase[], elapsedMs: number): { index: number; remaining: number } | null
```

**Reglas de `buildTimeline`:** 10 s de cuenta previa; una vuelta por serie; las fases
de 0 s no se agregan; la pausa del último ejercicio se cumple antes del descanso entre
series; se omite la pausa final de la última serie, salvo que sea "suave" (ahí el
alumno sigue pedaleando y la duración prometida se respeta).

## Pantallas

### Planificador: circuito

- En el encabezado, un selector **Por repeticiones / Por tiempo**. Por tiempo agrega
  Trabajo, Pausa y Pausa/Suave al lado de Series y Descanso entre series, que ya
  están, y muestra la duración por serie y la total. La total sale de `buildTimeline`,
  sin la cuenta previa: 5 ejercicios de 40"/20", 2 series y 60" dan 10'40".
- En cada fila, la columna Reps pasa a ser el trabajo y la columna Pausa, la pausa.
  Tocarlas cambia solo ese ejercicio, que queda resaltado con un botón para volver a
  los tiempos del circuito. No se agregan columnas.
- Cambiar el encabezado actualiza los ejercicios sin `custom`. Un ejercicio que se
  suma al circuito toma esos tiempos.

### Planificador: ejercicio

- Un botón de reloj en la columna Reps abre un panel debajo de la fila: trabajo,
  pausa, Pausa/Suave, con qué empieza y largo (minutos o repeticiones; se calcula el
  otro). Series y descanso siguen en sus columnas.
- "Agregar tramo" suma otro renglón y recién ahí aparece "Seguidos / Uno por serie".
- Con el panel cerrado, la columna Reps muestra el resumen.
- Funciona igual en un ejercicio de cualquier etapa y dentro de un circuito por
  repeticiones.

### Al pasar de un modo al otro

Si Reps y Carga son tiempos, se proponen como trabajo y pausa. Lo que había se guarda
en `timing_backup`, un dato que solo vive en el planificador y no se manda a la base;
volver a "Por repeticiones" lo recupera.

### Validación

Lo que no se entiende queda en el campo, marcado en rojo. "Guardar" y "Asignar"
avisan qué ejercicio y día corregir y no guardan.

### Alumno

- Circuito por tiempo o ejercicio suelto por tiempo: `ExerciseDetailTimed`, con el
  reloj arriba y la lista de ejercicios abajo (video, notas, carga; el actual
  resaltado). "Siguiente" salta todo el circuito.
- Ejercicio por tiempo o cardio corrido dentro de un circuito de fuerza: el mismo
  `TimedPlayer`, dentro de la tarjeta activa y con una sola serie. Al terminar usa el
  recorrido actual del circuito (`buildCompleteCircuitSetHandler`).
- Cardio corrido en un ejercicio suelto: sigue `CardioSeriesView`, con el mismo funcionamiento.
- Todos los relojes, también el descanso de fuerza, usan `components/TimerRing.tsx` y los colores de
  `utils/timerTones.ts`, también `CardioSeriesView`.
- Colores: verde trabajo, amarillo pausa o suave, azul descanso entre series, gris
  cuenta previa; siempre con el nombre escrito.
- Textos del alumno en `utils/timingText.ts`: pasos antes de empezar ("Hacé cada
  ejercicio durante 15 segundos…"), tiempos de cada ejercicio y duración aproximada.
  `timingSummary` (`15" x 10"`) queda para el profesor y el texto de respaldo.
- En el reloj, cada etapa es una instrucción: Preparate, Hacé ahora, Descansá, o Dale
  fuerte y Seguí suave. El peso se pide recién cuando ya se empezó.
- `ExerciseList` muestra los tiempos en palabras, en vez de "repeticiones".

## Cómo corre el reloj

El store guarda solo `{ block, from, elapsedMs, runningSince }` (`from` es la serie con
la que se empezó, para retomar un circuito a medias) y si está silenciado. La fase se calcula siempre
con la hora real, así que no se atrasa si el teléfono duerme la app.

```mermaid
sequenceDiagram
    participant A as Alumno
    participant P as TimedPlayer
    participant S as Store (persistido)
    A->>P: Iniciar
    P->>P: habilita sonido y pantalla prendida
    P->>S: runningSince = ahora
    loop cada 250 ms, si la app está visible
        P->>P: calcula la fase; redibuja solo si cambió el segundo
    end
    P->>S: al terminar una serie, la marca hecha en todos los ejercicios
    A->>P: vuelve después de salir
    P->>P: recalcula; no repite los sonidos que pasaron
```

- **Escrituras:** solo al iniciar, pausar, saltar, terminar una serie y, como máximo,
  una vez por minuto para que la sesión no venza. Nunca en cada segundo (R15, R17).
- **Saltar** adelanta `elapsedMs` al comienzo de la fase siguiente.
- **Recargar la app:** el avance sigue según la hora real. El sonido vuelve cuando el
  alumno toca la pantalla, porque el navegador lo exige.
- **Cambiar de pantalla dentro de la app** (lista, otro ejercicio): el reloj se pausa.
- **Un reloj a la vez:** iniciar otro bloque reemplaza al anterior, con confirmación si
  tenía avance. Iniciar también corta el descanso manual que esté corriendo.
- **`block`** incluye los tiempos: si el plan cambió, el avance viejo se descarta.
- **Peso:** con "Escribir peso", el campo aparece en los descansos y al terminar. Hoy
  un peso sin repeticiones no se guarda. En ejercicios por tiempo se guarda con
  `actual_reps` en `null`, y `TrainingProgress`, `StudentProfile` y `WorkoutDayDetail`
  muestran el tiempo en su lugar. No se guarda `40"` como repeticiones: los cálculos de
  fuerza máxima (`useExerciseWeightLogs`, `useFeedbackData`) lo leerían como 40 reps;
  con `null` ya lo ignoran.

## Compatibilidad y puesta en producción

1. Se aplica la migración en la base. No afecta a la app publicada.
2. Se publica la app.

Tiene que ser en ese orden: la app nueva pide la columna y sin ella fallan la carga de
los días y el guardado. **La vista previa también depende de la migración si usa la
base real.** Aplicarla se consulta antes con el usuario.

- **Alumno sin actualizar:** ve el texto de respaldo.
- **Profesor sin actualizar:** si edita un plan con tiempos, `timing` se conserva,
  porque la app vieja no manda ese dato; si lo duplica, la copia queda solo con texto.
- **Volver atrás:** se publica la versión anterior; los planes se leen con el texto.

`formatCarga` deja de agregar "kg" cuando la carga es un tiempo (`20"`, `30s`, `1'`).

## Trade-offs

- **Un `jsonb` en vez de columnas sueltas.** Los tramos son una lista: con columnas
  haría falta otra tabla, con sus políticas de acceso y más consultas al guardar. A
  cambio, la base no valida el detalle; lo hace `parseTiming` al leer y al guardar.
- **Tiempos por ejercicio y no por circuito.** Los circuitos no existen como fila en la
  base, solo como letra. Copiar, pegar, duplicar y deshacer ya mueven ejercicios
  enteros, así que los tiempos viajan solos.
- **Reloj por hora real y no contador.** Un contador se frena cuando el teléfono
  suspende la app. A cambio, si el alumno se va sin pausar, la serie sigue corriendo.
- **Un reloj nuevo sin reemplazar `CardioSeriesView`.** Unificarlos tocaría cardio que
  hoy funciona. Queda como mejora posterior.
- **Texto de respaldo duplicado en `reps`.** Es redundante, pero cuida a quien tenga la
  app vieja abierta y se genera siempre desde `timing`.

## Risks

- **Sonido en iPhone:** puede no sonar con el teléfono en silencio. Por eso hay color,
  nombre y vibración donde exista.
- **Pantalla prendida:** depende de la versión del teléfono; si no está disponible, el
  reloj sigue y se recalcula al volver. Conviene probar ambos en un iPhone real.
- **Planificador:** `NewPlan.tsx` es grande; los campos nuevos van en archivos aparte y
  las filas mantienen sus props estables (R12, R16).

## Testing strategy

- **Unit:** cada caso C1–C10 contra su línea de tiempo y duración exactas; lectura de
  tiempos válidos e inválidos; `parseTiming` con datos rotos; `locatePhase` en los
  bordes de cada fase; `syncCircuitTiming` con y sin `custom`; copiar, pegar y deshacer
  conservan `timing`; texto de respaldo; `formatCarga`.
- **E2E, con reloj simulado:** cargar C1 y C6 en el planificador, guardar y reabrir;
  recorrer un circuito completo como alumno; pausar, saltar, recargar y volver después
  de minimizar; ejercicio por tiempo dentro de un circuito de fuerza; que un plan sin
  tiempos se vea igual que hoy; que el reloj no escriba en cada segundo.
- **Visual:** celular y escritorio, claro y oscuro.
- Todos los chequeos de `rendimiento-stability`, y advisors tras la migración.
