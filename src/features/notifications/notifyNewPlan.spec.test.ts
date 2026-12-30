// Pruebas escritas desde specs/aviso-plan-nuevo/requirements.md (criterios C6 a C10, C13).
import { describe, expect, it, vi } from "vitest";
import {
  ForbiddenError,
  buildBody,
  notifyAssignments,
  type Assignment,
  type Deps,
  type Subscription,
} from "../../../supabase/functions/notify-new-plan/logic";

const MESSAGE = "Tenés cargado tu nuevo plan, ¡a darlo todo! 💪";
// 30/12/2026 a las 15:00 en Argentina.
const NOW = new Date("2026-12-30T18:00:00Z");

const assignment = (extra: Partial<Assignment> = {}): Assignment => ({
  id: "a1",
  studentId: "s1",
  coachId: "coach",
  startDate: "2026-12-30",
  status: "active",
  ...extra,
});
const sub = (id: string, userId = "s1"): Subscription => ({
  id,
  userId,
  endpoint: `https://push.example/${id}`,
  p256dh: "k",
  auth: "a",
});

function fakeDeps(assignments: Assignment[], subs: Subscription[]) {
  const notified = new Set<string>();
  return {
    loadAssignments: vi.fn(async (ids: string[]) => assignments.filter((a) => ids.includes(a.id))),
    claim: vi.fn(async (ids: string[]) => {
      const fresh = ids.filter((id) => !notified.has(id));
      fresh.forEach((id) => notified.add(id));
      return fresh;
    }),
    loadSubscriptions: vi.fn(async (users: string[]) => subs.filter((s) => users.includes(s.userId))),
    send: vi.fn<Deps["send"]>(async () => undefined),
    deleteSubscription: vi.fn(async () => undefined),
    now: () => NOW,
  };
}

describe("texto del aviso", () => {
  it("C7: si arranca el día que se asigna, dice que arranca hoy", () => {
    expect(buildBody("2026-12-30", NOW)).toBe(`${MESSAGE} Arranca hoy.`);
  });

  it("C7: 'hoy' es el día de Argentina, no el de UTC", () => {
    const nightInArgentina = new Date("2026-12-31T01:30:00Z"); // 30/12 22:30
    expect(buildBody("2026-12-30", nightInArgentina)).toBe(`${MESSAGE} Arranca hoy.`);
  });

  it("C8: si arranca más adelante, dice el día", () => {
    expect(buildBody("2027-01-04", NOW)).toBe(`${MESSAGE} Arranca el lunes 4 de enero.`);
  });

  it("C9: si la fecha ya pasó, dice que ya puede empezarlo", () => {
    expect(buildBody("2026-12-01", NOW)).toBe(`${MESSAGE} Ya podés empezarlo.`);
  });
});

describe("envío", () => {
  it("C6: avisa a todos los dispositivos del alumno y a nadie más, abriendo Inicio", async () => {
    const deps = fakeDeps([assignment()], [sub("tel"), sub("tablet"), sub("ajeno", "s2")]);
    await expect(notifyAssignments(deps, "coach", ["a1"])).resolves.toEqual({ sent: 2 });
    expect(deps.send.mock.calls.map(([s]) => s.id).sort()).toEqual(["tablet", "tel"]);
    expect(deps.send.mock.calls[0][1]).toEqual({
      title: "Stability",
      body: `${MESSAGE} Arranca hoy.`,
      url: "/entrenamiento",
    });
  });

  it("C6: un coach no puede disparar avisos de asignaciones ajenas", async () => {
    const deps = fakeDeps([assignment({ coachId: "otro" })], [sub("tel")]);
    await expect(notifyAssignments(deps, "coach", ["a1"])).rejects.toBeInstanceOf(ForbiddenError);
    expect(deps.send).not.toHaveBeenCalled();
  });

  it("C10: una asignación ya avisada (editada o reprogramada) no avisa de nuevo", async () => {
    const deps = fakeDeps([assignment()], [sub("tel")]);
    await notifyAssignments(deps, "coach", ["a1"]);
    await expect(notifyAssignments(deps, "coach", ["a1"])).resolves.toEqual({ sent: 0 });
    expect(deps.send).toHaveBeenCalledTimes(1);
  });

  it("C10: una asignación cancelada no avisa", async () => {
    const deps = fakeDeps([assignment({ status: "cancelled" })], [sub("tel")]);
    await expect(notifyAssignments(deps, "coach", ["a1"])).resolves.toEqual({ sent: 0 });
    expect(deps.send).not.toHaveBeenCalled();
  });

  it.each([404, 410])("C13: un dispositivo que ya no existe (%i) se borra", async (statusCode) => {
    const deps = fakeDeps([assignment()], [sub("viejo"), sub("tel")]);
    deps.send.mockImplementation(async (s) => {
      if (s.id === "viejo") throw Object.assign(new Error("gone"), { statusCode });
    });
    await expect(notifyAssignments(deps, "coach", ["a1"])).resolves.toEqual({ sent: 1 });
    expect(deps.deleteSubscription).toHaveBeenCalledExactlyOnceWith("viejo");
  });

  it("C13: otro error no borra el dispositivo ni corta los demás envíos", async () => {
    const deps = fakeDeps([assignment()], [sub("falla"), sub("tel")]);
    deps.send.mockImplementation(async (s) => {
      if (s.id === "falla") throw Object.assign(new Error("500"), { statusCode: 500 });
    });
    await expect(notifyAssignments(deps, "coach", ["a1"])).resolves.toEqual({ sent: 1 });
    expect(deps.deleteSubscription).not.toHaveBeenCalled();
  });
});
