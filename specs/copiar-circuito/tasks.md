# Tasks: Copiar y pegar circuitos en el planificador

**Status:** Done
**Last updated:** 2026-12-31
**Design:** [design.md](./design.md)

Cada tarea incluye sus tests. El orden respeta las dependencias.

## 1. Deshacer en planes guardados

- [x] **1.1** Test E2E que reproduce el error: con un borrador en el planificador, abrir
  un plan guardado, cambiar algo y deshacer. Tiene que fallar antes del arreglo. Si no
  falla, el diagnóstico está mal: se avisa y se corrige el diseño. *(US-2)*
- [x] **1.2** En `NewPlan.tsx`, reiniciar el historial con los ejercicios del plan al
  cargarlo. El test de 1.1 pasa. *(US-2)*

## 2. Lógica de pegado

- [x] **2.1** `circuitBlocks.ts`: `CIRCUIT_LETTERS` (A–H) y tipos `CopiedExercise` y
  `CopiedCircuit`. *(US-4)*
- [x] **2.2** `pasteCircuit` con sus tests unitarios: letras, filas vacías, orden, otros
  días intactos, datos conservados, ids únicos. *(US-2, US-3, US-4)*

## 3. Portapapeles

- [x] **3.1** `src/lib/circuitClipboard.ts` con sus tests unitarios: copiar, reemplazar,
  borrar, copia independiente, datos dañados, sin `localStorage`, aviso entre ventanas.
  *(US-1, US-3)*
- [x] **3.2** `authStore.ts`: borrar la copia en `logout()` y cuando no hay sesión, con
  test. *(US-3)*

## 4. Interfaz

- [x] **4.1** `SortableExerciseRow.tsx`: el selector ofrece A–H desde
  `CIRCUIT_LETTERS`. *(US-4)*
- [x] **4.2** `CircuitCard.tsx`: botón Copiar con nombre accesible, modo oscuro y sin
  iniciar el arrastre; `NewPlan.tsx`: handler y avisos. *(US-1)*
- [x] **4.3** `NewPlan.tsx`: botón Pegar Circuito con el detalle de lo copiado,
  deshabilitado sin copia o mientras carga el plan; al pegar, baja al circuito y avisa
  la letra. *(US-2, US-4)*

## 5. Verificación completa

- [x] **5.1** E2E `copiar-circuito.e2e.ts`: otro día + deshacer; de un plan guardado a
  otro con recarga en el medio, revisando lo que se envía al guardar; cerrar sesión
  borra la copia. *(US-1 a US-4)*
- [x] **5.2** Revisar la pantalla con capturas en modo claro y oscuro, y usar los
  botones solo con teclado. *(Constraints)*
- [x] **5.3** Correr `tsc`, lint, tests unitarios, build, `check:perf`, `check:icons`,
  `check:migrations` y todos los E2E. *(Constraints)*
- [x] **5.4** Actualizar el estado de los tres documentos y el PR.

## Notas de la implementación

- 1.1 se reprodujo: después de un solo "Deshacer", el plan guardado quedaba sin
  ejercicios.
- `index.html`: se regeneró la lista de íconos. El script toma como íconos los textos
  `center` y `smooth` del desplazamiento; Google los ignora.

## Traceability

| Requisito | Tareas |
|---|---|
| US-1 | 3.1, 4.2, 5.1 |
| US-2 | 1.1, 1.2, 2.2, 4.3, 5.1 |
| US-3 | 2.2, 3.1, 3.2, 5.1 |
| US-4 | 2.1, 2.2, 4.1, 4.3, 5.1 |
