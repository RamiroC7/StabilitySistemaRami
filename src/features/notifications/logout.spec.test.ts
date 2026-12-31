// Escrita desde specs/aviso-plan-nuevo/requirements.md (C5).
import { describe, expect, it, vi } from "vitest";

const calls: string[] = [];
vi.mock("@/lib/supabase", () => ({
  supabase: { auth: { signOut: async () => void calls.push("signOut") } },
}));
vi.mock("@/features/notifications/push", () => ({
  disablePush: async () => void calls.push("disablePush"),
}));

describe("cerrar sesión", () => {
  it("C5: deja de avisar a este dispositivo mientras todavía hay sesión", async () => {
    const { useAuthStore } = await import("@/features/auth/store/authStore");
    await useAuthStore.getState().logout();
    await vi.waitFor(() => expect(calls).toEqual(["disablePush", "signOut"]));
  }, 30_000);
});
