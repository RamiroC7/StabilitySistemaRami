# Tasks: Ejercicios y circuitos por tiempo

**Status:** In progress
**Last updated:** 2026-12-31
**Design:** [design.md](./design.md)

## Regla para las pruebas

- Salen de los criterios de `requirements.md`, no del código.
- Se escriben antes de la implementación de cada parte y se ve que fallan por el motivo
  esperado. Las que protegen algo que ya funciona hoy (marcadas "ya pasa") tienen que
  pasar antes y después.
- Cada prueba nombra su criterio (por ejemplo, `5.7`).
- Los tiempos y duraciones esperados se calculan a mano desde la spec; nunca se copian
  de lo que devuelve el código.
- Si una prueba falla, se corrige el código. Cambiar lo que la prueba espera exige
  cambiar antes la spec, con aprobación.

## Criterios

El número es la historia y el orden del criterio en `requirements.md`: `5.7` es el
séptimo de US-5. U = unitaria, E = e2e, M = manual.

| Id | Criterio | Prueba |
|---|---|---|
| 1.1 | Elegir Por repeticiones (inicial) o Por tiempo en cualquier etapa | E |
| 1.2 | Tiempos en el encabezado, aplicados a todos los ejercicios | U, E |
| 1.3 | Cambiar trabajo o pausa de un ejercicio puntual | U, E |
| 1.4 | Duración por serie y total: 5 de 40"/20", 2 series, 60" = 5' y 10'40" | U, E |
| 1.5 | Acepta `40`, `40"`, `1'`, `1:30` y muestra un solo formato | U |
| 1.6 | Pausa 0 y descanso 0 | U |
| 1.7 | Trabajo vacío o tiempo inválido: marca el campo y no guarda | E |
| 1.8 | Reps `40"` y Carga `20"` se proponen como trabajo y pausa | U, E |
| 1.9 | Volver a Por repeticiones recupera Reps y Carga | U, E |
| 1.10 | Oculta Reps y mantiene Carga | E |
| 2.1 | Ejercicio suelto por tiempo, en cualquier etapa | E |
| 2.2 | Largo por minutos o por repeticiones; calcula el otro | U, E |
| 2.3 | Minutos no exactos: la cantidad más cercana, mínimo 1 | U |
| 3.1 | Pausa (inicial) o Suave | E |
| 3.2 | Empieza por el trabajo (inicial) o por la otra parte | U |
| 3.3 | El alumno ve el nombre elegido | E |
| 4.1 | Varios tramos, en orden | U, E |
| 4.2 | De un tramo al otro sin descanso extra | U |
| 4.3 | Un tramo por serie, con descanso en el medio | U |
| 4.4 | Con un solo tramo no aparecen opciones de tramos | E |
| 5.1 | Explicación en pasos y botón Iniciar, sin "repeticiones" ni "kg" | U, E |
| 5.2 | Cuenta previa de 10 s | U, E |
| 5.3 | Avanza sola por todas las etapas | U, E |
| 5.4 | Color e instrucción de cada etapa | E |
| 5.5 | Tiempo restante, ejercicio actual, siguiente y vuelta | E |
| 5.6 | En pausa o descanso muestra qué viene | E |
| 5.7 | Pausa del último ejercicio antes del descanso; final de la última serie | U |
| 5.8 | Sonido y vibración a los 3 s y al cambiar | U |
| 5.9 | Silenciar, pausar, reanudar, saltar y terminar con confirmación | U, E |
| 5.10 | Mantiene la pantalla prendida; sin soporte, sigue igual | U, M |
| 5.11 | Al volver a la app, la etapa según la hora real | U, E |
| 5.12 | Recargar conserva el avance, en marcha y en pausa | E |
| 5.13 | Funciona sin conexión | E |
| 5.14 | Marca la serie en todos los ejercicios y ofrece seguir | E |
| 5.15 | Video y notas sin perder el avance | E |
| 5.16 | Escribir peso en descansos y al final; se guarda | U, E |
| 6.1 | Ejercicio por tiempo dentro de un circuito por repeticiones | E |
| 6.2 | Al terminar su reloj marca la serie y sigue el circuito | E |
| 6.3 | Cardio corrido en un circuito muestra duración y reloj | E |
| 6.4 | Cardio corrido suelto, sin cambios (ya pasa) | E |
| 6.5 | Series vacías o en 0 cuentan como 1 | U |
| 7.1 | Guardar, editar, duplicar, copiar, deshacer y rehacer conservan los tiempos | U, E |
| 7.2 | Tiempos en la lista del alumno, la vista previa y el PDF | U, E |
| 7.3 | Tiempos en el asistente y el conector | U |
| 8.1 | Los planes sin tiempos se ven y funcionan igual (ya pasa) | E |
| 8.2 | Carga `20"` sin "kg" | U |
| 8.3 | Respaldo en texto para la app sin actualizar | U |

