import { z } from "zod";

/**
 * Contrato del JSON de get_wrapped_2026 (design.md §Contrato JSON).
 * Se valida BLOQUE POR BLOQUE: si un bloque viene roto, solo se oculta la
 * slide que lo usa (US-4). Solo `student` y `sessions` son imprescindibles.
 */

const num = z.number().nonnegative();
const int = z.number().int().nonnegative();
const text = z
  .string()
  .transform((s) => s.replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1))
  .transform((s) => (s.length > 80 ? `${s.slice(0, 79)}…` : s));
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}/);

export const TIME_BANDS = ["madrugada", "manana", "tarde", "noche"] as const;
export type TimeBand = (typeof TIME_BANDS)[number];

export const ARCHETYPES = [
  "maquina_constante",
  "madrugador_imparable",
  "nocturno",
  "fuerza_bruta",
  "en_ascenso",
  "todo_terreno",
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

const studentSchema = z.object({
  firstName: z.string().transform((s) => s.replace(/\s+/g, " ").trim().slice(0, 40)),
});

const sessionsSchema = z.object({
  total: int.min(1),
  perWeek: num,
  activeWeeks: int,
  weeksSinceStart: int.min(1),
});

const volumeSchema = z.object({
  hours: int,
  minutesPerSession: int,
  sets: int,
  kgLifted: int,
});

const bestMonthSchema = z.object({
  month: int.min(1).max(12),
  days: int.min(1).max(31),
  trainedDays: z.array(int.min(1).max(31)).max(31),
});

const streakSchema = z.object({
  weeks: int.min(2),
  fromWeek: isoDate,
  toWeek: isoDate,
  weekGrid: z.array(z.boolean()).min(1).max(60),
});

const scheduleSchema = z.object({
  band: z.enum(TIME_BANDS),
  bandPct: int.max(100),
  typicalTime: z.string().regex(/^\d{2}:\d{2}$/),
  favDay: int.min(1).max(7),
  byWeekday: z.array(int).length(7),
});

const topExerciseSchema = z.object({
  name: text,
  logs: int.min(1),
  maxKg: num.nullable(),
});

const beforeAfterSchema = z
  .object({
    name: text,
    firstKg: num,
    lastKg: num,
    firstDate: isoDate,
    lastDate: isoDate,
  })
  .refine((v) => v.lastKg > v.firstKg);

const recordSchema = z.object({
  name: text,
  rmKg: num.min(0.5),
  deltaKg: num.nullable(),
});

const effortSchema = z.object({
  avgRpe: num.max(10).nullable(),
  hardest: z.object({
    date: isoDate,
    dayName: z.string().nullable(),
    durationMin: int,
    rpe: int.min(1).max(10),
    daysUntilNext: int.nullable(),
  }),
});

const moodSchema = z.object({
  variant: z.enum(["bajon", "excelente"]).nullable(),
  sadArrivals: int,
  leftHighAfterSad: int,
  excellentFinishes: int,
});

const personalitySchema = z.object({
  archetype: z.enum(ARCHETYPES).catch("todo_terreno"),
  traits: z
    .array(z.object({ key: z.enum(["constancia", "horario", "progreso", "esfuerzo"]), score: int.max(100) }))
    .catch([]),
});

export type Sessions = z.infer<typeof sessionsSchema>;
export type Volume = z.infer<typeof volumeSchema>;
export type BestMonth = z.infer<typeof bestMonthSchema>;
export type Streak = z.infer<typeof streakSchema>;
export type Schedule = z.infer<typeof scheduleSchema>;
export type TopExercise = z.infer<typeof topExerciseSchema>;
export type BeforeAfter = z.infer<typeof beforeAfterSchema>;
export type RecordItem = z.infer<typeof recordSchema>;
export type Effort = z.infer<typeof effortSchema>;
export type Mood = z.infer<typeof moodSchema>;
export type Personality = z.infer<typeof personalitySchema>;

export interface WrappedData {
  firstName: string;
  lowActivity: boolean;
  sessions: Sessions;
  volume: Volume | null;
  bestMonth: BestMonth | null;
  streak: Streak | null;
  schedule: Schedule | null;
  topExercises: TopExercise[];
  beforeAfter: BeforeAfter | null;
  records: RecordItem[];
  effort: Effort | null;
  mood: Mood | null;
  personality: Personality | null;
  /** Slides a mostrar, en orden (1..13). Siempre incluye 1 y 13. */
  visibleSlides: number[];
}

export type ParsedWrapped =
  | { kind: "ok"; data: WrappedData }
  | { kind: "ineligible"; sessions: number; archived: boolean };

function block<T>(schema: z.ZodType<T>, raw: unknown): T | null {
  if (raw === null || raw === undefined) return null;
  const r = schema.safeParse(raw);
  return r.success ? r.data : null;
}

/** Lista tolerante: descarta los ítems inválidos y corta al máximo. */
function list<T>(schema: z.ZodType<T>, raw: unknown, max: number): T[] {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw) {
    const r = schema.safeParse(item);
    if (r.success) out.push(r.data);
    if (out.length >= max) break;
  }
  return out;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

/**
 * Valida la respuesta de la RPC. `null` = no hay Wrapped (o vino algo
 * irreconocible). Nunca lanza.
 */
export function parseWrapped(raw: unknown): ParsedWrapped | null {
  const o = asRecord(raw);
  if (!o) return null;

  if (o.eligible === false) {
    const sessions = typeof o.sessions === "number" && Number.isFinite(o.sessions) ? Math.max(0, o.sessions) : 0;
    return { kind: "ineligible", sessions, archived: o.archived === true };
  }

  const student = block(studentSchema, o.student);
  const sessions = block(sessionsSchema, o.sessions);
  if (!student || !sessions) return null;

  const data: WrappedData = {
    firstName: student.firstName,
    lowActivity: o.lowActivity === true,
    sessions,
    volume: block(volumeSchema, o.volume),
    bestMonth: block(bestMonthSchema, o.bestMonth),
    streak: block(streakSchema, o.streak),
    schedule: block(scheduleSchema, o.schedule),
    topExercises: list(topExerciseSchema, o.topExercises, 5),
    beforeAfter: block(beforeAfterSchema, o.beforeAfter),
    records: list(recordSchema, o.records, 4),
    effort: block(effortSchema, o.effort),
    mood: block(moodSchema, o.mood),
    personality: block(personalitySchema, o.personality),
    visibleSlides: [],
  };

  const serverVisible = new Set(
    Array.isArray(o.visibleSlides)
      ? o.visibleSlides.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 13)
      : [1, 2, 3, 6, 12, 13],
  );

  data.visibleSlides = Array.from({ length: 13 }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === 13 || (serverVisible.has(n) && slideHasData(n, data)),
  );
  return { kind: "ok", data };
}

/** ¿La slide n tiene los datos que necesita? (US-3 / US-4) */
export function slideHasData(n: number, d: WrappedData): boolean {
  switch (n) {
    case 1:
    case 2:
    case 13:
      return true;
    case 3:
      return d.volume !== null && d.volume.hours > 0;
    case 4:
      return d.bestMonth !== null;
    case 5:
      return d.streak !== null;
    case 6:
      return d.schedule !== null;
    case 7:
      return d.topExercises.length >= 1;
    case 8:
      return d.beforeAfter !== null;
    case 9:
      return d.records.length >= 1;
    case 10:
      return d.effort !== null;
    case 11:
      return (
        d.mood !== null &&
        ((d.mood.variant === "bajon" && d.mood.sadArrivals >= 1) ||
          (d.mood.variant === "excelente" && d.mood.excellentFinishes >= 1))
      );
    case 12:
      return d.personality !== null;
    default:
      return false;
  }
}

export { parseStatus, type WrappedStatus } from "./statusApi";
