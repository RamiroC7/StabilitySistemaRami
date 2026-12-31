import { beforeEach, describe, expect, it, vi } from "vitest";

const insert = vi.fn(() => ({ select: async () => ({ error: null }) }));
const upload = vi.fn();

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
    from: () => ({ insert }),
  },
}));
vi.mock("@/lib/supabase-storage", () => ({ uploadProfileImage: upload }));

const data = {
  phone: "3511234567",
  birthDate: "2000-01-01",
  gender: "other" as const,
  height: 170,
  weight: 70,
  activityLevel: "active" as const,
  primaryGoal: "health" as const,
  trainingExperience: "none" as const,
  sports: "Gym",
};

describe("completeStudentProfile: foto obligatoria", () => {
  beforeEach(async () => {
    insert.mockClear();
    upload.mockReset();
    const { useAuthStore } = await import("./authStore");
    useAuthStore.setState({
      professor: {
        id: "u1",
        email: "a@example.test",
        firstName: "A",
        lastName: "B",
        role: "student",
        createdAt: "2026-01-01",
        hasCompletedProfile: false,
      },
    });
  });

  it("sin foto no crea el perfil", async () => {
    const { useAuthStore } = await import("./authStore");
    await expect(useAuthStore.getState().completeStudentProfile(data)).rejects.toThrow(/obligatoria/);
    expect(insert).not.toHaveBeenCalled();
  }, 30_000);

  it("si la subida falla no crea el perfil", async () => {
    upload.mockRejectedValue(new Error("sin red"));
    const { useAuthStore } = await import("./authStore");
    const profileImage = new File(["x"], "a.png", { type: "image/png" });
    await expect(
      useAuthStore.getState().completeStudentProfile({ ...data, profileImage }),
    ).rejects.toThrow("sin red");
    expect(insert).not.toHaveBeenCalled();
  });

  it("con foto guarda la URL", async () => {
    upload.mockResolvedValue("https://x/a.webp");
    const { useAuthStore } = await import("./authStore");
    const profileImage = new File(["x"], "a.png", { type: "image/png" });
    await useAuthStore.getState().completeStudentProfile({ ...data, profileImage });
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ profile_image_url: "https://x/a.webp" }),
    );
  });
});
