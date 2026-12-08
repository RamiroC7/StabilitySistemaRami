import { useCallback, useEffect, useRef, useState } from "react";
import "@fontsource/anton/latin-400.css";
import "./wrapped.css";
import { fetchWrapped, markWrappedSeen } from "../api";
import { LOADING_MIN_MS, LOADING_TIMEOUT_MS } from "../config";
import { parseWrapped, type ParsedWrapped, type WrappedData } from "../schema";
import { WrappedLoading } from "../WrappedLoading";
import { WrappedPlayer } from "./WrappedPlayer";

export interface WrappedExperienceProps {
  viewer: "student" | "coach";
  /** Solo para el coach: de qué alumno es el Wrapped. */
  studentId?: string;
  onClose: (reason: "closed" | "unavailable" | "error") => void;
  /** El alumno lo vio (cerró o llegó al final). No se llama para el coach. */
  onSeen?: () => void;
  /** Para tests/fixtures: datos ya resueltos (no llama a la base). */
  preload?: ParsedWrapped | null;
  /** Datos crudos ya pedidos (el gate los pide en paralelo al chunk). */
  prefetched?: Promise<unknown>;
  /** performance.now() antes del cual no se muestra (lo maneja la pantalla de carga del gate). */
  holdUntil?: number;
  /** La pantalla de carga la dibuja el gate encima: acá no se repite. */
  hideLoading?: boolean;
  /** Los datos están listos y el reproductor ya se muestra. */
  onReady?: () => void;
}

type Phase =
  | { kind: "loading" }
  | { kind: "ready"; data: WrappedData }
  | { kind: "ineligible"; sessions: number; archived: boolean }
  | { kind: "error" };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Carga (datos + fuente Anton, en paralelo), mínimo 1,2 s, máximo 8 s, y
 * después el reproductor (US-1). Marca visto al cerrar o al llegar al final.
 */
export default function WrappedExperience({ viewer, studentId, onClose, onSeen, preload, prefetched, holdUntil, hideLoading, onReady }: WrappedExperienceProps) {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });

  useEffect(() => {
    let alive = true;
    const started = performance.now();
    const work = (async () => {
      const [parsed] = await Promise.all([
        preload !== undefined
          ? Promise.resolve(preload)
          : prefetched
            ? prefetched.then(parseWrapped)
            : fetchWrapped(viewer === "coach" ? studentId : undefined),
        document.fonts?.load("400 48px Anton").catch(() => null),
      ]);
      return parsed;
    })();
    const timeout = wait(LOADING_TIMEOUT_MS).then(() => "timeout" as const);

    Promise.race([work, timeout])
      .then(async (res) => {
        const rest = (holdUntil ?? started + LOADING_MIN_MS) - performance.now();
        if (rest > 0) await wait(rest);
        if (!alive) return;
        if (res === "timeout") {
          setPhase({ kind: "error" });
          return;
        }
        if (!res) {
          setPhase({ kind: "error" });
          return;
        }
        if (res.kind === "ineligible") setPhase({ kind: "ineligible", sessions: res.sessions, archived: res.archived });
        else setPhase({ kind: "ready", data: res.data });
      })
      .catch((err) => {
        console.error("[wrapped] error cargando", err);
        if (alive) setPhase({ kind: "error" });
      });
    return () => {
      alive = false;
    };
  }, [viewer, studentId, preload, prefetched, holdUntil]);

  useEffect(() => {
    if (phase.kind === "ready") onReady?.();
  }, [phase.kind, onReady]);

  // Para el alumno, un error o un "no disponible" cierra sin bloquear la app.
  useEffect(() => {
    if (viewer !== "student") return;
    if (phase.kind === "error") onClose("error");
    if (phase.kind === "ineligible") onClose("unavailable");
  }, [phase.kind, viewer, onClose]);

  const seenSent = useRef<"none" | "seen" | "completed">("none");
  const sendSeen = useCallback(
    (completed: boolean) => {
      if (viewer !== "student") return;
      if (seenSent.current === "completed" || (seenSent.current === "seen" && !completed)) return;
      seenSent.current = completed ? "completed" : "seen";
      onSeen?.();
      if (preload === undefined) void markWrappedSeen(completed);
    },
    [viewer, onSeen, preload],
  );

  const handleClose = useCallback(() => {
    sendSeen(false);
    onClose("closed");
  }, [sendSeen, onClose]);

  const handleEnd = useCallback(() => sendSeen(true), [sendSeen]);

  if (phase.kind === "loading") return hideLoading ? null : <WrappedLoading />;

  if (phase.kind === "ready") {
    return <WrappedPlayer d={phase.data} viewer={viewer} onClose={handleClose} onReachEnd={handleEnd} />;
  }

  if (viewer === "coach") {
    const msg =
      phase.kind === "ineligible"
        ? phase.archived
          ? "Este alumno está archivado: no tiene Wrapped."
          : `Tiene ${phase.sessions} ${phase.sessions === 1 ? "sesión" : "sesiones"} entre marzo y el 5/12. El mínimo para tener Wrapped es 8.`
        : "No pudimos cargar el Wrapped. Probá de nuevo en un rato.";
    return (
      <div className="wr-root wr-overlay" role="dialog" aria-modal="true" aria-label="Wrapped del alumno">
        <div style={{ maxWidth: 320, textAlign: "center", color: "#fff", padding: 24 }}>
          <div className="wr-anton" style={{ fontSize: 34, lineHeight: 1 }}>
            {phase.kind === "ineligible" ? "SIN WRAPPED" : "UPS"}
          </div>
          <p style={{ fontSize: 15, lineHeight: 1.5, color: "#d0d0d0", marginTop: 12 }}>{msg}</p>
          <button type="button" className="wr-btn" onClick={() => onClose("closed")} style={{ marginTop: 20, height: 44, padding: "0 24px", borderRadius: 999, background: "#fff", color: "#0a0e1a", fontWeight: 800 }}>
            Cerrar
          </button>
        </div>
      </div>
    );
  }
  return null;
}
