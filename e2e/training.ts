import { expect, type Page } from "@playwright/test";
import { mockSupabase, seedSession } from "./helpers";

// Entrenar como alumno: del inicio a la lista del día, con la hora simulada.
export const DAY = "aaaaaaaa-0000-4000-8000-0000000000d1";
const ASSIGNMENT = "bbbbbbbb-0000-4000-8000-0000000000a1";
const NOW = new Date("2026-06-15T13:00:00Z");
export type Row = Record<string, unknown>;

export const timing = (work: number, rest: number, reps: number, over: Row = {}): Row => ({
  v: 1, scope: reps === 1 ? "circuit" : "exercise", restKind: "pausa", startWith: "work",
  segments: [{ work, rest, reps }], segmentsAre: "tramos", ...over,
});

export function dbExercise(id: string, name: string, order: number, over: Row = {}): Row {
  return {
    id, exercise_name: name, stage_name: "Fuerza", series: 2, reps: "10", carga: "-", pause: "60", notes: null,
    video_url: null, display_order: order, write_weight: false, cardio_duration_min: null, circuit_group: null,
    timing: null, ...over,
  };
}

/** Llega a la lista del día como un alumno: inicio, estado de ánimo, lista. */
export async function openDay(page: Page, exercises: Row[]) {
  await page.clock.install({ time: NOW });
  await mockSupabase(page);
  await seedSession(page, "student", { now: NOW });
  await page.route("**/rest/v1/training_plan_days*", (route) =>
    route.fulfill({ status: 200, json: { id: DAY, day_number: 1, day_name: "Día 1" } }),
  );
  await page.route("**/rest/v1/training_plan_exercises*", (route) => route.fulfill({ status: 200, json: exercises }));
  await page.route("**/rest/v1/training_plan_assignments*", (route) => {
    const plan = { title: "Plan", total_days: 1, days_per_week: 1, training_plan_days: [{ id: DAY, day_number: 1, day_name: "Día 1", training_plan_exercises: exercises.map((ex) => ({ id: ex.id })) }] };
    return route.fulfill({
      status: 200,
      json: { id: ASSIGNMENT, plan_id: "p1", student_id: "s1", start_date: "2026-06-01", end_date: "2026-12-31", status: "active", current_day_number: 1, completed_days: 0, training_plans: plan },
    });
  });
  await page.goto("/entrenamiento");
  await page.getByRole("button", { name: "COMENZAR RUTINA" }).click();
  await page.getByRole("button", { name: /Feliz/ }).click();
  await expect(page).toHaveURL(new RegExp(`/dia/${DAY}$`));
  await expect(page.getByText(String(exercises[0].exercise_name))).toBeVisible();
  await page.clock.pauseAt(new Date(NOW.getTime() + 60_000));
}

/** Abre un bloque desde la lista del día. */
export async function openBlock(page: Page, name: string) {
  await page.getByText(name, { exact: true }).click();
  await expect(page).toHaveURL(/ejercicio\/\d+$/);
}

export const advance = (page: Page, seconds: number) => page.clock.runFor(seconds * 1000);
export const player = (page: Page) => page.getByTestId("timed-player");
export const phase = (page: Page) => player(page).getByTestId("phase");
export const start = (page: Page) => page.getByRole("button", { name: /^Iniciar/ });
export const stored = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("training-storage") ?? "{}").state as { seriesLog: Record<string, { done: boolean; kg: string }>; timedRun: { runningSince: number | null } | null });
export const doneSets = async (page: Page) =>
  Object.entries((await stored(page)).seriesLog).filter(([, log]) => log.done).map(([key]) => key).sort();
