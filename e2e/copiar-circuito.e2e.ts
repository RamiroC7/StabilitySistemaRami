import { test, expect, type Page } from "@playwright/test";
import { mockSupabase, seedSession } from "./helpers";

// Copiar y pegar circuitos en el planificador (specs/copiar-circuito).
// El planificador es una pantalla de escritorio.
test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

const PLAN_1 = "aaaaaaaa-0000-4000-8000-000000000001";
const PLAN_2 = "aaaaaaaa-0000-4000-8000-000000000002";

function dbExercise(id: string, name: string, order: number, circuit: string | null = null) {
  return {
    id,
    stage_id: null,
    stage_name: "Fuerza",
    exercise_name: name,
    video_url: null,
    series: 4,
    reps: "10",
    carga: "20kg",
    pause: "45",
    notes: `Nota ${name}`,
    display_order: order,
    write_weight: true,
    cardio_duration_min: null,
    circuit_group: circuit,
  };
}

const dbDay = (planId: string, n: number, exercises: ReturnType<typeof dbExercise>[]) => ({
  id: `${planId.slice(0, -4)}d${n}${planId.slice(-2)}`,
  plan_id: planId,
  day_number: n,
  day_name: `Día ${n}`,
  display_order: n - 1,
  training_plan_exercises: exercises,
});

const PLANS: Record<string, ReturnType<typeof dbDay>[]> = {
  [PLAN_1]: [
    dbDay(PLAN_1, 1, [
      dbExercise("e1", "Sentadilla", 0, "A"),
      dbExercise("e2", "Remo", 1, "A"),
      dbExercise("e3", "Plancha", 2),
    ]),
    dbDay(PLAN_1, 2, [dbExercise("e4", "Press", 0)]),
  ],
  [PLAN_2]: [
    dbDay(PLAN_2, 1, [dbExercise("f1", "Zancadas", 0, "A"), dbExercise("f2", "Curl", 1, "A")]),
  ],
};

type Row = Record<string, unknown>;

/** Supabase de mentira con dos planes guardados. Devuelve los ejercicios que se insertan al guardar. */
async function setup(page: Page): Promise<{ inserted: Row[]; updated: Row[] }> {
  const saved = { inserted: [] as Row[], updated: [] as Row[] };
  await mockSupabase(page);
  await seedSession(page, "coach");
  await page.route("**/rest/v1/training_plans*", (route) => {
    const planId = new URL(route.request().url()).searchParams.get("id")?.replace("eq.", "") ?? "";
    if (route.request().method() !== "GET" || !PLANS[planId]) return route.fulfill({ status: 200, json: [] });
    return route.fulfill({
      status: 200,
      json: {
        id: planId,
        title: planId === PLAN_1 ? "Plan uno" : "Plan dos",
        start_date: "2026-01-05",
        end_date: "2026-02-01",
        training_plan_days: PLANS[planId],
        training_plan_assignments: [{ count: 0 }],
      },
    });
  });
  await page.route("**/rest/v1/training_plan_days*", (route) => {
    const planId = new URL(route.request().url()).searchParams.get("plan_id")?.replace("eq.", "") ?? "";
    return route.fulfill({ status: 200, json: (PLANS[planId] ?? []).map(({ id }) => ({ id })) });
  });
  await page.route("**/rest/v1/training_plan_exercises*", (route) => {
    const req = route.request();
    if (req.method() === "POST") {
      const isUpsert = (req.headers()["prefer"] ?? "").includes("merge-duplicates");
      (isUpsert ? saved.updated : saved.inserted).push(...(req.postDataJSON() as Row[]));
      return route.fulfill({ status: 201, body: "" });
    }
    const all = Object.values(PLANS).flat().flatMap((d) => d.training_plan_exercises.map((e) => ({ id: e.id, day_id: d.id })));
    const days = new URL(req.url()).searchParams.get("day_id") ?? "";
    return route.fulfill({ status: 200, json: all.filter((e) => days.includes(e.day_id)) });
  });
  return saved;
}

const editUrl = (planId: string) => `/planificador?planId=${planId}&mode=edit`;
const day = (page: Page, n: number) => page.getByRole("button", { name: `Día ${n}`, exact: true });

/** Nombres de los ejercicios del día, de arriba a abajo. */
const names = (page: Page) =>
  page.getByPlaceholder(/ejercicio/i).evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value));

test("deshacer en un plan guardado no trae los ejercicios del borrador", async ({ page }) => {
  await setup(page);
  await page.goto(editUrl(PLAN_1));
  await expect.poll(() => names(page)).toEqual(["Sentadilla", "Remo", "Plancha"]);

  await page.getByRole("button", { name: /Agregar.*Ejercicio/i }).click();
  await expect.poll(() => names(page)).toHaveLength(4);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => names(page)).toEqual(["Sentadilla", "Remo", "Plancha"]);
  await expect(page.getByRole("button", { name: "Deshacer" })).toBeDisabled();
});

