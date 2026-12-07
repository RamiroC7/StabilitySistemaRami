/**
 * Fixtures sintéticos del Wrapped (sin datos reales). Los usan los tests
 * unitarios y los e2e de robustez (US-4).
 */

const grid = (n: number, on: (i: number) => boolean) => Array.from({ length: n }, (_, i) => on(i));

export const FIXTURE_TIPICO = {
  eligible: true,
  edition: 2026,
  student: { firstName: "Juli" },
  period: { from: "2026-03-01", to: "2026-12-05" },
  lowActivity: false,
  sessions: { total: 142, perWeek: 3.6, activeWeeks: 37, weeksSinceStart: 41 },
  volume: { hours: 118, minutesPerSession: 50, sets: 2940, kgLifted: 186400 },
  bestMonth: { month: 8, days: 17, trainedDays: [3, 4, 6, 7, 10, 11, 13, 14, 17, 18, 20, 21, 24, 25, 27, 28, 31] },
  streak: { weeks: 11, fromWeek: "2026-08-17", toWeek: "2026-10-26", weekGrid: grid(41, (i) => ![2, 6, 7, 13, 19, 25, 30].includes(i)) },
  schedule: { band: "madrugada", bandPct: 68, typicalTime: "07:40", favDay: 2, byWeekday: [25, 40, 19, 32, 16, 7, 3] },
  topExercises: [
    { name: "Sentadilla búlgara", logs: 64, maxKg: 30 },
    { name: "Press banca", logs: 52, maxKg: 62.5 },
    { name: "Peso muerto", logs: 45, maxKg: 100 },
    { name: "Remo con barra", logs: 37, maxKg: 50 },
    { name: "Hip thrust", logs: 30, maxKg: 120 },
  ],
  beforeAfter: { name: "Press banca", firstKg: 40, lastKg: 62.5, firstDate: "2026-03-10", lastDate: "2026-11-28" },
  records: [
    { name: "Hip thrust", rmKg: 140, deltaKg: 40 },
    { name: "Peso muerto", rmKg: 110, deltaKg: 18 },
    { name: "Sentadilla", rmKg: 92, deltaKg: 15 },
    { name: "Press banca", rmKg: 78, deltaKg: 22.5 },
  ],
  effort: { avgRpe: 7.8, hardest: { date: "2026-05-14", dayName: "Piernas", durationMin: 82, rpe: 10, daysUntilNext: 2 } },
  mood: { variant: "bajon", sadArrivals: 23, leftHighAfterSad: 23, excellentFinishes: 60 },
  personality: {
    archetype: "maquina_constante",
    traits: [
      { key: "constancia", score: 98 },
      { key: "horario", score: 68 },
      { key: "progreso", score: 84 },
      { key: "esfuerzo", score: 78 },
    ],
  },
  visibleSlides: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
};

const LONG = "Remo unilateral con mancuerna (posición de plancha) + isometría";

