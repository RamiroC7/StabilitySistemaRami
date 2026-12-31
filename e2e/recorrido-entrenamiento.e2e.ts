import { test, expect, type Page } from "@playwright/test";
import { DAY, advance, dbExercise, doneSets, openBlock, openDay, start, stored, timing } from "./training";

// Recorrido del entrenamiento (specs/recorrido-entrenamiento).
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const title = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const rest = (page: Page) => page.getByTestId("rest-timer");

const CIRCUIT_AND_SQUAT = [
  dbExercise("a", "Remo", 0, { circuit_group: "A", pause: "0" }),
  dbExercise("b", "Fondos", 1, { circuit_group: "A", pause: "30" }),
  dbExercise("c", "Sentadilla", 2),
];

test("1.1, 1.4, 1.6 y 2.4: marca todas las series de punta a punta", async ({ page }) => {
  await openDay(page, [dbExercise("a", "Press", 0), dbExercise("b", "Sentadilla", 1)]);
  await button(page, "Comenzar rutina").click();
  await button(page, "Marcar serie y descansar (60s)").click();
  await expect(rest(page)).toContainText("Descansá");
  await advance(page, 61);
  await expect(rest(page)).toHaveCount(0);

  await button(page, "Marcar última serie y seguir").click();
  await expect(title(page, "Sentadilla")).toBeVisible();
  expect(await doneSets(page)).toEqual(["a-0", "a-1"]);
  await expect(rest(page)).toHaveCount(1); // el descanso sigue, arriba del que toca
  await button(page, "Saltar descanso").click();

  await button(page, "Marcar última serie y finalizar").click();
  await expect(page.getByText("¡Entrenamiento Completado!")).toBeVisible();
  await expect(page.getByText(/Quedó 1 serie sin marcar/)).toBeVisible();
  await button(page, "Volver al entrenamiento").click();
  await button(page, "Continuar rutina").click();
  await expect(title(page, "Sentadilla")).toBeVisible();
  expect(await doneSets(page)).toEqual(["a-0", "a-1", "b-1"]);
});

test("1.2: la última serie del circuito pasa al siguiente ejercicio", async ({ page }) => {
  await openDay(page, CIRCUIT_AND_SQUAT);
  await openBlock(page, "Remo");
  for (let round = 0; round < 2; round++) {
    await button(page, "Marcar serie").click();
    await button(page, "Marcar serie y descansar (30s)").click();
  }
  await expect(title(page, "Sentadilla")).toBeVisible();
  expect(await doneSets(page)).toEqual(["a-0", "a-1", "b-0", "b-1"]);
});

test("1.3: si quedó algo del circuito sin marcar, va a eso", async ({ page }) => {
  await openDay(page, CIRCUIT_AND_SQUAT);
  await openBlock(page, "Remo");
  await title(page, "Fondos").click();
  await button(page, /30s/).click();
  await expect(page).toHaveURL(/ejercicio\/1$/);
  await title(page, "Fondos").click();
  await button(page, /30s/).click();
  await expect(page).toHaveURL(/ejercicio\/1$/);
  await expect(page.getByText("Ronda 1 de 2")).toBeVisible();
});

test("1.5: sin pausa también se marcan las series", async ({ page }) => {
  await openDay(page, [dbExercise("a", "Plancha", 0, { pause: "0" }), dbExercise("b", "Sentadilla", 1)]);
  await openBlock(page, "Plancha");
  await button(page, "Marcar serie").click();
  await button(page, "Marcar última serie y seguir").click();
  await expect(title(page, "Sentadilla")).toBeVisible();
});

test("1.6: iniciar un reloj corta el descanso que venía de antes", async ({ page }) => {
  await openDay(page, [
    dbExercise("a", "Press", 0, { series: 1 }),
    dbExercise("b", "Soga", 1, { timing: timing(20, 10, 4) }),
  ]);
  await openBlock(page, "Press");
  await button(page, "Marcar última serie y seguir").click();
  await expect(rest(page)).toBeVisible();
  await start(page).click();
  await expect(rest(page)).toHaveCount(0);
});

test("2.1: finalizar responde al primer toque después de un circuito", async ({ page }) => {
  await openDay(page, CIRCUIT_AND_SQUAT.slice(0, 2));
  await openBlock(page, "Remo");
  await button(page, "Marcar serie").click();
  await button(page, "Finalizar Entrenamiento").click();
  await expect(page.getByText("¡Entrenamiento Completado!")).toBeVisible();
});

