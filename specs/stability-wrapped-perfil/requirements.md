# Requirements: Wrapped guardado en el perfil del alumno

**Status:** Approved (2026-12-07) · Implementado
**Last updated:** 2026-12-07

## Summary

Cada alumno que tiene Stability Wrapped 2026 lo encuentra guardado en su perfil
(pestaña **Perfil** de la app de entrenamiento) y lo puede abrir cuando quiera,
también después de que termine la ventana de lanzamiento (7 al 20/12), para
volver a verlo o mostrárselo a otra gente.

## Goals

- El Wrapped deja de ser algo "de dos semanas": queda como un recuerdo
  permanente en el perfil del alumno.
- El acceso se ve prolijo y con la misma identidad visual del Wrapped
  (Póster Impacto), sin romper el estilo del perfil.
- Abrirlo desde el perfil es exactamente la misma experiencia que hoy
  (mismas slides, navegación, compartir, cerrar).

## Non-goals

- No cambia nada de las slides, la navegación, las animaciones ni el compartir.
- No cambia la apertura automática: sigue siendo solo una vez, del 7 al 20/12.
- No se guarda una "foto" de los datos: el período ya está cerrado (1/3 al
  5/12), así que el Wrapped se sigue calculando igual y da lo mismo.
- No hay link público para compartir el Wrapped con gente sin cuenta (se
  comparte como hoy: las imágenes de las slides o mostrando el celular).
- No hay historial de ediciones anteriores (2025 no existe); sí queda pensado
  para que una edición 2027 se pueda sumar al lado.

## User stories

### US-1: Ver mi Wrapped desde el perfil

As a alumno con Wrapped, I want encontrarlo en mi perfil, so that pueda volver a
verlo o mostrarlo cuando quiera.

**Acceptance criteria:**

- WHILE el alumno es elegible para el Wrapped 2026 (8+ sesiones en el período)
  THE SYSTEM SHALL mostrar en la pestaña Perfil una tarjeta "Stability Wrapped
  2026", entre los datos del alumno (encabezado) y las secciones desplegables.
- WHEN el alumno toca la tarjeta THE SYSTEM SHALL abrir el Wrapped con la misma
  pantalla de carga, slides, navegación, compartir y cierre que hoy.
- WHEN el alumno cierra el Wrapped abierto desde el perfil THE SYSTEM SHALL
  volver al perfil, en el mismo lugar.
- IF el alumno no es elegible (menos de 8 sesiones o archivado) THEN THE SYSTEM
  SHALL no mostrar la tarjeta ni ningún hueco en su lugar.
- IF la consulta de disponibilidad falla THEN THE SYSTEM SHALL no mostrar la
  tarjeta y el resto del perfil SHALL funcionar normal.

### US-2: Disponible para siempre (después de la ventana)

As a alumno, I want que mi Wrapped siga disponible después del 20/12, so that no
lo pierda.

**Acceptance criteria:**

- WHEN la fecha en Córdoba es igual o posterior al 7/12/2026 THE SYSTEM SHALL
  permitir al alumno elegible abrir su Wrapped 2026 desde el perfil, sin fecha
  de vencimiento.
- WHILE la fecha es anterior al 7/12/2026 THE SYSTEM SHALL no mostrar la
  tarjeta ni dejar abrir el Wrapped (el servidor también lo bloquea).
- WHEN termina la ventana de lanzamiento (después del 20/12) THE SYSTEM SHALL
  dejar de abrirlo automáticamente y de mostrar la tarjeta del Inicio, pero SHALL
  mantener la del perfil.
- THE SYSTEM SHALL mostrar en el Wrapped siempre los mismos números, sin
  importar cuándo se abra (período fijo 1/3 al 5/12/2026).

### US-3: Tarjeta prolija y liviana

As a alumno, I want que la tarjeta se vea bien y no haga lento el perfil, so that
el perfil siga cómodo de usar.

**Acceptance criteria:**

- THE SYSTEM SHALL mostrar la tarjeta con la identidad del Wrapped (fondo oscuro
  con puntos, rojo #d62f2f, tipografía en mayúsculas) y que se vea bien en modo
  claro y oscuro y desde 320 px de ancho.
- THE SYSTEM SHALL mostrar en la tarjeta un dato del propio alumno como gancho
  (por ejemplo, las sesiones del año) solo si ya está disponible sin consultas
  extra.
- WHEN se abre el perfil THE SYSTEM SHALL no bajar el código de las slides
  hasta que el alumno toque la tarjeta, y SHALL hacer como máximo una consulta de
  estado por sesión de la app (la misma que ya usa el Inicio).
- WHILE la consulta de estado está en curso THE SYSTEM SHALL no mover el resto
  del perfil cuando aparezca la tarjeta (sin saltos visibles), o reservar su
  lugar.

## Constraints

- Hay que cambiar la base: hoy `get_wrapped_2026` y `get_wrapped_2026_status`
  devuelven "no disponible" para el alumno después del 20/12. Requiere una
  migración nueva (sin tocar la ya aplicada) siguiendo el procedimiento de
  `rendimiento-stability` (versionada, advisors, sin DML de prueba en producción).
- Reglas de rendimiento R1/R2/R17: el Wrapped sigue en su chunk diferido.
- La experiencia (`WrappedExperience`) se reutiliza tal cual; no se duplica.

## Open questions

- Ninguna bloqueante. Asumí estas tres cosas (decime si alguna no va):
  1. Va **para siempre** (no hasta una fecha como fin de enero).
  2. Va en la pestaña **Perfil**, arriba de las secciones (Personal, Médica,
     Entrenamiento).
  3. La tarjeta del **Inicio** desaparece al terminar la ventana (20/12); desde
     ahí solo queda en el perfil.

## Cambio 2026-12-07 (decidido por el usuario después de implementar)

- **Sin tarjeta en el Inicio.** Se saca la tarjeta del Wrapped del Inicio, también durante la ventana. Después de la primera apertura automática, la única forma de verlo es el Perfil. Esto reemplaza lo dicho en US-2 sobre "la tarjeta del Inicio".
- **"Visto" no cambia.** Queda marcado como visto solo si lo cerró con la X o llegó al final. Si cerró la app de golpe, se le vuelve a abrir solo la próxima vez.

### US-4: Puntito rojo en la pestaña Perfil

As a alumno que ya vio su Wrapped, I want una señal de dónde quedó guardado, so that sepa que lo encuentro en el Perfil.

**Acceptance criteria:**

- WHEN el alumno elegible ya vio su Wrapped (lo cerró o llegó al final) THE SYSTEM SHALL mostrar un puntito rojo en la pestaña Perfil de la barra de abajo, con el mismo estilo que el de Comunidad.
- WHEN el alumno entra al Perfil con el puntito prendido THE SYSTEM SHALL apagarlo y SHALL no volver a mostrarlo en ese dispositivo.
- IF el alumno no es elegible o todavía no vio el Wrapped THEN THE SYSTEM SHALL no mostrar el puntito.
- THE SYSTEM SHALL calcular el puntito sin requests extra (con el estado ya cargado o lo que recuerda el dispositivo).
