# Design: Copiar y pegar circuitos en el planificador

**Status:** Approved (2026-12-31) · Implementado
**Last updated:** 2026-12-31
**Requirements:** [requirements.md](./requirements.md)

## Overview

Un "portapapeles de circuito" chico, fuera del planificador y guardado en el
navegador, conserva la última copia. Al pegar, una función pura arma el día de
destino: ids nuevos, letra libre, al final y con el orden renumerado. No toca
Supabase: lo pegado se guarda con el flujo de siempre.

## Experiencia de uso

1. En el encabezado de cada circuito, a la derecha, un botón **Copiar**.
2. Aviso: *"Circuito A copiado. Abrí otro día u otro plan y tocá Pegar Circuito."*
3. En la barra, junto a "Pegar Día", el botón **Pegar Circuito** se habilita. Al pasar
   el mouse muestra qué hay copiado: *"Circuito A: Sentadilla, Remo, Plancha"*.
4. Al pegar, la pantalla baja sola hasta el circuito nuevo y avisa *"Circuito pegado
   como B"*.

No hay ventanas de confirmación: si algo no va, "Deshacer" lo saca. Lo copiado queda
disponible para seguir pegando.

## Architecture

```mermaid
graph LR
    CC[CircuitCard: Copiar] --> NP[NewPlan]
    TB[Barra: Pegar Circuito] --> NP
    NP --> CB[circuitBlocks.ts: pasteCircuit]
    NP <--> CP[lib/circuitClipboard.ts]
    CP <--> LS[(localStorage)]
    AU[authStore: cierre de sesión] -->|clear| CP
```

| Archivo | Cambio |
|---|---|
| `src/lib/circuitClipboard.ts` | Nuevo. Guarda, lee y borra la copia. |
| `src/features/plans/circuitBlocks.ts` | `CIRCUIT_LETTERS`, `pasteCircuit`. |
| `src/features/plans/CircuitCard.tsx` | Botón Copiar (prop `onCopy`). |
| `src/features/plans/NewPlan.tsx` | Handlers, botón Pegar y arreglo de Deshacer. |
| `src/features/plans/SortableExerciseRow.tsx` | El selector usa `CIRCUIT_LETTERS` (A–H). |
| `src/features/auth/store/authStore.ts` | Borra la copia al cerrar sesión. |

La app del alumno y la vista previa de la Biblioteca no cambian. En la vista previa,
E a H usan el color violeta que ya existe para "otras letras".

## Data model

Sin cambios en la base. En `localStorage`, clave `planner_circuit_clipboard`:

```ts
// Todo PlanExercise menos lo que depende del lugar donde se pega.
type CopiedExercise = Omit<PlanExercise, "id" | "day_id" | "order" | "circuit_group">;

interface CopiedCircuit {
  letter: string;
  exercises: CopiedExercise[];
}
```

## Interfaces / contracts

### `circuitClipboard.ts`

```ts
copyCircuit(letter: string, exercises: PlanExercise[]): boolean;
useCopiedCircuit(): CopiedCircuit | null;
clearCopiedCircuit(): void;
```

- Es un store de zustand (ya instalado) con lectura y escritura propias.
- `copyCircuit` devuelve `false`, sin tocar lo copiado antes, si ningún ejercicio
  tiene nombre.
- Escucha el evento `storage`: lo copiado en una ventana del navegador aparece en las
  demás, y al cerrar sesión se borra en todas.
- **Errores:** si `localStorage` falla, la copia sigue en memoria. Si lo guardado está
  dañado, se trata como "nada copiado".

### `pasteCircuit` (función pura)

```ts
pasteCircuit(
  exercises: PlanExercise[],
  dayId: string,
  circuit: CopiedCircuit,
  newId: () => string,
): { exercises: PlanExercise[]; letter: string; firstId: string } | null;
```

1. Toma los ejercicios del día, ordenados como se ven en pantalla.
2. Si **todos** están vacíos, los descarta. Vacío = sin nombre, video, series,
   repeticiones, carga, pausa, notas, cardio ni circuito. La etapa no cuenta, porque
   se completa sola.
3. Elige la letra original si está libre en el día o, si no, la primera libre de A a
   H. Sin letras libres devuelve `null`: no se pega y se avisa.
4. Agrega los ejercicios al final, con ids nuevos.
5. Renumera el día de 0 a n.

El paso 5 hace falta porque la pantalla ordena por `order`, pero al guardar se usa la
posición en la lista. Dejar ambos iguales garantiza que el plan se reabra tal como se
veía. Los demás días no cambian.

