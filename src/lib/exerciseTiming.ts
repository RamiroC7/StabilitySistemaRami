// Tiempos de un ejercicio o circuito "por tiempo" (specs/entrenamiento-por-tiempo).
// Lo comparten el planificador, la app del alumno y el guardado del plan.

/** `N` es `number | null` mientras el profesor edita: null = falta o no se entiende. */
export interface TimingSegment<N = number> {
  /** Segundos de trabajo. */
  work: N;
  /** Segundos de pausa o de ritmo suave. */
  rest: N;
  /** Cuántas veces se repite trabajo + pausa. */
  reps: N;
  /** Segundos, si el profesor definió el largo por minutos. Solo del planificador: no se guarda. */
  target?: number | null;
}

export interface ExerciseTiming<N = number> {
  v: 1;
  /** `circuit`: todo el circuito es por tiempo. `exercise`: solo este ejercicio. */
  scope: "circuit" | "exercise";
  restKind: "pausa" | "suave";
  startWith: "work" | "rest";
  segments: TimingSegment<N>[];
  /** `tramos`: seguidos dentro de cada serie. `series`: uno por serie. */
  segmentsAre: "tramos" | "series";
  /** Este ejercicio no sigue los tiempos del encabezado del circuito. */
  custom?: boolean;
}

export type DraftTiming = ExerciseTiming<number | null>;

const SECONDS = /^(\d+)\s*(?:"|”|″|''|s|segs?|segundos?)$/i;
const MINUTES = /^(\d+)\s*(?:'|’|′|min|mins|minutos?)(?:\s*(\d{1,2})\s*(?:"|”|″|''|s|seg)?)?$/i;
const CLOCK = /^(\d+):([0-5]\d)$/;

/** Segundos de una pausa del plan: "60s", "90", "2min". Un número suelto hasta 10 son minutos. */
export function parsePauseToSeconds(pause: string | null | undefined): number {
  if (!pause) return 0;
  const lower = pause.toLowerCase().trim();
  if (lower === "sin descanso" || lower === "0" || lower === "0s" || lower === "0min") return 0;
  const minMatch = lower.match(/^(\d+(?:\.\d+)?)\s*min/);
  if (minMatch) return Math.round(parseFloat(minMatch[1]) * 60);
  const secMatch = lower.match(/^(\d+)\s*s/);
  if (secMatch) return parseInt(secMatch[1], 10);
  const plainNum = parseFloat(lower);
  if (!isNaN(plainNum)) return plainNum > 10 ? plainNum : plainNum * 60;
  return 0;
}

/** Segundos de un tiempo escrito a mano (`40`, `40"`, `1'`, `1'30"`, `1:30`), o null. */
export function parseSeconds(text: string): number | null {
  const value = text.trim();
  if (/^\d+$/.test(value)) return Number(value);
  const seconds = SECONDS.exec(value);
  if (seconds) return Number(seconds[1]);
  const minutes = MINUTES.exec(value) ?? CLOCK.exec(value);
  return minutes ? Number(minutes[1]) * 60 + Number(minutes[2] ?? 0) : null;
}

/** Si el texto es un tiempo con su unidad. "40" solo no alcanza: pueden ser repeticiones o kilos. */
export function isTimeText(text: string | null | undefined): boolean {
  return !!text && !/^\s*\d+\s*$/.test(text) && parseSeconds(text) !== null;
}

export function formatSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest}"`;
  return rest === 0 ? `${minutes}'` : `${minutes}'${rest}"`;
}

const isInt = (value: unknown, min: number): value is number =>
  Number.isInteger(value) && (value as number) >= min;

/** Valida lo guardado (o lo que está editando el profesor). null = no se puede usar. */
export function parseTiming(raw: unknown): ExerciseTiming | null {
  if (!raw || typeof raw !== "object") return null;
  const timing = raw as Partial<ExerciseTiming>;
  if (timing.v !== 1 || !Array.isArray(timing.segments) || timing.segments.length === 0) return null;
  const valid = timing.segments.every((s) => s && isInt(s.work, 1) && isInt(s.rest, 0) && isInt(s.reps, 1));
  if (!valid) return null;
  return {
    v: 1,
    scope: timing.scope === "circuit" ? "circuit" : "exercise",
    restKind: timing.restKind === "suave" ? "suave" : "pausa",
    startWith: timing.startWith === "rest" ? "rest" : "work",
    segments: timing.segments.map(({ work, rest, reps }) => ({ work, rest, reps })),
    segmentsAre: timing.segmentsAre === "series" ? "series" : "tramos",
    ...(timing.custom ? { custom: true } : {}),
  };
}

export function segmentSeconds({ work, rest, reps }: TimingSegment): number {
  return (work + rest) * reps;
}

/** Repeticiones que más se acercan a un largo dado. */
export function repsForSeconds({ work, rest }: TimingSegment, seconds: number): number {
  return Math.max(1, Math.round(seconds / (work + rest)));
}

/** `40" x 20"` · `5' de 20" x 40" suave`. También es el texto para la app sin actualizar. */
export function timingSummary(timing: ExerciseTiming): string {
  const soft = timing.restKind === "suave" ? " suave" : "";
  const parts = timing.segments.map((segment) => {
    const work = formatSeconds(segment.work);
    const rest = segment.rest > 0 ? formatSeconds(segment.rest) + soft : null;
    const pair = timing.startWith === "rest" ? [rest, work] : [work, rest];
    const interval = pair.filter(Boolean).join(" x ");
    return segment.reps === 1 ? interval : `${formatSeconds(segmentSeconds(segment))} de ${interval}`;
  });
  return parts.join(timing.segmentsAre === "series" ? " / " : " + ");
}

/** Pausa como se guarda en el plan. La app lee un número suelto hasta 10 como minutos. */
export function pauseText(seconds: number): string {
  if (seconds === 0) return "-";
  return seconds <= 10 ? `${seconds}s` : String(seconds);
}
