import type { ExerciseTiming, TimingSegment } from "@/lib/exerciseTiming";
import type { TimedExercise } from "./timeline";

// Lo que lee el alumno en los ejercicios por tiempo. Está escrito para quien nunca
// fue a un gimnasio: nada de `15" x 10"`, "trabajo" ni "series".

function amount(value: number, unit: string): string {
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

/** "2 vueltas" */
export function roundsInWords(rounds: number): string {
  return amount(rounds, "vuelta");
}

/** "40 segundos" · "1 minuto y 30 segundos" */
export function secondsInWords(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return amount(rest, "segundo");
  return rest === 0 ? amount(minutes, "minuto") : `${amount(minutes, "minuto")} y ${amount(rest, "segundo")}`;
}

/** Sin contar la cuenta previa. "Dura unos 3 minutos" */
export function durationText(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes === 1 ? "Dura 1 minuto" : `Dura unos ${minutes} minutos`;
}

/** Tiempos de un ejercicio, para la lista: "40 segundos y descansás 20 segundos" */
export function timingInWords(timing: ExerciseTiming): string {
  const parts = timing.segments.map((segment) => {
    const times = segment.reps > 1 ? `, ${segment.reps} veces` : "";
    return segmentInWords(segment, timing) + times;
  });
  return parts.join(timing.segmentsAre === "series" ? ". En la vuelta siguiente, " : ". Después, ");
}

function segmentInWords({ work, rest }: TimingSegment, { restKind, startWith }: ExerciseTiming): string {
  const workText = secondsInWords(work);
  if (rest === 0) return workText;
  const restText = secondsInWords(rest);
  if (restKind === "suave") {
    return startWith === "rest" ? `${restText} suave y ${workText} fuerte` : `${workText} fuerte y ${restText} suave`;
  }
  return startWith === "rest" ? `descansás ${restText} y ${workText} de ejercicio` : `${workText} y descansás ${restText}`;
}

/** Instrucción de un tramo, en minúscula: "hacé el ejercicio 20 segundos y descansá 40 segundos." */
function segmentInstruction(segment: TimingSegment, { restKind, startWith }: ExerciseTiming): string {
  const work = secondsInWords(segment.work);
  const rest = secondsInWords(segment.rest);
  const startsWithRest = startWith === "rest";
  const repeat = segment.reps > 1 ? ` Repetilo ${segment.reps} veces seguidas.` : "";

  if (segment.rest === 0) return `hacé el ejercicio ${work}.${repeat}`;
  if (restKind === "suave") {
    const instruction = startsWithRest
      ? `empezá ${rest} suave y seguí ${work} fuerte, sin parar.`
      : `hacé ${work} fuerte y seguí ${rest} suave, sin parar.`;
    return instruction + repeat;
  }
  const instruction = startsWithRest
    ? `descansá ${rest} y hacé el ejercicio ${work}.`
    : `hacé el ejercicio ${work} y descansá ${rest}.`;
  return instruction + repeat;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function circuitInstruction(timings: ExerciseTiming[]): string {
  const [first] = timings;
  const [{ work, rest }] = first.segments;
  const isUniform = timings.every(
    ({ segments: [segment], restKind }) => segment.work === work && segment.rest === rest && restKind === first.restKind,
  );
  if (!isUniform) {
    return "Hacé los ejercicios en orden. Abajo dice cuánto dura cada uno y cuánto descansás después.";
  }
  const workText = secondsInWords(work);
  if (rest === 0) return `Hacé cada ejercicio durante ${workText}, uno atrás del otro, sin parar.`;
  if (first.restKind === "suave") {
    return `Hacé cada ejercicio ${segmentInWords({ work, rest, reps: 1 }, first)}, y pasá al siguiente.`;
  }
  return `Hacé cada ejercicio durante ${workText} y descansá ${secondsInWords(rest)} antes del siguiente.`;
}

/** Los pasos de un circuito por tiempo, o de un ejercicio que alterna. */
export function explainBlock(exercises: TimedExercise[], rounds: number, restBetweenRounds: number): string[] {
  const timings = exercises.flatMap((ex) => (ex.timing ? [ex.timing] : []));
  if (timings.length === 0) return [];
  const [timing] = timings;
  const total = `Hacé ${rounds} vueltas en total.`;
  const rest = secondsInWords(restBetweenRounds);

  if (timing.scope === "circuit") {
    const steps = [circuitInstruction(timings)];
    const allDone = exercises.length === 1 ? "Cuando lo hiciste" : `Cuando hiciste los ${exercises.length}`;
    if (rounds === 1) return [...steps, `${allDone}, terminaste.`];
    const pause = restBetweenRounds > 0 ? ` Descansá ${rest} más.` : "";
    return [...steps, `${allDone}, completaste una vuelta.${pause}`, total];
  }

  if (timing.segmentsAre === "series" && timing.segments.length > 1) {
    // Si hay más vueltas que tramos, el último se repite.
    const lastSegment = timing.segments.length - 1;
    const steps = timing.segments.slice(0, rounds).map((segment, i) => {
      const onwards = i === lastSegment && rounds > timing.segments.length ? " en adelante" : "";
      return `Vuelta ${i + 1}${onwards}: ${segmentInstruction(segment, timing)}`;
    });
    return restBetweenRounds > 0 && rounds > 1 ? [...steps, `Entre una vuelta y otra, descansá ${rest}.`] : steps;
  }

  const steps = timing.segments.map((segment, i) => {
    const instruction = segmentInstruction(segment, timing);
    return i === 0 ? capitalize(instruction) : `Después, ${instruction}`;
  });
  if (rounds === 1) return steps;
  const pause = restBetweenRounds > 0 ? ` Descansá ${rest}.` : "";
  return [...steps, `Eso es una vuelta.${pause}`, total];
}
