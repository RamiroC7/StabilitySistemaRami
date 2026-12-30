# Requirements: Aviso emergente de plan nuevo

**Status:** Draft
**Last updated:** 2026-12-30
**Ticket:** STAB-43

**Pendiente de reescribir:** el 2026-12-30 se pidió que sea una notificación push del teléfono. Lo de abajo describe la opción anterior (cartel dentro de la app) y no está aprobado. Se retoma después de STAB-48.

## Summary

El alumno ve un mensaje emergente cuando se le carga un plan nuevo.

## Estado actual

Ya existe en `main` (commit a5ccf29): un toast de 6 segundos en Inicio, una vez por asignación, solo para planes que arrancaron hace 7 días o menos. Lo visto se guarda en el teléfono (localStorage).

## Goals

- Que el alumno no se pierda el aviso.

## Non-goals

- Notificaciones push con la app cerrada.
- Cambiar la base de datos.

## User stories

### US-1: Aviso que se cierra a mano

Como alumno, quiero un cartel que quede hasta que lo cierre, para enterarme del plan nuevo.

**Criterios de aceptación:**

- WHEN el alumno abre Inicio y tiene una asignación nueva no vista THE SYSTEM SHALL mostrar una ventana emergente con "Tenés cargado tu nuevo plan, ¡a darlo todo! 💪" y el nombre del plan.
- WHILE el alumno no la cierre THE SYSTEM SHALL mantenerla visible.
- WHEN la cierra THE SYSTEM SHALL marcar esa asignación como vista y SHALL NOT volver a mostrarla en ese dispositivo.
- WHEN el coach edita o ajusta el plan actual THE SYSTEM SHALL NOT mostrar el aviso.
- IF el plan arrancó hace más de 7 días THEN THE SYSTEM SHALL NOT mostrarlo.

## Constraints

- "Visto" es por dispositivo: en otro teléfono, o tras borrar datos, puede volver a salir dentro de los 7 días.

## Open questions

1. ¿Alcanza el aviso actual (cerrar el ticket) o se cambia por la ventana de US-1?
