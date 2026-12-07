import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Entorno "node": localStorage mínimo en memoria.
const mem = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
});

vi.mock("@/lib/supabase", () => ({ supabase: { rpc: vi.fn() } }));
vi.mock("./statusApi", async (orig) => {
  const real = await orig<typeof import("./statusApi")>();
  return { ...real, fetchWrappedStatus: vi.fn() };
});

import { parseStatus, fetchWrappedStatus } from "./statusApi";
import { isReleased, isWithinWindow } from "./config";
import { useWrappedStore, wasEligibleOnDevice } from "./wrappedStore";

// 12:00 en Córdoba (UTC-3) de cada día.
const at = (ymd: string) => new Date(`${ymd}T15:00:00Z`);

describe("parseStatus: featured", () => {
  it("usa featured del servidor", () => {
    expect(parseStatus({ eligible: true, available: true, featured: false, seen: true, sessions: 9 }).featured).toBe(false);
  });
  it("sin featured (servidor sin migrar) cae en available", () => {
    expect(parseStatus({ eligible: true, available: true }).featured).toBe(true);
    expect(parseStatus({ eligible: true, available: false }).featured).toBe(false);
    expect(parseStatus(null).featured).toBe(false);
  });
});

describe("isReleased", () => {
  it("antes del 8/12 no (el 7/12 solo lo ve el coach)", () => expect(isReleased(at("2026-12-07"))).toBe(false));
  it("desde el 8/12 sí", () => expect(isReleased(at("2026-12-08"))).toBe(true));
  it("después de la ventana sigue disponible", () => {
    expect(isReleased(at("2027-01-10"))).toBe(true);
    expect(isWithinWindow(at("2027-01-10"))).toBe(false);
  });
});

describe("wrappedStore.loadStatus", () => {
  const fetchMock = vi.mocked(fetchWrappedStatus);
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    useWrappedStore.setState({ userId: null, status: null, loading: false, checked: false, autoOpened: false, open: false });
  });
  afterEach(() => vi.useRealTimers());

  it("antes del lanzamiento no hace ninguna request", async () => {
    vi.useFakeTimers({ now: at("2026-12-05"), toFake: ["Date"] });
    await useWrappedStore.getState().loadStatus("u1");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(useWrappedStore.getState().checked).toBe(true);
  });

  it("después de la ventana consulta una sola vez y recuerda la elegibilidad", async () => {
    vi.useFakeTimers({ now: at("2027-01-10"), toFake: ["Date"] });
    fetchMock.mockResolvedValue({ eligible: true, available: true, featured: false, seen: true, sessions: 30 });
    await Promise.all([useWrappedStore.getState().loadStatus("u1"), useWrappedStore.getState().loadStatus("u1")]);
    await useWrappedStore.getState().loadStatus("u1");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(wasEligibleOnDevice("u1")).toBe(true);
  });

  it("si deja de ser elegible lo olvida", async () => {
    vi.useFakeTimers({ now: at("2027-01-10"), toFake: ["Date"] });
    localStorage.setItem("stability-wrapped-2026-eligible:u1", "1");
    fetchMock.mockResolvedValue({ eligible: false, available: true, featured: false, seen: false, sessions: 3 });
    await useWrappedStore.getState().loadStatus("u1");
    expect(wasEligibleOnDevice("u1")).toBe(false);
  });
});

describe("puntito del Perfil", () => {
  beforeEach(() => {
    localStorage.clear();
    useWrappedStore.setState({ userId: "u1", status: null, loading: false, checked: true, autoOpened: false, open: false, profileDotCleared: false });
  });

  it("markProfileVisited lo apaga para siempre en el dispositivo", async () => {
    const { wasProfileVisited } = await import("./wrappedStore");
    expect(wasProfileVisited("u1")).toBe(false);
    useWrappedStore.getState().markProfileVisited("u1");
    expect(wasProfileVisited("u1")).toBe(true);
    expect(useWrappedStore.getState().profileDotCleared).toBe(true);
  });

  it("otro usuario en el mismo dispositivo no hereda el apagado", async () => {
    const { wasProfileVisited } = await import("./wrappedStore");
    useWrappedStore.getState().markProfileVisited("u1");
    expect(wasProfileVisited("u2")).toBe(false);
  });
});
