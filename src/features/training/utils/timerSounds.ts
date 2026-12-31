import type { Cue } from "./timedClock";

let context: AudioContext | null = null;

/** Habilita el sonido. El navegador lo exige dentro de un toque del usuario. */
export function enableSound(): void {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch {
    // Sin audio: quedan el color, el nombre de la etapa y la vibración.
  }
}

/** Tono corto cuando faltan 3, 2 y 1 segundos; largo y agudo al cambiar de etapa. */
export function playCue(cue: Exclude<Cue, null>, muted: boolean): void {
  const isChange = cue === "change";
  navigator.vibrate?.(isChange ? [200, 100, 200] : 60);
  if (muted || context?.state !== "running") return;

  const start = context.currentTime;
  const duration = isChange ? 0.45 : 0.12;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.frequency.value = isChange ? 1175 : 780;
  gain.gain.setValueAtTime(0.4, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.start(start);
  oscillator.stop(start + duration);
}
