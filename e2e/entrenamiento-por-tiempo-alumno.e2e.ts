import { test, expect, type Page } from "@playwright/test";
import { mockSupabase, seedSession } from "./helpers";

// Entrenar con el reloj (specs/entrenamiento-por-tiempo). La hora es simulada:
// `advance` adelanta el reloj del navegador sin esperar.
const DAY = "aaaaaaaa-0000-4000-8000-0000000000d1";
const NOW = new Date("2026-06-15T13:00:00Z");
type Row = Record<string, unknown>;

const timing = (work: number, rest: number, reps: number, over: Row = {}): Row => ({
  v: 1, scope: reps === 1 ? "circuit" : "exercise", restKind: "pausa", startWith: "work",
  segments: [{ work, rest, reps }], segmentsAre: "tramos", ...over,
});

function dbExercise(id: string, name: string, order: number, over: Row = {}): Row {
  return {
    id, exercise_name: name, stage_name: "Fuerza", series: 2, reps: "10", carga: "-", pause: "60", notes: null,
    video_url: null, display_order: order, write_weight: false, cardio_duration_min: null, circuit_group: null,
    timing: null, ...over,
  };
}

/** Circuito de 2 ejercicios, 2 series de 40/20 y 60 de descanso, y después un ejercicio de fuerza. */
const CIRCUIT = [
  dbExercise("e1", "Jumping jacks", 0, { circuit_group: "A", timing: timing(40, 20, 1), reps: '40" x 20"', pause: "20", notes: "Rodillas altas", video_url: "https://example.test/video" }),
  dbExercise("e2", "Burpees", 1, { circuit_group: "A", timing: timing(40, 20, 1), reps: '40" x 20"', carga: "8" }),
  dbExercise("e3", "Sentadilla", 2, { carga: "20kg" }),
];

async function open(page: Page, exercises: Row[]) {
  await page.clock.install({ time: NOW });
  await mockSupabase(page);
  await seedSession(page, "student", { now: NOW });
  await page.route("**/rest/v1/training_plan_days*", (route) =>
    route.fulfill({ status: 200, json: { id: DAY, day_number: 1, day_name: "Día 1" } }),
  );
  await page.route("**/rest/v1/training_plan_exercises*", (route) => route.fulfill({ status: 200, json: exercises }));
  await page.goto(`/entrenamiento/dia/${DAY}`);
  await expect(page.getByText(String(exercises[0].exercise_name))).toBeVisible();
  await page.clock.pauseAt(new Date(NOW.getTime() + 60_000));
}

/** Abre un bloque desde la lista del día. */
async function openBlock(page: Page, name: string) {
  await page.getByText(name, { exact: true }).click();
  await expect(page).toHaveURL(/ejercicio\/\d+$/);
}

const advance = (page: Page, seconds: number) => page.clock.runFor(seconds * 1000);
const player = (page: Page) => page.getByTestId("timed-player");
const phase = (page: Page) => player(page).getByTestId("phase");
const start = (page: Page) => page.getByRole("button", { name: /^Iniciar/ });
const stored = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("training-storage") ?? "{}").state as { seriesLog: Record<string, { done: boolean; kg: string }>; timedRun: { runningSince: number | null } | null });
const doneSets = async (page: Page) =>
  Object.entries((await stored(page)).seriesLog).filter(([, log]) => log.done).map(([key]) => key).sort();

