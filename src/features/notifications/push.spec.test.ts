// Pruebas escritas desde specs/aviso-plan-nuevo/requirements.md (C5, C11, C12).
import swSource from "../../../public/push-sw.js?raw";
import { afterEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
const eq = vi.fn(async () => ({ error: null }));
vi.mock("@/lib/supabase", () => ({
  supabase: { functions: { invoke }, from: () => ({ delete: () => ({ eq }) }) },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("cerrar sesión", () => {
  it("C5: borra el dispositivo y cancela la suscripción", async () => {
    const unsubscribe = vi.fn(async () => true);
    const subscription = { endpoint: "https://push.example/tel", unsubscribe };
    vi.stubGlobal("navigator", {
      serviceWorker: {
        getRegistration: async () => ({
          pushManager: { getSubscription: async () => subscription },
        }),
      },
    });
    const { disablePush } = await import("./push");
    await disablePush();
    expect(eq).toHaveBeenCalledWith("endpoint", subscription.endpoint);
    expect(unsubscribe).toHaveBeenCalled();
  });
});

describe("envío que falla", () => {
  it("C12: no rechaza, así la asignación del plan sigue siendo exitosa", async () => {
    invoke.mockRejectedValue(new Error("sin red"));
    const { notifyNewPlan } = await import("./push");
    await expect(notifyNewPlan(["a1"])).resolves.toBeUndefined();
    expect(invoke).toHaveBeenCalledWith("notify-new-plan", { body: { assignmentIds: ["a1"] } });
  });
});

describe("tocar la notificación", () => {
  it.each([
    ["sin la app abierta", false],
    ["con la app abierta", true],
  ])("C11: abre Inicio (%s)", async (_name, appOpen) => {
    const handlers: Record<string, (e: unknown) => void> = {};
    const client = {
      focus: vi.fn(async () => client),
      navigate: vi.fn(async () => client),
    };
    const openWindow = vi.fn(async () => undefined);
    const self = {
      addEventListener: (type: string, fn: (e: unknown) => void) => (handlers[type] = fn),
      clients: { matchAll: async () => (appOpen ? [client] : []), openWindow },
      registration: { showNotification: vi.fn() },
    };
    new Function("self", swSource)(self);

    let done: Promise<unknown> = Promise.resolve();
    handlers.notificationclick?.({
      notification: { close: vi.fn(), data: { url: "/entrenamiento" } },
      waitUntil: (p: Promise<unknown>) => (done = p),
    });
    await done;

    if (appOpen) {
      expect(client.navigate).toHaveBeenCalledWith("/entrenamiento");
      expect(client.focus).toHaveBeenCalled();
    } else {
      expect(openWindow).toHaveBeenCalledWith("/entrenamiento");
    }
  });
});