test("2.2 y 2.3: la lista muestra lo hecho y sigue donde quedó", async ({ page }) => {
  await openDay(page, [dbExercise("a", "Press", 0), dbExercise("b", "Remo", 1), dbExercise("c", "Sentadilla", 2)]);
  await openBlock(page, "Press");
  await button(page, "Marcar serie y descansar (60s)").click();
  await button(page, "Marcar última serie y seguir").click();
  await button(page, "Marcar serie y descansar (60s)").click();
  await page.getByTitle("Volver a la lista del día").click();
  await expect(page.getByText("Hecho", { exact: true })).toHaveCount(1);
  await expect(page.getByText("1 de 2", { exact: true })).toBeVisible();
  await button(page, "Continuar rutina").click();
  await expect(title(page, "Remo")).toBeVisible();
  await page.clock.resume(); // al recargar, la app necesita que corra la hora
  await page.goto("/entrenamiento");
  await button(page, "CONTINUAR RUTINA").click();
  await expect(title(page, "Remo")).toBeVisible();
});

test("2.5 y 2.6: sin entrenamiento en curso vuelve al inicio, y atrás no lo reinicia", async ({ page }) => {
  await openDay(page, [dbExercise("a", "Press", 0)]);
  await page.goBack();
  await expect(page).toHaveURL(/\/entrenamiento$/);
  await expect(button(page, "CONTINUAR RUTINA")).toBeVisible();

  await page.clock.resume();
  for (const path of [`/entrenamiento/dia/${DAY}`, `/entrenamiento/dia/${DAY}/ejercicio/1`]) {
    await page.evaluate(() => localStorage.removeItem("training-storage"));
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrenamiento$/);
    await expect(button(page, "COMENZAR RUTINA")).toBeVisible();
  }
});

const cardio = (id: string, name: string, order: number, over = {}) =>
  dbExercise(id, name, order, { stage_name: "Cardio", cardio_duration_min: 1, reps: "-", pause: "0", ...over });

test("3.1, 3.2 y 1.1: cardio en series sin pausa, y después otro cardio", async ({ page }) => {
  await openDay(page, [cardio("a", "Cinta", 0), cardio("b", "Bici", 1)]);
  await openBlock(page, "Cinta");
  await button(page, "Iniciar Serie").click();
  await advance(page, 61);
  expect(await doneSets(page)).toEqual(["a-0"]);
  await button(page, "Iniciar Serie").click();
  await button(page, "Listo").click();
  await expect(title(page, "Bici")).toBeVisible();
  await expect(page.getByTestId("timer-ring")).toContainText("01:00");
  expect(await doneSets(page)).toEqual(["a-0", "a-1"]);
});

test("3.3: el cardio sigue si va a la lista o se bloquea el teléfono", async ({ page }) => {
  await openDay(page, [cardio("a", "Cinta", 0, { pause: "30" })]);
  await openBlock(page, "Cinta");
  await button(page, "Iniciar Serie").click();
  await page.getByTitle("Volver a la lista del día").click();
  await advance(page, 20);
  await openBlock(page, "Cinta");
  await expect(page.getByTestId("timer-ring")).toContainText("00:40");
  await button(page, "Pausar").click();
  await advance(page, 15);
  await expect(page.getByTestId("timer-ring")).toContainText("00:40");
  await button(page, "Reanudar").click();
  await page.clock.fastForward(50_000); // 40 de cinta y 10 de los 30 de descanso
  await advance(page, 1);
  await expect(page.getByTestId("timer-ring")).toHaveAttribute("data-tone", "seriesRest");
  await expect(page.getByTestId("timer-ring")).toContainText("00:19");
});

test("4.1: los pesos de la lista y del ejercicio son los mismos, y el guardado rápido los incluye", async ({ page }) => {
  await openDay(page, [dbExercise("a", "Press", 0, { write_weight: true, series: 1 })]);
  const saved: unknown[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("exercise_weight_logs")) saved.push(request.postDataJSON());
  });
  await openBlock(page, "Press");
  await page.getByPlaceholder("kg").fill("42,5");
  await page.getByPlaceholder("10").fill("8");
  await page.getByTitle("Volver a la lista del día").click();
  expect((await stored(page)).seriesLog["a-0"].kg).toBe("42,5");
  await button(page, /Guardado Rápido/).click();
  await button(page, "7").click();
  await page.getByRole("dialog").getByRole("button", { name: /Normal/ }).click();
  await button(page, "Guardar Entrenamiento").click();
  await expect(page).toHaveURL(/\/entrenamiento$/);
  expect(JSON.stringify(saved)).toContain('"kg":42.5');
  expect(JSON.stringify(saved)).toContain('"actual_reps":"8"');
});
