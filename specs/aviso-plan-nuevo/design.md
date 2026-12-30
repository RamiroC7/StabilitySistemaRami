# Design: Notificación push de plan nuevo

**Status:** Approved
**Last updated:** 2026-12-30
**Requirements:** [requirements.md](./requirements.md)

## Overview

Web Push estándar. El alumno activa los avisos y su dispositivo queda guardado en la base; al asignar un plan, la app del coach llama a una Edge Function de Supabase que envía la notificación.

## Architecture

```mermaid
graph LR
    A[App del alumno] -- guarda dispositivo --> D[(push_subscriptions)]
    C[App del coach] -- 1. inserta asignación --> T[(training_plan_assignments)]
    C -- 2. invoca --> F[Edge Function notify-new-plan]
    F -- lee --> T
    F -- lee --> D
    F -- Web Push --> P[Servicio del navegador] --> S[Service worker] --> N[Notificación]
```

1. **Tarjeta "Activar avisos"** en `TrainingHome`, cargada con `lazy()`.
2. **Service worker**: `public/push-sw.js` (eventos `push` y `notificationclick`), sumado con `workbox.importScripts`; sin cache larga en `vercel.json`.
3. **Edge Function `notify-new-plan`**, con `npm:web-push`.
4. **Disparo**: `assignPlanToStudents`, el único lugar que crea asignaciones. Editar un plan actualiza la asignación y no pasa por ahí.
5. **Cierre de sesión**: borra el dispositivo y cancela la suscripción antes de `signOut`.

## Data model

```sql
push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,  -- con índice
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
)
-- RLS: cada usuario solo lee, crea y borra lo suyo, con (select auth.uid())

training_plan_assignments + notified_at timestamptz  -- evita avisar dos veces
```

## Interfaces / contracts

### `notify-new-plan`

- **Input:** `{ assignmentIds: string[] }` y el token del coach.
- **Autorización:** solo asignaciones cuyo `coach_id` es quien llama.
- **Output:** `{ sent: number }`.
- **Errores:** 401/403 sin permiso. Un dispositivo que responde 404/410 se borra; otros fallos se registran y no cortan los demás envíos.

### Texto

Título "Stability". Cuerpo: "Tenés cargado tu nuevo plan, ¡a darlo todo! 💪" más, según la fecha en hora de Argentina:
- inicio = hoy: "Arranca hoy."
- inicio futuro: "Arranca el lunes 4 de enero."
- inicio pasado: "Ya podés empezarlo."

## Key flows

- **Activar:** toca "Activar" → permiso → suscripción → guardar. En iPhone sin la app instalada se muestran los pasos para agregarla.
- **Dispositivo compartido:** antes de suscribir se cancela la suscripción previa del navegador, así el usuario anterior no recibe avisos ajenos.
- **Volver a entrar** con el permiso ya dado: se vuelve a suscribir sin preguntar.
- **Asignar:** la llamada a la función no se espera ni bloquea; si falla, el plan queda asignado.

## Trade-offs and alternatives considered

| Opción | Pros | Contras | ¿Elegida? |
|---|---|---|---|
| La app del coach llama a la función | Simple, sin extensiones ni secretos en la base | Si se cierra la pestaña al instante, o se asigna por otra vía, no sale | Sí |
| Trigger en la base con `pg_net` | Cubre cualquier vía | Extensión y secreto compartido nuevos | No |
| Función en Vercel | Mismo deploy que la app | Necesita la clave de servicio en Vercel | No |
| Firebase u OneSignal | Panel de envíos | Dependencia externa y datos afuera | No |

## Requirement traceability

- US-1: piezas 1 y 5, y los flujos de activar y dispositivo compartido.
- US-2: piezas 2 a 4, "Texto" y los errores de la función. El aviso dentro de la app no se toca.

## Pruebas

Unitarias del texto y del estado de la tarjeta; e2e de la tarjeta con las APIs del navegador simuladas. La entrega real solo se puede probar en un teléfono.

## Open questions / risks

- La migración y la función van a la base y al proyecto reales.
- Claves VAPID: la pública va en el código; la privada, como secreto de la función.
- En los planes asignados desde la biblioteca la fecha de inicio es la del plan, que puede ser pasada.
