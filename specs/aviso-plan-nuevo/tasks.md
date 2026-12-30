# Tasks: Notificación push de plan nuevo

**Status:** In progress
**Last updated:** 2026-12-30
**Design:** [design.md](./design.md)

## Regla para las pruebas

- Salen de los criterios de `requirements.md`, no del código.
- Se escriben antes de la implementación y se ve que fallan.
- Cada prueba nombra su criterio (por ejemplo, `C7`).
- Si una prueba falla, se corrige el código. Cambiar lo que la prueba espera exige cambiar antes la spec, con aprobación.

## Criterios

| Id | Criterio (requirements.md) | Cómo se prueba |
|---|---|---|
| C1 | La tarjeta "Activar avisos" se muestra sin respuesta al permiso y se puede descartar | e2e |
| C2 | "Activar" pide permiso y guarda el dispositivo | e2e |
| C3 | iPhone sin la app instalada: explica cómo agregarla | e2e |
| C4 | Permiso rechazado o sin soporte: la app sigue y no insiste | e2e |
| C5 | Al cerrar sesión no llegan más avisos a ese dispositivo | unitaria |
| C6 | Al asignar se envía el mensaje a todos los dispositivos del alumno | unitaria |
| C7 | Inicio hoy: "Arranca hoy" | unitaria |
| C8 | Inicio futuro: dice el día | unitaria |
| C9 | Inicio pasado: "Ya podés empezarlo" | unitaria |
| C10 | Editar, reprogramar o cancelar no envía nada | unitaria |
| C11 | Tocar la notificación abre Inicio | unitaria |
| C12 | Si el envío falla, el plan queda asignado | unitaria |
| C13 | Un dispositivo que ya no existe se borra | unitaria |
| C14 | Quien no activó sigue viendo el aviso dentro de la app | e2e |

## Tareas

- [x] 1. Interfaces vacías de cada pieza, para que las pruebas compilen.
- [x] 2. Pruebas unitarias C5 a C13, a partir de la tabla. Deben fallar.
- [x] 3. Pruebas e2e C1 a C4 y C14. C1 a C4 deben fallar; C14 ya pasa porque el aviso existe.
- [x] 4. Migración: `push_subscriptions` con RLS e índice, y `notified_at`. Con rollback; se aplica solo con confirmación. (C2, C6)
- [x] 5. Edge Function `notify-new-plan`: texto, autorización, envío y limpieza. (C6 a C9, C13)
- [x] 6. Service worker `push-sw.js`, `importScripts` y cabecera de cache. (C11)
- [x] 7. Tarjeta "Activar avisos" y borrado del dispositivo al cerrar sesión. (C1 a C5)
- [x] 8. Llamada desde `assignPlanToStudents`, sin bloquear. (C6, C10, C12)
- [ ] 9. Claves VAPID, secreto y publicación de la función, con confirmación.
- [ ] 10. Verificación completa, revisión de permisos por rol, advisors y prueba en un teléfono real.