## Key flows

**Copiar en un plan guardado y pegar en otro**

```mermaid
sequenceDiagram
    participant P as Profesor
    participant N as NewPlan
    participant C as circuitClipboard
    P->>N: Copiar (plan 1)
    N->>C: copyCircuit("A", ejercicios)
    C->>C: memoria + localStorage
    P->>N: Biblioteca, editar plan 2
    N->>C: useCopiedCircuit()
    C-->>N: Circuito A (botón habilitado)
    P->>N: Pegar Circuito
    N->>N: pasteCircuit + commitExercises (un paso de historial)
    N-->>P: baja al circuito y avisa la letra
    P->>N: Actualizar Plan
```

El pegado se calcula una vez, en el click, y se confirma con un solo
`commitExercises`: por eso Deshacer lo quita de un paso y repone las filas vacías.
Mientras el plan se está cargando, el botón queda deshabilitado.

**Cierre de sesión.** Se borra en `logout()` y cuando Supabase informa que no hay
sesión, lo que cubre también el cierre automático y el hecho desde otra ventana.

## Problema existente que hay que arreglar

Leyendo el código encontré que, al editar un plan guardado, el historial de Deshacer
no arranca con ese plan sino con el borrador de la última pestaña. El primer
"Deshacer" que llega al inicio cambia los ejercicios del plan por los del borrador. Si
después se toca "Actualizar Plan", se pueden perder ejercicios.

Pasa hoy, sin esta función, pero pegar y deshacer lo haría más frecuente y US-2 exige
que Deshacer funcione. **Arreglo:** al cargar un plan guardado, reiniciar el historial
con sus ejercicios. Primero se reproduce con un test.

## Trade-offs and alternatives considered

| Decisión | Alternativa | Por qué no |
|---|---|---|
| Copia en `localStorage` | Estado del planificador, como "Copiar Día" | Se pierde al ir a la Biblioteca. |
| | `sessionStorage` | No sirve entre dos ventanas del navegador. |
| | Tabla en Supabase | Agrega consultas y migración para algo temporal. |
| | Portapapeles del sistema | Pide permisos y se pisa al copiar cualquier texto. |
| Módulo en `src/lib` | Dentro de `features/plans` | `authStore` tiene que borrarlo; así no depende del planificador. Suma menos de 1 kB a la carga inicial. |
| Letra libre automática | Preguntar la letra | Un paso más cada vez. |
| Un botón Pegar en la barra | Un botón por día | Llena las pestañas de botones; el día se elige con un click. |

## Tests

- **Unitarios, `circuitBlocks.test.ts`:** letra libre y ocupada, ocho ocupadas, filas
  vacías, orden igual en pantalla y en la lista, otros días intactos, datos
  conservados, ids únicos al pegar dos veces.
- **Unitarios, `circuitClipboard.test.ts`:** copiar, reemplazar, borrar, datos dañados,
  sin `localStorage`, copia independiente del original.
- **E2E, `copiar-circuito.e2e.ts`:** pegar en otro día y deshacer; copiar en un plan
  guardado, recargar, pegar en otro y revisar lo que se envía al guardar; cerrar sesión
  borra la copia; Deshacer en un plan guardado no trae el borrador.
- Los chequeos obligatorios del proyecto (`check:perf`, `check:icons`, etc.). Los
  íconos `content_copy` y `content_paste` ya están en la fuente.

## Requirement traceability

| Requisito | Dónde se cubre |
|---|---|
| US-1 copiar | `CircuitCard`, `copyCircuit` |
| US-2 pegar, datos e independencia | `pasteCircuit` |
| US-2 deshacer | Un solo `commitExercises` + arreglo del historial |
| US-3 otro plan, recarga, sin almacenamiento | `circuitClipboard` |
| US-3 cierre de sesión | `authStore` |
| US-3 reabrir igual | Renumeración en `pasteCircuit` |
| US-4 letras | `CIRCUIT_LETTERS`, `pasteCircuit` |
| Teclado, nombre accesible, arrastre | Botón fuera del control de arrastre, con `aria-label` "Copiar circuito A" |

## Open questions / risks

- Al salir de un plan sin tocar "Actualizar Plan" se pierden sus cambios, igual que
  hoy. La copia del circuito no se pierde.
- "Pegar Día" puede mezclar circuitos con la misma letra. Queda como está: los
  requisitos lo dejan fuera de alcance.
