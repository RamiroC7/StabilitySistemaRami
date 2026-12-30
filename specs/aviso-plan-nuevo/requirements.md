# Requirements: Notificación push de plan nuevo

**Status:** Approved
**Last updated:** 2026-12-30
**Ticket:** STAB-43

## Summary

Cuando el coach le asigna un plan nuevo a un alumno, el teléfono del alumno recibe una notificación, aunque la app esté cerrada.

## Estado actual

En `main` hay un aviso de 6 segundos dentro de la app (commit a5ccf29). No hay notificaciones push.

## Goals

- Que el alumno se entere del plan nuevo sin tener que abrir la app.

## Non-goals

- Otros avisos (vencimientos, mensajes, ranking).
- Notificaciones para coaches.
- Elegir horario o editar el texto desde la app.

## User stories

### US-1: Activar las notificaciones

Como alumno, quiero activar los avisos, para enterarme cuando tengo plan nuevo.

**Criterios de aceptación:**

- WHILE el alumno no respondió el permiso THE SYSTEM SHALL mostrar en Inicio una tarjeta "Activar avisos", que se puede descartar.
- WHEN el alumno toca "Activar" THE SYSTEM SHALL pedir el permiso del teléfono y, si lo acepta, guardar ese dispositivo.
- IF es un iPhone sin la app agregada a la pantalla de inicio THEN THE SYSTEM SHALL explicar cómo agregarla.
- IF el permiso se rechaza o el dispositivo no lo soporta THEN THE SYSTEM SHALL seguir funcionando y SHALL NOT insistir.
- WHEN el alumno cierra sesión THE SYSTEM SHALL dejar de enviar avisos a ese dispositivo.

### US-2: Recibir el aviso

**Criterios de aceptación:**

- WHEN el coach asigna un plan a un alumno THE SYSTEM SHALL enviar en ese momento "Tenés cargado tu nuevo plan, ¡a darlo todo! 💪" a todos sus dispositivos activados, con el día en que arranca.
- IF el plan arranca el mismo día en que se asigna THEN THE SYSTEM SHALL decir "Arranca hoy".
- IF la fecha de inicio es anterior al día de la asignación THEN THE SYSTEM SHALL decir "Ya podés empezarlo".
- WHEN el coach edita, reprograma o cancela una asignación THE SYSTEM SHALL NOT enviar nada.
- WHEN el alumno toca la notificación THE SYSTEM SHALL abrir la app en Inicio.
- IF el envío falla THEN THE SYSTEM SHALL asignar el plan igual.
- IF un dispositivo ya no existe THEN THE SYSTEM SHALL borrarlo.
- THE SYSTEM SHALL mantener el aviso dentro de la app para quien no activó las notificaciones.

## Constraints

- Requiere cambios en la base (dispositivos suscriptos, con RLS) y envío desde el servidor.
- Requiere un par de claves VAPID; la privada se carga como secreto, nunca en el repo.
- En iPhone solo funciona con iOS 16.4 o superior y la app en la pantalla de inicio.
- Reglas de rendimiento del proyecto (R26, R27, R29).

## Open questions

Ninguna.
