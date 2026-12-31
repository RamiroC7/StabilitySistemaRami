import { test, expect, type Page } from "@playwright/test";
import { mockSupabase, seedSession } from "./helpers";

// Cargar ejercicios y circuitos por tiempo (specs/entrenamiento-por-tiempo).
// El número de cada prueba es el criterio de tasks.md.
test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

const PLAN = "aaaaaaaa-0000-4000-8000-000000000001";
const DAY = "aaaaaaaa-0000-4000-8000-0000000000d1";
type Row = Record<string, unknown>;

function dbExercise(id: string, name: string, order: number, over: Row = {}): Row {
  return {
    id, stage_id: null, stage_name: "Fuerza", exercise_name: name, video_url: null, series: 2, reps: "10",
    carga: "-", pause: "60", notes: "", display_order: order, write_weight: false,
    cardio_duration_min: null, circuit_group: null, timing: null, ...over,
  };
}

/** Un plan guardado que se puede actualizar y volver a abrir. */
async function setup(page: Page, initial: Row[]): Promise<{ rows: () => Row[]; writes: () => number }> {
  let rows = initial;
  let writes = 0;
  await mockSupabase(page);
  await seedSession(page, "coach");
  await page.route("**/rest/v1/training_plans*", (route) =>
    route.fulfill({
      status: 200,
      json: route.request().method() !== "GET" ? [] : {
        id: PLAN, title: "Plan", start_date: "2026-01-05", end_date: "2026-02-01",
        training_plan_days: [{ id: DAY, plan_id: PLAN, day_number: 1, day_name: "Día 1", display_order: 0, training_plan_exercises: rows }],
        training_plan_assignments: [{ count: 0 }],
      },
    }),
  );
  await page.route("**/rest/v1/training_plan_days*", (route) => route.fulfill({ status: 200, json: [{ id: DAY }] }));
  await page.route("**/rest/v1/training_plan_exercises*", (route) => {
    const req = route.request();
    if (req.method() !== "POST") return route.fulfill({ status: 200, json: rows.map(({ id }) => ({ id, day_id: DAY })) });
    writes++;
    const sent = req.postDataJSON() as Row[];
    rows = [...rows.filter((r) => !sent.some((s) => s.id === r.id)), ...sent];
    return route.fulfill({ status: 201, body: "" });
  });
  await page.goto(`/planificador?planId=${PLAN}&mode=edit`);
  await expect(page.getByPlaceholder(/nombre del ejercicio/i)).toHaveCount(initial.length);
  return { rows: () => rows, writes: () => writes };
}

async function save(page: Page) {
  await page.getByRole("button", { name: "Actualizar Plan" }).click();
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/biblioteca/);
}

const five = ["Jumping jacks", "Escaladores", "Saltos", "Burpees", "Skipping"];
const circuitA = (over: Row = {}) => five.map((name, i) => dbExercise(`e${i}`, name, i, { circuit_group: "A", ...over }));
const work = (page: Page) => page.getByLabel("Trabajo del circuito");
const rest = (page: Page) => page.getByLabel("Pausa del circuito");
const rowWork = (page: Page) => page.getByLabel("Trabajo", { exact: true });
const byTime = (page: Page) => page.getByRole("button", { name: "Por tiempo", exact: true });
const byReps = (page: Page) => page.getByRole("button", { name: "Por repeticiones", exact: true });

test("1.1, 1.2, 1.4, 1.10 y 7.1: circuito de 5 ejercicios de 40/20, guardar y reabrir", async ({ page }) => {
  const plan = await setup(page, circuitA());
  await expect(byReps(page)).toHaveAttribute("aria-pressed", "true");
  await byTime(page).click();
  await work(page).fill("40");
  await rest(page).fill("20");
  await expect(page.getByText("5' por serie")).toBeVisible();
  await expect(page.getByText("10'40\" en total")).toBeVisible();
  await expect(rowWork(page)).toHaveCount(5); // en lugar de Reps
  await expect(page.getByLabel("Carga", { exact: true })).toHaveCount(5);

  await save(page);
  const segments = [{ work: 40, rest: 20, reps: 1 }];
  expect(plan.rows().map((r) => r.timing)).toMatchObject(five.map(() => ({ scope: "circuit", segments })));
  expect(plan.rows().map((r) => [r.reps, r.pause])).toEqual([
    ...Array(4).fill(['40" x 20"', "20"]), ['40" x 20"', "60"],
  ]);

  await page.goto(`/planificador?planId=${PLAN}&mode=edit`);
  await expect(work(page)).toHaveValue('40"');
  await expect(rest(page)).toHaveValue('20"');
  await expect(page.getByText("10'40\" en total")).toBeVisible();
});

test("1.3: cambiar un ejercicio puntual y volver a los tiempos del circuito", async ({ page }) => {
  await setup(page, circuitA());
  await byTime(page).click();
  await work(page).fill("40");
  await rest(page).fill("20");
  await rowWork(page).nth(1).fill("1'");
  await rowWork(page).nth(1).blur();
  await expect(page.getByText("5'20\" por serie")).toBeVisible();
  await work(page).fill("30");
  await expect(rowWork(page).nth(0)).toHaveValue('30"');
  await expect(rowWork(page).nth(1)).toHaveValue("1'");
  await page.getByRole("button", { name: "Usar los tiempos del circuito" }).click();
  await expect(rowWork(page).nth(1)).toHaveValue('30"');
});

