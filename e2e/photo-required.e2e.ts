import { test, expect, type Page } from "@playwright/test";
import { mockSupabase, seedSession } from "./helpers";

// STAB-48: ningún alumno queda sin foto de perfil.

async function mockStudentWithoutPhoto(page: Page) {
  await mockSupabase(page);
  await page.route("**/rest/v1/student_profiles?*", (route) =>
    route.fulfill({ status: 200, json: [{ profile_image_url: null }] }),
  );
}

test("registro: sin foto no se avanza del primer paso", async ({ page }) => {
  await mockSupabase(page);
  await seedSession(page, "student", { profileImage: null, hasCompletedProfile: false });
  await page.goto("/register/complete-profile");

  await page.getByPlaceholder("+54 9 11 1234-5678").fill("3511234567");
  await page.getByRole("button", { name: /siguiente|continuar/i }).click();

  await expect(page.getByText("La foto de perfil es obligatoria")).toBeVisible();
  await expect(page.getByText("Paso 3 de 5")).toBeVisible();
});

test("alumno ya registrado sin foto: se le pide y puede cerrar sesión", async ({ page }) => {
  await mockStudentWithoutPhoto(page);
  await seedSession(page, "student", { profileImage: null });
  await page.goto("/entrenamiento");

  await expect(page).toHaveURL(/\/register\/foto$/);
  await expect(page.getByRole("heading", { name: "Subí tu foto" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
});

test("con un entrenamiento en curso no se interrumpe", async ({ page }) => {
  await mockStudentWithoutPhoto(page);
  await seedSession(page, "student", { profileImage: null });
  await page.addInitScript(() => {
    localStorage.setItem(
      "training-storage",
      JSON.stringify({
        state: {
          currentDay: { id: "d1", name: "Día 1", exercises: [] },
          pendingDayId: "d1",
          currentExerciseIndex: 0,
          currentDayNumber: 1,
          lastActivityTimestamp: Date.now(),
        },
        version: 0,
      }),
    );
  });
  await page.goto("/entrenamiento/progreso");

  await expect(page.getByRole("heading", { name: "Tu Evolución" })).toBeVisible();
  await expect(page).toHaveURL(/\/entrenamiento\/progreso$/);
});