test("5.1 a 5.7, 5.14 y 7.2: recorre el circuito solo, de principio a fin", async ({ page }) => {
  await open(page, CIRCUIT);
  await expect(page.getByText("40 segundos y descansás 20 segundos").first()).toBeVisible();
  await expect(page.getByText("2 vueltas")).toBeVisible(); // 7.2: la lista del día
  await expect(page.getByText(/40" x 20" repeticiones/)).toHaveCount(0);
  await openBlock(page, "Jumping jacks");

  await expect(page.getByText("Hacé cada ejercicio durante 40 segundos y descansá 20 segundos antes del siguiente.")).toBeVisible();
  await expect(page.getByText("Cuando hiciste los 2, completaste una vuelta. Descansá 1 minuto más.")).toBeVisible();
  await expect(page.getByText("Hacé 2 vueltas en total.")).toBeVisible();
  await expect(page.getByText(/Dura unos 5 minutos/)).toBeVisible();
  await expect(page.getByText(/repeticiones/i)).toHaveCount(0);
  await expect(page.getByText(/40" ?kg|20" ?kg/)).toHaveCount(0);

  await start(page).click();
  await expect(phase(page)).toHaveText("Preparate");
  await expect(player(page)).toContainText("Jumping jacks");
  await advance(page, 11);
  await expect(phase(page)).toHaveText("Hacé ahora");
  await expect(player(page)).toHaveAttribute("data-phase", "work");
  await expect(player(page)).toHaveClass(/emerald/);
  await expect(player(page)).toContainText("39");
  await expect(player(page)).toContainText("Vuelta 1 de 2");
  await expect(player(page)).toContainText("Ejercicio 1 de 2");
  await expect(player(page)).toContainText("Después: Burpees");

  await advance(page, 40);
  await expect(phase(page)).toHaveText("Descansá");
  await expect(player(page)).toHaveClass(/amber/);
  await expect(player(page)).toContainText("Después viene: Burpees");
  await advance(page, 20 + 40 + 20); // Burpees completo, con su pausa
  await expect(phase(page)).toHaveText("Descansá");
  await expect(player(page)).toHaveClass(/blue/);
  await expect(player(page)).toContainText("Después viene: Jumping jacks");
  await expect(player(page)).toContainText("Terminaste la vuelta 1 de 2");
  expect(await doneSets(page)).toEqual(["e1-0", "e2-0"]);

  await advance(page, 60 + 40 + 20 + 40);
  await expect(page.getByText("¡Circuito completado!")).toBeVisible();
  expect(await doneSets(page)).toEqual(["e1-0", "e1-1", "e2-0", "e2-1"]);
  await page.getByRole("button", { name: /Siguiente/ }).click();
  await expect(page.getByRole("heading", { name: "Sentadilla" })).toBeVisible();
});

test("5.9: silenciar, pausar, reanudar, saltar y terminar con confirmación", async ({ page }) => {
  await open(page, CIRCUIT);
  await openBlock(page, "Jumping jacks");
  await start(page).click();
  await advance(page, 11);
  await page.getByRole("button", { name: "Silenciar" }).click();
  await expect(page.getByRole("button", { name: "Activar sonido" })).toBeVisible();

  await page.getByRole("button", { name: "Pausar" }).click();
  await advance(page, 100);
  await expect(player(page)).toContainText("39");
  await page.getByRole("button", { name: "Reanudar" }).click();
  await advance(page, 4);
  await expect(player(page)).toContainText("35");

  await page.getByRole("button", { name: "Saltar" }).click();
  await expect(phase(page)).toHaveText("Descansá");
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page.getByText("¿Terminar antes?")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(phase(page)).toHaveText("Descansá");
  await page.getByRole("button", { name: "Terminar" }).click();
  await page.getByRole("button", { name: "Sí, terminar" }).click();
  await expect(start(page)).toBeVisible();
  expect(await doneSets(page)).toEqual([]);
});

test("5.11 y 5.12: recargar conserva el avance, en marcha y en pausa", async ({ page }) => {
  await open(page, CIRCUIT);
  await openBlock(page, "Jumping jacks");
  await start(page).click();
  await advance(page, 11);
  await page.reload();
  await advance(page, 45); // 56 s: en la pausa, que va de 50 a 70
  await expect(phase(page)).toHaveText("Descansá");
  await page.getByRole("button", { name: "Pausar" }).click();
  const before = await player(page).getByTestId("remaining").textContent();
  await page.reload();
  await advance(page, 30);
  await expect(player(page).getByTestId("remaining")).toHaveText(before!);
  await expect(page.getByRole("button", { name: "Reanudar" })).toBeVisible();
});

test("5.11: después de un rato fuera de la app muestra la etapa que corresponde", async ({ page }) => {
  await open(page, CIRCUIT);
  await openBlock(page, "Jumping jacks");
  await start(page).click();
  // fastForward dispara los relojes una sola vez, como un teléfono que se despierta.
  await page.clock.fastForward(135_000);
  await expect(phase(page)).toHaveText("Descansá");
  expect(await doneSets(page)).toEqual(["e1-0", "e2-0"]);
});

