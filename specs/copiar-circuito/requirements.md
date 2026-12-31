# Requirements: Copiar y pegar circuitos en el planificador

**Status:** Draft (pendiente de aprobación)
**Last updated:** 2026-12-31

## Summary

El profesor puede copiar un circuito completo desde el planificador y pegarlo en
otro día del mismo plan o en otro plan, sin volver a cargar los ejercicios.

Pedido original del cliente: *"Botón para copiar el circuito. Poder pegarlo en
otro día en el mismo plan. Poder pegarlo en otros planes diferentes al
seleccionado."*

## Cómo funciona hoy

- "Copiar Día" / "Pegar Día" copia **todos** los ejercicios del día. No hay forma
  de copiar un solo circuito.
- Lo copiado vive en la pantalla del planificador: sirve entre días y entre
  pestañas, pero se pierde al salir a la Biblioteca para editar otro plan. Por eso
  copiar a otro plan guardado hoy no es posible.
- Dos circuitos con la misma letra que quedan seguidos se unen en uno solo. Si se
  pega sin cuidar la letra, el circuito copiado se mezcla con el que ya estaba.

## Goals

- Copiar un circuito con un click y pegarlo todas las veces que haga falta.
- Que funcione entre días, entre pestañas y entre planes guardados.
- Que lo pegado quede igual al original y nunca se mezcle con otro circuito.

## Non-goals

- Copiar un ejercicio suelto o una selección de varios circuitos.
- Cambiar "Copiar Día" / "Pegar Día" (sigue igual que hoy).
- Guardar circuitos con nombre en una biblioteca para reutilizarlos.
- Pegar en varios días o planes a la vez.
- Pegar en un plan sin abrirlo (elegirlo de una lista desde el plan actual).
- Cambios en la app del alumno o en la base de datos.
- Compartir lo copiado entre dispositivos o entre profesores.

## User stories

### US-1: Copiar un circuito

As a profesor, I want un botón de copiar en cada circuito, so that pueda
reutilizarlo sin cargarlo de nuevo.

**Acceptance criteria:**

- THE SYSTEM SHALL mostrar un botón "Copiar" en el encabezado de cada circuito.
- WHEN el profesor toca "Copiar" THE SYSTEM SHALL copiar todos los ejercicios del
  circuito, en su orden, tal como se ven en ese momento (aunque el plan no esté
  guardado), y SHALL avisar "Circuito A copiado".
- WHEN se copia otro circuito THE SYSTEM SHALL reemplazar el copiado anterior.
- IF el circuito se modifica o se borra después de copiarlo THEN THE SYSTEM SHALL
  conservar la copia como estaba al copiarla.
- IF ningún ejercicio del circuito tiene nombre THEN THE SYSTEM SHALL avisar que no
  hay nada para copiar y SHALL conservar lo copiado antes.

### US-2: Pegarlo en un día del mismo plan

As a profesor, I want pegar el circuito en el día que estoy viendo, so that pueda
armar otros días más rápido.

**Acceptance criteria:**

- THE SYSTEM SHALL mostrar un botón "Pegar Circuito" junto a "Copiar Día" y "Pegar
  Día".
- WHILE no hay ningún circuito copiado THE SYSTEM SHALL mostrar el botón
  deshabilitado.
- WHEN el profesor toca "Pegar Circuito" THE SYSTEM SHALL agregar el circuito al
  final del día activo y SHALL avisar con qué letra quedó.
- IF el día solo tiene filas totalmente vacías (como la de un plan nuevo) THEN THE
  SYSTEM SHALL reemplazarlas por el circuito pegado.
- THE SYSTEM SHALL conservar de cada ejercicio: etapa, nombre, video, series,
  repeticiones, carga, pausa, notas, registro de peso y minutos de cardio; y del
  circuito, las series y el descanso entre series.
- WHEN se modifica el circuito pegado THE SYSTEM SHALL NOT modificar el original,
  ni al revés.
- WHEN el profesor toca "Deshacer" después de pegar THE SYSTEM SHALL quitar el
  circuito pegado completo en un solo paso y, si había reemplazado filas vacías,
  SHALL restaurarlas.
- WHEN se pega varias veces THE SYSTEM SHALL crear un circuito independiente cada
  vez, también en el mismo día.

### US-3: Pegarlo en otro plan

As a profesor, I want pegar el circuito en otro plan, so that pueda reutilizarlo
entre alumnos.

**Acceptance criteria:**

- WHEN el profesor copia en una pestaña del planificador y cambia a otra THE SYSTEM
  SHALL permitir pegarlo ahí.
- WHEN el profesor copia un circuito, va a la Biblioteca y abre otro plan para
  editarlo THE SYSTEM SHALL permitir pegarlo ahí. Lo mismo de un plan guardado a uno
  nuevo.
- WHEN el profesor recarga la página THE SYSTEM SHALL mantener el circuito copiado.
- WHEN se cierra la sesión, de forma manual o automática, THE SYSTEM SHALL borrar el
  circuito copiado, para que no lo vea otro profesor en la misma computadora.
- WHEN se pega en un plan de la Biblioteca THE SYSTEM SHALL dejar el cambio
  pendiente hasta tocar "Actualizar Plan", como cualquier otra edición.
- WHEN se guarda y se vuelve a abrir el plan THE SYSTEM SHALL mostrar el circuito con
  los mismos datos, orden y posición que tenía al guardarlo.
- IF el navegador no permite conservar lo copiado THEN THE SYSTEM SHALL permitir
  igualmente copiar y pegar mientras la página no se recargue.

### US-4: Que no se mezcle con otros circuitos

As a profesor, I want que el circuito pegado quede separado de los que ya están, so
that no se arme un circuito gigante por error.

**Acceptance criteria:**

- IF la letra original está libre en el día de destino THEN THE SYSTEM SHALL
  conservarla.
- IF la letra ya se usa en ese día THEN THE SYSTEM SHALL asignar la primera letra
  libre (ej.: se copió "A" y el día ya tiene "A", queda "B").
- THE SYSTEM SHALL ofrecer las letras A a H en el selector de circuito (hoy A a D),
  para que haya lugar para lo que se pega.
- IF las ocho letras están ocupadas THEN THE SYSTEM SHALL no pegar nada y SHALL
  avisar que el día llegó al máximo de circuitos.

## Constraints

- Sin cambios en la base de datos: la letra se guarda como texto y la app del alumno
  ya muestra cualquier letra.
- Se respetan las reglas de rendimiento del proyecto: sin dependencias nuevas y sin
  consultas nuevas a Supabase.
- El botón debe poder usarse con teclado, tener un nombre accesible y verse bien en
  modo oscuro. No debe iniciar el arrastre del circuito.
- La lógica de copiar, pegar y elegir la letra va con tests automáticos.

## Open questions

Decisiones propuestas, a confirmar al aprobar:

1. **Otro plan:** se abre el plan de destino y se pega ahí. La alternativa, elegir
   el plan de una lista sin abrirlo, es más grande y se modificaría un plan (quizás
   ya asignado) sin verlo.
2. **Lugar:** se pega al final del día y después se arrastra si hace falta.
3. **Letras:** se amplía el selector de A–D a A–H.