Además, una prueba de rendimiento: el reloj no escribe en `localStorage` en cada segundo.

## Tareas

### 1. Base común

- [x] **1.1** Interfaces vacías de `exerciseTiming.ts` y `timeline.ts`, para que las
  pruebas compilen.
- [x] **1.2** Pruebas unitarias de tiempos, duración, respaldo y línea de tiempo, con los
  casos C1 a C8 y C10 del relevamiento. Deben fallar. *(1.4 a 1.6, 1.8, 2.2, 2.3, 3.2,
  4.1 a 4.3, 5.2, 5.3, 5.7, 6.5, 8.2, 8.3)*
- [x] **1.3** Implementar las dos piezas y el cambio en `formatCarga` hasta que pasen.
- [x] **1.4** Migración con rollback. Se versiona ahora; **se aplica en la base solo con
  confirmación del usuario** (tarea 5.3).

### 2. Planificador

- [x] **2.1** Pruebas de sincronización del circuito, guardado, edición, duplicado, copias
  y deshacer. Deben fallar. *(1.2, 1.3, 1.9, 7.1)*
- [x] **2.2** Pruebas e2e de carga: C1 y C6, guardar y reabrir. Deben fallar. *(1.1 a 1.4,
  1.7 a 1.10, 2.1, 2.2, 3.1, 4.1, 4.4, 7.1)*
- [x] **2.3** `syncCircuitTiming`, `isEmptyRow`, bloqueo de celdas y mapeo en
  `useTrainingPlans` y `NewPlan`.
- [x] **2.4** `CircuitTimingFields` en el encabezado y tiempos por fila.
- [x] **2.5** `ExerciseTimingPanel` con tramos, y validación al guardar y asignar.

### 3. Alumno

- [x] **3.1** Pruebas unitarias del reloj con hora simulada: avance, avisos, pausa, salto,
  vuelta a la app, pantalla prendida y peso. Deben fallar. *(5.8 a 5.11, 5.16)*
- [x] **3.2** Pruebas e2e del recorrido. Deben fallar, salvo 6.4 y 8.1. *(3.3, 5.1 a 5.6,
  5.9, 5.11 a 5.16, 6.1 a 6.4, 8.1)*
- [x] **3.3** `useActiveDayExercises` y estado del reloj en el store.
- [x] **3.4** `useTimedPlayer` y `TimedPlayer`.
- [x] **3.5** `ExerciseDetailTimed` y navegación que salta el circuito completo.
- [x] **3.6** Reloj dentro de circuitos de fuerza, también para cardio corrido.
- [x] **3.7** Peso sin repeticiones, al guardar y en las pantallas de progreso.

### 4. Resto del sistema

- [x] **4.1** Pruebas de la lista del alumno, la vista previa, el PDF, el asistente y el
  conector. Deben fallar las que no resuelva el texto de respaldo. *(7.2, 7.3)*
- [x] **4.2** Mostrar los tiempos en esas pantallas y describir la columna al asistente.

### 5. Verificación y publicación

- [x] **5.1** Comprobar que los 47 criterios tienen su prueba y que cada prueba nombra el
  suyo.
- [x] **5.2** Revisión visual en celular y escritorio, claro y oscuro; `simplify`; todos
  los chequeos de `rendimiento-stability`.
- [x] **5.3** Con confirmación del usuario: aplicar la migración, revisar accesos por rol
  y advisors. Va antes de publicar la app.
- [ ] **5.4** Prueba en un iPhone y un Android reales: sonido, vibración y pantalla
  prendida. *(5.8, 5.10)*

### 6. Ajustes después de probarlo

- [x] **6.1** Textos del alumno para quien nunca fue al gimnasio, antes y durante el
  reloj. *(3.3, 5.1, 5.4, 5.5, 7.2)*
- [x] **6.2** Mismo aro y colores en el reloj por tiempo y en el de cardio, y número de día en vez
  del identificador.