/** Todo al máximo: nombres larguísimos, cifras de 6 dígitos, decimales. */
export const FIXTURE_EXTREMO = {
  ...FIXTURE_TIPICO,
  student: { firstName: "Maximiliano Bartolomé" },
  sessions: { total: 999, perWeek: 24.4, activeWeeks: 41, weeksSinceStart: 41 },
  volume: { hours: 9999, minutesPerSession: 240, sets: 99999, kgLifted: 999999 },
  bestMonth: { month: 9, days: 30, trainedDays: Array.from({ length: 30 }, (_, i) => i + 1) },
  streak: { weeks: 41, fromWeek: "2026-02-23", toWeek: "2026-11-30", weekGrid: grid(41, () => true) },
  schedule: { band: "manana", bandPct: 100, typicalTime: "12:55", favDay: 3, byWeekday: [140, 141, 143, 139, 140, 138, 137] },
  topExercises: [
    { name: LONG, logs: 999, maxKg: 399.5 },
    { name: "Sentadilla búlgara con mancuernas y pausa", logs: 888, maxKg: 187.5 },
    { name: "Press inclinado con mancuernas en banco a 30°", logs: 777, maxKg: 62.5 },
    { name: "Peso muerto rumano a una pierna con kettlebell", logs: 666, maxKg: 44 },
    { name: "Vuelos laterales en polea baja unilateral", logs: 555, maxKg: 7.5 },
  ],
  beforeAfter: { name: LONG, firstKg: 2.5, lastKg: 399.5, firstDate: "2026-03-02", lastDate: "2026-12-05" },
  records: [
    { name: LONG, rmKg: 532.7, deltaKg: 488.8 },
    { name: "Sentadilla búlgara con mancuernas y pausa", rmKg: 249.9, deltaKg: 199.5 },
    { name: "Press inclinado con mancuernas en banco a 30°", rmKg: 83.3, deltaKg: 0.5 },
    { name: "Peso muerto rumano a una pierna con kettlebell", rmKg: 58.7, deltaKg: null },
  ],
  effort: { avgRpe: 10, hardest: { date: "2026-09-30", dayName: "Full body + circuito metabólico de alta intensidad", durationMin: 240, rpe: 10, daysUntilNext: 120 } },
  mood: { variant: "bajon", sadArrivals: 999, leftHighAfterSad: 998, excellentFinishes: 999 },
  personality: {
    archetype: "madrugador_imparable",
    traits: [
      { key: "constancia", score: 100 },
      { key: "horario", score: 100 },
      { key: "progreso", score: 100 },
      { key: "esfuerzo", score: 100 },
    ],
  },
};

/** El mínimo: 8 sesiones, sin cargas, sin racha, sin mes fuerte. */
export const FIXTURE_MINIMO = {
  eligible: true,
  edition: 2026,
  student: { firstName: "Ana" },
  period: { from: "2026-03-01", to: "2026-12-05" },
  lowActivity: true,
  sessions: { total: 8, perWeek: 0.3, activeWeeks: 6, weeksSinceStart: 30 },
  volume: { hours: 8, minutesPerSession: 60, sets: 0, kgLifted: 0 },
  bestMonth: null,
  streak: null,
  schedule: { band: "noche", bandPct: 63, typicalTime: "20:05", favDay: 4, byWeekday: [1, 0, 2, 3, 1, 1, 0] },
  topExercises: [],
  beforeAfter: null,
  records: [],
  effort: { avgRpe: 6, hardest: { date: "2026-06-04", dayName: null, durationMin: 60, rpe: 8, daysUntilNext: null } },
  mood: { variant: "excelente", sadArrivals: 0, leftHighAfterSad: 0, excellentFinishes: 1 },
  personality: { archetype: "todo_terreno", traits: [{ key: "constancia", score: 20 }, { key: "horario", score: 63 }, { key: "progreso", score: 0 }, { key: "esfuerzo", score: 60 }] },
  visibleSlides: [1, 2, 3, 6, 10, 11, 12, 13],
};

/** Cada franja horaria y la variante "excelente" del ánimo. */
export const FIXTURE_TARDE_EXCELENTE = {
  ...FIXTURE_TIPICO,
  student: { firstName: "Sol" },
  schedule: { band: "tarde", bandPct: 55, typicalTime: "17:20", favDay: 5, byWeekday: [10, 12, 8, 9, 20, 2, 0] },
  mood: { variant: "excelente", sadArrivals: 1, leftHighAfterSad: 0, excellentFinishes: 41 },
  topExercises: FIXTURE_TIPICO.topExercises.slice(0, 2),
  records: FIXTURE_TIPICO.records.slice(0, 1),
  personality: { ...FIXTURE_TIPICO.personality, archetype: "nocturno" },
};

/** Varios nombres de pila: en pantalla va solo el primero ("MAXIMILIANO"). */
export const FIXTURE_NOMBRE_LARGO = {
  ...FIXTURE_TIPICO,
  student: { firstName: "Maximiliano Bartolomé Ezequiel" },
};

export const WRAPPED_FIXTURES = {
  tipico: FIXTURE_TIPICO,
  extremo: FIXTURE_EXTREMO,
  minimo: FIXTURE_MINIMO,
  tardeExcelente: FIXTURE_TARDE_EXCELENTE,
  nombreLargo: FIXTURE_NOMBRE_LARGO,
} as const;