test("5.13: funciona sin conexión", async ({ page, context }) => {
  await open(page, CIRCUIT);
  await openBlock(page, "Jumping jacks");
  await expect(start(page)).toBeVisible(); // la pantalla ya abrió: recién ahí se corta la red
  await context.setOffline(true);
  await start(page).click();
  await advance(page, 290);
  await expect(page.getByText("¡Circuito completado!")).toBeVisible();
});

test("5.15: el video y las notas están a mano sin cortar el reloj", async ({ page }) => {
  await open(page, CIRCUIT);
  await openBlock(page, "Jumping jacks");
  await start(page).click();
  await advance(page, 11);
  await expect(page.getByText("Rodillas altas")).toBeVisible();
  await expect(page.getByRole("link", { name: /video/i })).toHaveAttribute("target", "_blank");
  await expect(phase(page)).toHaveText("Hacé ahora");
});

test("al ir a la lista el reloj se pausa, y se puede seguir", async ({ page }) => {
  await open(page, CIRCUIT);
  await openBlock(page, "Jumping jacks");
  await start(page).click();
  await advance(page, 11);
  await page.getByRole("button", { name: "Lista" }).click();
  await advance(page, 100);
  await openBlock(page, "Jumping jacks");
  await expect(player(page)).toContainText("39");
  await page.getByRole("button", { name: "Reanudar" }).click();
  await expect(phase(page)).toHaveText("Hacé ahora");
});

test("5.16: anota el peso en los descansos y al terminar, y se guarda", async ({ page }) => {
  await open(page, CIRCUIT.map((ex) => (ex.id === "e2" ? { ...ex, write_weight: true } : ex)));
  await openBlock(page, "Jumping jacks");
  const weight = (n: number) => page.getByLabel(`Peso de Burpees, vuelta ${n} (kg)`);
  await expect(weight(1)).toHaveCount(0); // antes de empezar no hay nada que anotar
  await start(page).click();
  await advance(page, 11);
  await expect(weight(1)).toHaveCount(0); // trabajando no se escribe
  await advance(page, 40 + 20 + 40 + 5);
  await weight(1).fill("8");
  await advance(page, 300);
  await weight(2).fill("10");
  const { seriesLog } = await stored(page);
  expect(seriesLog["e2-0"]).toMatchObject({ kg: "8", done: true });
  expect(seriesLog["e2-1"]).toMatchObject({ kg: "10", done: true });

  // Terminar el entrenamiento: el peso se guarda sin inventar repeticiones.
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("training-storage")!);
    saved.state.assignmentId = "aaaaaaaa-0000-4000-8000-0000000000a1";
    localStorage.setItem("training-storage", JSON.stringify(saved));
  });
  await page.reload();
  await advance(page, 1);
  await page.getByRole("button", { name: /Siguiente/ }).click();
  await page.getByRole("button", { name: /Finalizar/ }).click();
  await expect(page).toHaveURL(/completado/);
  await page.getByRole("button", { name: /^7/ }).click();
  await page.getByRole("button", { name: /Excelente/ }).click();
  const request = page.waitForRequest((req) => req.url().includes("exercise_weight_logs") && req.method() === "POST");
  await page.getByRole("button", { name: /Guardar y Volver/ }).click();
  const logs = (await request).postDataJSON() as Row[];
  expect(logs).toMatchObject([{
    exercise_name: "Burpees",
    sets_detail: [{ actual_reps: null, kg: 8 }, { actual_reps: null, kg: 10 }],
  }]);
});

test("3.3 y 2.1: un solo ejercicio con ritmo suave muestra ese nombre", async ({ page }) => {
  await open(page, [
    dbExercise("e1", "Elíptico", 0, { timing: timing(20, 40, 5, { restKind: "suave" }), reps: "5' de 20\" x 40\" suave" }),
    dbExercise("e3", "Sentadilla", 1),
  ]);
  await openBlock(page, "Elíptico");
  await expect(page.getByText("Hacé 20 segundos fuerte y seguí 40 segundos suave, sin parar. Repetilo 5 veces seguidas.")).toBeVisible();
  await start(page).click();
  await advance(page, 31);
  await expect(phase(page)).toHaveText("Seguí suave");
});

