// Lógica de notify-new-plan, sin dependencias de Deno para poder probarla.

export interface Assignment {
  id: string;
  studentId: string;
  coachId: string;
  startDate: string; // YYYY-MM-DD
  status: string;
}

export interface Subscription {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface Payload {
  title: string;
  body: string;
  url: string;
}

export interface Deps {
  loadAssignments(ids: string[]): Promise<Assignment[]>;
  /** Marca como avisadas y devuelve solo las que nadie había avisado. */
  claim(ids: string[]): Promise<string[]>;
  loadSubscriptions(userIds: string[]): Promise<Subscription[]>;
  /** Rechaza con { statusCode } si el servicio push no acepta el envío. */
  send(subscription: Subscription, payload: Payload): Promise<unknown>;
  deleteSubscription(id: string): Promise<void>;
  now(): Date;
}

export class ForbiddenError extends Error {}

const MESSAGE = "Tenés cargado tu nuevo plan, ¡a darlo todo! 💪";
const TIME_ZONE = "America/Argentina/Cordoba";

export function buildBody(startDate: string, assignedAt: Date): string {
  // en-CA formatea como YYYY-MM-DD, igual que start_date.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(assignedAt);
  if (startDate === today) return `${MESSAGE} Arranca hoy.`;
  if (startDate < today) return `${MESSAGE} Ya podés empezarlo.`;
  const day = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  })
    .format(new Date(`${startDate}T12:00:00Z`))
    .replace(",", "");
  return `${MESSAGE} Arranca el ${day}.`;
}

export async function notifyAssignments(
  deps: Deps,
  callerId: string,
  assignmentIds: string[],
): Promise<{ sent: number }> {
  const found = await deps.loadAssignments(assignmentIds);
  if (found.some((a) => a.coachId !== callerId)) throw new ForbiddenError();

  const active = found.filter((a) => a.status === "active");
  if (active.length === 0) return { sent: 0 };
  const claimed = new Set(await deps.claim(active.map((a) => a.id)));
  const pending = active.filter((a) => claimed.has(a.id));
  if (pending.length === 0) return { sent: 0 };

  const subscriptions = await deps.loadSubscriptions(pending.map((a) => a.studentId));
  const now = deps.now();
  const sends = pending.flatMap((assignment) => {
    const payload = {
      title: "Stability",
      body: buildBody(assignment.startDate, now),
      url: "/entrenamiento",
    };
    return subscriptions
      .filter((s) => s.userId === assignment.studentId)
      .map(async (subscription) => {
        try {
          await deps.send(subscription, payload);
          return 1;
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            await deps.deleteSubscription(subscription.id);
          } else {
            console.error("push fallido", status, error);
          }
          return 0;
        }
      });
  });
  const results = await Promise.all(sends);
  return { sent: results.reduce<number>((total, n) => total + n, 0) };
}