test("1.7: un tiempo vacío o inválido se marca, y no deja guardar ni asignar", async ({ page }) => {
  const plan = await setup(page, circuitA());
  await byTime(page).click();
  await expect(work(page)).toHaveAttribute("aria-invalid", "true");
  await work(page).fill("abc");
  await expect(work(page)).toHaveValue("abc");
  await expect(work(page)).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "Actualizar Plan" }).click();
  await expect(page.getByText(/Revisá los tiempos de «Jumping jacks» \(Día 1\)/)).toBeVisible();
  await expect(page.locator('form button[type="submit"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Asignar plan a alumno" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(plan.writes()).toBe(0);
  await work(page).fill("1:30");
  await work(page).blur();
  await expect(work(page)).toHaveValue("1'30\"");
  await expect(work(page)).toHaveAttribute("aria-invalid", "false");
});

test("1.8 y 1.9: propone los tiempos escritos en Reps y Carga, y los devuelve al volver", async ({ page }) => {
  await setup(page, circuitA({ reps: '40"', carga: '20"' }));
  await byTime(page).click();
  await expect(work(page)).toHaveValue('40"');
  await expect(rest(page)).toHaveValue('20"');
  await expect(page.getByLabel("Carga", { exact: true }).first()).toHaveValue("");
  await byReps(page).click();
  await expect(page.getByLabel("Carga", { exact: true }).first()).toHaveValue('20"');
  await expect(page.getByLabel("Repeticiones", { exact: true }).first()).toHaveValue('40"');
});

test("2.1, 2.2, 3.1, 4.1, 4.4 y 7.1: tramos en un ejercicio suelto, guardar, reabrir y deshacer", async ({ page }) => {
  const plan = await setup(page, [dbExercise("e0", "Elíptico", 0)]);
  await page.getByRole("button", { name: "Cargar por tiempo" }).click();
  await expect(page.getByText("Uno por serie")).toHaveCount(0);
  await page.getByLabel("Trabajo del tramo 1").fill("20");
  await page.getByLabel("Pausa del tramo 1").fill("10");
  await page.getByLabel("Minutos del tramo 1").fill("3");
  await expect(page.getByLabel("Repeticiones del tramo 1")).toHaveValue("6");
  await page.getByRole("button", { name: "Agregar tramo" }).click();
  await expect(page.getByText("Uno por serie")).toBeVisible();
  await page.getByLabel("Trabajo del tramo 2").fill("30");
  await page.getByLabel("Pausa del tramo 2").fill("30");
  await page.getByLabel("Repeticiones del tramo 2").fill("3");
  await expect(page.getByLabel("Minutos del tramo 2")).toHaveValue("3");
  await page.getByRole("button", { name: "Suave", exact: true }).click();
  await expect(page.getByText("6' por serie")).toBeVisible();

  // Deshacer y rehacer conservan los tiempos.
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByRole("button", { name: "Suave", exact: true })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Rehacer" }).click();

  await save(page);
  expect(plan.rows()[0]).toMatchObject({
    reps: "3' de 20\" x 10\" suave + 3' de 30\" x 30\" suave",
    pause: "60",
    timing: {
      scope: "exercise", restKind: "suave", segmentsAre: "tramos",
      segments: [{ work: 20, rest: 10, reps: 6 }, { work: 30, rest: 30, reps: 3 }],
    },
  });

  await page.goto(`/planificador?planId=${PLAN}&mode=edit`);
  await page.getByRole("button", { name: /^Tiempos: 3' de 20" x 10"/ }).click();
  await expect(page.getByLabel("Trabajo del tramo 2")).toHaveValue('30"');
});

test("4.3: con un tramo por serie, las series son los tramos", async ({ page }) => {
  await setup(page, [dbExercise("e0", "Bici", 0)]);
  await page.getByRole("button", { name: "Cargar por tiempo" }).click();
  await page.getByRole("button", { name: "Agregar tramo" }).click();
  await page.getByRole("button", { name: "Agregar tramo" }).click();
  await page.getByRole("button", { name: "Uno por serie" }).click();
  await expect(page.getByLabel("Series", { exact: true })).toHaveValue("3");
  await expect(page.getByLabel("Series", { exact: true })).toBeDisabled();
});

test("7.2: la vista previa de la biblioteca muestra los tiempos y la carga", async ({ page }) => {
  await mockSupabase(page);
  await seedSession(page, "coach");
  const timing = { v: 1, scope: "exercise", restKind: "suave", startWith: "work", segmentsAre: "tramos", segments: [{ work: 20, rest: 40, reps: 5 }] };
  const exercise = dbExercise("e1", "Bici", 0, { stage_name: "Cardio", carga: "nivel 8", reps: "5' de 20\" x 40\" suave", timing });
  const plan = {
    id: PLAN, title: "Plan intervalado", start_date: "2026-01-05", end_date: "2026-02-01", total_weeks: 4, days_per_week: 1,
    created_at: "2026-01-01T00:00:00Z", training_plan_assignments: [{ count: 0 }],
    training_plan_days: [{ id: DAY, plan_id: PLAN, day_number: 1, day_name: "Día 1", display_order: 0, training_plan_exercises: [exercise] }],
  };
  await page.route("**/rest/v1/training_plans*", (route) => {
    const wantsOne = route.request().headers().accept?.includes("pgrst.object");
    return route.fulfill({ status: 200, json: wantsOne ? plan : [plan] });
  });
  await page.goto("/biblioteca");
  await page.getByText("Plan intervalado").first().click();
  await expect(page.getByRole("cell", { name: "5' de 20\" x 40\" suave" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "nivel 8" })).toBeVisible();
});