test("6.1 y 6.2: dentro de un circuito de fuerza corre su reloj y sigue el circuito", async ({ page }) => {
  await open(page, [
    dbExercise("e1", "Remo", 0, { circuit_group: "A", pause: "0" }),
    dbExercise("e2", "Bici", 1, { circuit_group: "A", timing: timing(15, 15, 4), reps: "2' de 15\" x 15\"" }),
  ]);
  await openBlock(page, "Remo");
  await expect(page.getByText("10 repeticiones")).toBeVisible();
  await page.getByRole("button", { name: /Marcar Serie/ }).click();
  await start(page).click();
  await advance(page, 11);
  await expect(phase(page)).toHaveText("Hacé ahora");
  await advance(page, 120);
  expect(await doneSets(page)).toEqual(["e1-0", "e2-0"]);
  await expect(page.getByText("Ronda 2 de 2")).toBeVisible();
  await expect(page.getByRole("button", { name: /Marcar Serie/ })).toBeVisible();
});

test("6.3: el cardio corrido dentro de un circuito muestra su duración y su reloj", async ({ page }) => {
  await open(page, [
    dbExercise("e1", "Cinta", 0, { circuit_group: "A", stage_name: "Cardio", cardio_duration_min: 2, reps: "-" }),
    dbExercise("e2", "Remo", 1, { circuit_group: "A" }),
  ]);
  await openBlock(page, "Cinta");
  await expect(page.getByText("Objetivo: 2 min")).toBeVisible();
  await start(page).click();
  await advance(page, 11);
  await expect(player(page)).toContainText("1:59");
  await advance(page, 120);
  expect(await doneSets(page)).toEqual(["e1-0"]);
});

test("6.4 y 8.1: el cardio suelto y la fuerza se ven como siempre", async ({ page }) => {
  await open(page, [
    dbExercise("e1", "Cinta", 0, { stage_name: "Cardio", cardio_duration_min: 15, reps: "-", series: 0 }),
    dbExercise("e2", "Sentadilla", 1, { carga: "20kg" }),
  ]);
  await expect(page.getByText("1 serie · 15 min c/u")).toBeVisible();
  await expect(page.getByText("2 series × 10 repeticiones")).toBeVisible();
  await openBlock(page, "Cinta");
  await expect(page.getByText("15:00").first()).toBeVisible();
  await expect(page.getByText("Día 1", { exact: true })).toBeVisible(); // el número, no el identificador
  await expect(page.getByText(DAY)).toHaveCount(0);
  await expect(player(page)).toHaveCount(0);
  await page.getByRole("button", { name: /Siguiente/ }).click();
  await expect(page.getByText("10 repeticiones").first()).toBeVisible();
  await expect(page.getByText("DESCANSO: 60s")).toBeVisible();
});

test("rendimiento: el reloj no escribe en cada segundo", async ({ page }) => {
  await open(page, CIRCUIT);
  await openBlock(page, "Jumping jacks");
  await start(page).click();
  await advance(page, 11);
  await page.evaluate(() => {
    const w = window as unknown as { writes: number };
    w.writes = 0;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "training-storage") w.writes++;
      return original.call(this, key, value);
    };
  });
  await advance(page, 35);
  expect(await page.evaluate(() => (window as unknown as { writes: number }).writes)).toBeLessThanOrEqual(1);
});

test("los relojes se ven igual: mismo aro, verde al hacer y azul entre series", async ({ page }) => {
  await open(page, [dbExercise("e1", "Cinta", 0, { stage_name: "Cardio", cardio_duration_min: 1, reps: "-", pause: "30" }), ...CIRCUIT.map((ex) => ({ ...ex, display_order: Number(ex.display_order) + 1 }))]);
  const ring = page.getByTestId("timer-ring");
  await openBlock(page, "Cinta");
  await expect(ring).toHaveAttribute("data-tone", "work");
  await page.getByRole("button", { name: "Iniciar Serie" }).click();
  await advance(page, 6);
  await expect(ring).toContainText("00:54");
  await advance(page, 55);
  await expect(ring).toHaveAttribute("data-tone", "seriesRest");
  await page.getByRole("button", { name: /Siguiente/ }).click();
  await start(page).click();
  await advance(page, 11);
  await expect(ring).toHaveAttribute("data-tone", "work");
  await expect(ring).toContainText("00:39");
  await advance(page, 40);
  await expect(ring).toHaveAttribute("data-tone", "rest");
});
