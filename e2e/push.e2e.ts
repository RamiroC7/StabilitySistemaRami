// Pruebas escritas desde specs/aviso-plan-nuevo/requirements.md (C1 a C4 y C14).
import { test, expect, type Page } from "@playwright/test";
import { mockSupabase, seedSession } from "./helpers";

/** Simula las APIs de notificaciones del navegador. */
async function fakePush(page: Page, answer: "granted" | "denied") {
  await page.addInitScript((answer) => {
    let permission = "default";
    let current: unknown = null;
    const pushManager = {
      getSubscription: async () => current,
      subscribe: async () => {
        current = {
          endpoint: "https://push.example/e2e",
          toJSON: () => ({ endpoint: "https://push.example/e2e", keys: { p256dh: "k", auth: "a" } }),
          unsubscribe: async () => true,
        };
        return current;
      },
    };
    Object.defineProperty(window, "Notification", {
      configurable: true,
      value: {
        get permission() {
          return permission;
        },
        requestPermission: async () => (permission = answer),
      },
    });
    Object.defineProperty(window, "PushManager", { configurable: true, value: class {} });
    const registration = { pushManager, update: async () => {} };
    Object.defineProperty(navigator.serviceWorker, "ready", { get: async () => registration });
    navigator.serviceWorker.getRegistration = (async () => registration) as never;
  }, answer);
}

async function home(page: Page) {
  await mockSupabase(page);
  await seedSession(page, "student");
  await page.goto("/entrenamiento");
}

const card = (page: Page) => page.getByRole("region", { name: "Activar avisos" });

test.use({ serviceWorkers: "block" });

test("C1: la tarjeta aparece sin respuesta al permiso y se puede descartar", async ({ page }) => {
  await fakePush(page, "granted");
  await home(page);
  await expect(card(page)).toBeVisible();
  await card(page).getByRole("button", { name: "Ahora no" }).click();
  await expect(card(page)).toBeHidden();
  await page.reload();
  await expect(page.getByLabel("Progreso", { exact: true })).toBeVisible();
  await expect(card(page)).toBeHidden();
});

test("C2: Activar pide permiso y guarda el dispositivo", async ({ page }) => {
  await fakePush(page, "granted");
  const saved: unknown[] = [];
  await home(page);
  await page.route("**/rest/v1/push_subscriptions*", (route) => {
    if (route.request().method() === "POST") saved.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, json: [] });
  });
  await card(page).getByRole("button", { name: "Activar" }).click();
  await expect.poll(() => saved.length).toBe(1);
  expect(JSON.stringify(saved[0])).toContain("https://push.example/e2e");
  await expect(card(page)).toBeHidden();
});

test.describe("iPhone sin la app instalada", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  });
  test("C3: explica cómo agregarla a la pantalla de inicio", async ({ page }) => {
    await home(page);
    await expect(card(page)).toContainText("pantalla de inicio");
  });
});

test("C4: si rechaza el permiso, la app sigue y no insiste", async ({ page }) => {
  await fakePush(page, "denied");
  await home(page);
  await card(page).getByRole("button", { name: "Activar" }).click();
  await expect(card(page)).toBeHidden();
  await expect(page.getByLabel("Progreso", { exact: true })).toBeVisible();
});

test("C14: quien no activó sigue viendo el aviso dentro de la app", async ({ page }) => {
  await fakePush(page, "denied");
  await mockSupabase(page);
  const d = new Date();
  const iso = (offset: number) =>
    new Date(d.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
  await page.route("**/rest/v1/training_plan_assignments*", (route) =>
    route.fulfill({
      status: 200,
      json: {
        id: "as1",
        plan_id: "p1",
        student_id: "00000000-0000-4000-8000-000000000001",
        start_date: iso(0),
        end_date: iso(30),
        status: "active",
        current_day_number: 1,
        completed_days: 0,
        training_plans: { title: "Fuerza", total_days: 1, days_per_week: 1, training_plan_days: [{ id: "d1", day_number: 1, day_name: "Día 1", training_plan_exercises: [] }] },
      },
    }),
  );
  await seedSession(page, "student");
  await page.goto("/entrenamiento");
  await expect(page.getByText("Tenés cargado tu nuevo plan")).toBeVisible();
});