test("pega en otro día, en un solo paso de Deshacer, y elige otra letra si está ocupada", async ({ page }) => {
  await setup(page);
  await page.goto(editUrl(PLAN_1));
  const paste = page.getByRole("button", { name: "Pegar Circuito" });
  await expect.poll(() => names(page)).toHaveLength(3);
  await expect(paste).toBeDisabled();

  await page.getByRole("button", { name: "Copiar circuito A" }).click();
  await expect(page.getByText(/^Circuito A copiado/)).toBeVisible();

  await day(page, 2).click();
  await expect.poll(() => names(page)).toEqual(["Press"]);
  await paste.click();
  await expect(page.getByText("Circuito pegado como A")).toBeVisible();
  await expect.poll(() => names(page)).toEqual(["Press", "Sentadilla", "Remo"]);
  await paste.click();
  await expect(page.getByText("Circuito pegado como B")).toBeVisible();
  await expect.poll(() => names(page)).toEqual(["Press", "Sentadilla", "Remo", "Sentadilla", "Remo"]);
  await expect(page.getByRole("button", { name: "Copiar circuito B" })).toBeInViewport();

  await page.getByRole("button", { name: "Deshacer" }).click();
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => names(page)).toEqual(["Press"]);
  await day(page, 1).click();
  await expect.poll(() => names(page)).toEqual(["Sentadilla", "Remo", "Plancha"]);
});

test("copia en un plan guardado, pega en otro y guarda los datos completos", async ({ page }) => {
  const saved = await setup(page);
  await page.goto(editUrl(PLAN_1));
  await page.getByRole("button", { name: "Copiar circuito A" }).click();

  // Otra carga de página: el planificador se monta de cero, como al recargar.
  await page.goto(editUrl(PLAN_2));
  await expect.poll(() => names(page)).toEqual(["Zancadas", "Curl"]);
  // Con teclado: los botones no dependen del mouse.
  await page.getByRole("button", { name: "Pegar Circuito" }).press("Enter");
  await expect.poll(() => names(page)).toEqual(["Zancadas", "Curl", "Sentadilla", "Remo"]);

  await page.getByRole("button", { name: "Actualizar Plan" }).click();
  await page.locator('form button[type="submit"]').click();
  await expect.poll(() => saved.inserted.length).toBe(2);
  const row = (name: string, order: number) => ({
    exercise_name: name, display_order: order, circuit_group: "B", series: 4, reps: "10",
    carga: "20kg", pause: "45", notes: `Nota ${name}`, stage_name: "Fuerza", write_weight: true,
  });
  expect(saved.inserted).toMatchObject([row("Sentadilla", 2), row("Remo", 3)]);
  expect(saved.updated).toMatchObject([{ id: "f1", display_order: 0 }, { id: "f2", display_order: 1 }]);
});

test("plan nuevo: reemplaza la fila vacía, sirve entre pestañas y se borra al cerrar sesión", async ({ page }) => {
  await setup(page);
  await page.goto(editUrl(PLAN_1));
  await page.getByRole("button", { name: "Copiar circuito A" }).click();

  await page.goto("/planificador");
  await expect.poll(() => names(page)).toEqual([""]);
  await page.getByRole("button", { name: "Pegar Circuito" }).click();
  await expect.poll(() => names(page)).toEqual(["Sentadilla", "Remo"]);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => names(page)).toEqual([""]);

  await page.getByTitle("Nueva pestaña").click();
  await page.getByRole("button", { name: "Pegar Circuito" }).click();
  await expect.poll(() => names(page)).toEqual(["Sentadilla", "Remo"]);

  const stored = () => page.evaluate(() => localStorage.getItem("planner_circuit_clipboard"));
  expect(await stored()).toContain("Sentadilla");
  await page.getByRole("button", { name: /cerrar sesión/i }).first().click();
  await page.getByRole("button", { name: /cerrar sesión/i }).last().click(); // confirmación
  await expect(page).toHaveURL(/login/);
  expect(await stored()).toBeNull();
});

test("si la sesión se cerró sola, lo copiado se borra al abrir la app", async ({ page }) => {
  await mockSupabase(page);
  await page.goto("/login");
  await page.evaluate(() =>
    localStorage.setItem("planner_circuit_clipboard", '{"letter":"A","exercises":[{"exercise_name":"Remo"}]}'),
  );
  await page.reload();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("planner_circuit_clipboard"))).toBeNull();
});
