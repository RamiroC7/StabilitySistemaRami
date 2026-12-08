import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { WrappedData } from "../schema";
import { SLIDE_MS } from "../config";
import { SLIDES, SLIDE_IS_LIGHT } from "./slides/registry";
import { ShareSheet } from "./ShareSheet";
import { warmShareImage } from "./renderShareImage";
import { ShareIcon } from "./parts";
import { FrameFootContext } from "./frameFoot";
import { HIT_SLIDES, readMuted, saveMuted, WrappedMusic } from "./music";

interface PlayerProps {
  d: WrappedData;
  viewer: "student" | "coach";
  onClose: () => void;
  onReachEnd?: () => void;
}

/** Pie dentro de la historia para el botón "Compartir" (px de diseño). */
const FOOT = 64;
/** Las slides 01 y 13 tienen sus propios botones: sin pie. */
const hasShare = (n: number) => n !== 1 && n !== 13;
const MIN_H = 640;
const MAX_H = 932;
const HOLD_MS = 180;
const SWIPE_CLOSE_PX = 90;
/** Duración de la transición entre slides (la anterior queda montada hasta entonces). */
const TRANS_MS = 560;
const FORWARD_KINDS = ["barrido", "zoom", "empuje"] as const;
type TransKind = (typeof FORWARD_KINDS)[number] | "atras";
interface Trans {
  from: number;
  kind: TransKind;
  id: number;
}

/** Zonas seguras del celular (notch, barra de inicio): en la PWA la app ocupa toda la pantalla. */
function readInsets() {
  const el = document.createElement("div");
  el.style.cssText =
    "position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
  document.body.appendChild(el);
  const cs = getComputedStyle(el);
  const r = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  el.remove();
  return r;
}

function readViewport() {
  return { w: window.innerWidth, h: window.innerHeight, ...readInsets() };
}

function useViewport() {
  const [vp, setVp] = useState(readViewport);
  useEffect(() => {
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const next = readViewport();
        setVp((prev) =>
          prev.w === next.w && prev.h === next.h && prev.top === next.top && prev.bottom === next.bottom ? prev : next,
        );
      });
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);
  return vp;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

function usePageHidden() {
  const [hidden, setHidden] = useState(() => document.visibilityState === "hidden");
  useEffect(() => {
    const on = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return hidden;
}

/**
 * Reproductor tipo historias (US-6). Un solo requestAnimationFrame mueve la
 * barra del segmento actual (escribe el style directo, sin setState por
 * frame). Se pausa con el dedo apoyado, la hoja de compartir abierta o la app
 * en segundo plano (R17). Con "reducir movimiento" el avance es manual.
 */
export function WrappedPlayer({ d, viewer, onClose, onReachEnd }: PlayerProps) {
  const slides = d.visibleSlides;
  const [pos, setPos] = useState(0);
  const [held, setHeld] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const hidden = usePageHidden();
  const reduced = usePrefersReducedMotion();
  const { w, h, top: insetTop, bottom: insetBottom } = useViewport();

  const n = slides[pos];
  const isLast = pos === slides.length - 1;
  const paused = held || sheetOpen || hidden;

  // Música (épica, generada en vivo). Arranca con el toque de "Tocá para
  // empezar" o al pasar a la slide 2; se pausa con el reproductor.
  const [muted, setMuted] = useState(readMuted);
  const musicRef = useRef<WrappedMusic | null>(null);
  const music = useCallback(() => (musicRef.current ??= new WrappedMusic(readMuted())), []);
  useEffect(() => () => musicRef.current?.dispose(), []);
  useEffect(() => {
    musicRef.current?.setPaused(paused);
  }, [paused]);
  useEffect(() => {
    if (pos >= 1) music().start();
  }, [pos, music]);
  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    saveMuted(next);
    const mu = music();
    mu.setMuted(next);
    if (!next) mu.start();
  }, [muted, music]);

  // Geometría: 360 px de ancho de diseño escalados al ancho del celular; el
  // alto usa toda la pantalla menos las zonas seguras. El contenido de cada
  // slide mide entre 640 y 932; el pie del botón va adentro de la historia.
  const availH = Math.max(320, h - insetTop - insetBottom);
  const scale = Math.min(w / 360, availH / (MIN_H + FOOT));
  const storyH = availH / scale;
  const footOf = (slide: number) => (hasShare(slide) ? FOOT : 0);
  const contentH = (slide: number) => Math.round(Math.min(MAX_H, Math.max(MIN_H, storyH - footOf(slide))));
  const boxH = contentH(n) + footOf(n);

  const go = useCallback(
    (delta: number) => {
      setPos((p) => Math.min(slides.length - 1, Math.max(0, p + delta)));
    },
    [slides.length],
  );

  // Transición: al cambiar de slide, la anterior queda debajo (quieta) y la
  // nueva entra con una de 3 animaciones que se alternan; al volver, una más
  // corta. Con "reducir movimiento", corte seco.
  const [trans, setTrans] = useState<Trans | null>(null);
  const prevPosRef = useRef(pos);
  useLayoutEffect(() => {
    const prev = prevPosRef.current;
    prevPosRef.current = pos;
    if (prev === pos) return;
    const mu = musicRef.current;
    if (mu) {
      mu.whoosh();
      if (pos > prev && HIT_SLIDES.has(slides[pos])) mu.hit(0.35);
    }
    if (reduced) return;
    const kind: TransKind = pos < prev ? "atras" : FORWARD_KINDS[pos % FORWARD_KINDS.length];
    setTrans({ from: slides[prev], kind, id: pos });
  }, [pos, reduced, slides]);
  useEffect(() => {
    if (!trans) return;
    const t = window.setTimeout(() => setTrans(null), TRANS_MS);
    return () => window.clearTimeout(t);
  }, [trans]);

  // Fin del recorrido → marca como visto.
  const endedRef = useRef(false);
  useEffect(() => {
    if (isLast && !endedRef.current) {
      endedRef.current = true;
      onReachEnd?.();
      musicRef.current?.fadeOut(6);
    }
  }, [isLast, onReachEnd]);

  // Timer del segmento actual.
  const fillRef = useRef<HTMLElement | null>(null);
  const elapsedRef = useRef(0);
  useEffect(() => {
    elapsedRef.current = 0;
  }, [pos]);
  useEffect(() => {
    const fill = fillRef.current;
    const manual = reduced || isLast;
    if (fill && manual) fill.style.transform = "scaleX(1)";
    if (manual || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsedRef.current += now - last;
      last = now;
      const p = Math.min(1, elapsedRef.current / SLIDE_MS);
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;
      if (p >= 1) {
        go(1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pos, paused, reduced, isLast, go]);

  // Gestos: tap 35/65, mantener = pausa, deslizar abajo = cerrar.
  const gesture = useRef<{ x: number; y: number; t: number; timer: number; holding: boolean } | null>(null);
  const isControl = (e: RPointerEvent) => (e.target as HTMLElement).closest("button, a, [data-wr-sheet]") !== null;

  const onPointerDown = (e: RPointerEvent) => {
    if (isControl(e) || sheetOpen) return;
    const g = { x: e.clientX, y: e.clientY, t: performance.now(), timer: 0, holding: false };
    g.timer = window.setTimeout(() => {
      g.holding = true;
      setHeld(true);
    }, HOLD_MS);
    gesture.current = g;
  };
  const onPointerUp = (e: RPointerEvent) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    window.clearTimeout(g.timer);
    if (g.holding) {
      setHeld(false);
      return;
    }
    if (e.clientY - g.y > SWIPE_CLOSE_PX) {
      onClose();
      return;
    }
    // Dentro del toque: el navegador permite arrancar el audio.
    music().start();
    if (Math.abs(e.clientX - g.x) > 40) {
      go(e.clientX < g.x ? 1 : -1);
      return;
    }
    go(e.clientX < w * 0.35 ? -1 : 1);
  };
  const onPointerCancel = () => {
    const g = gesture.current;
    gesture.current = null;
    if (g) window.clearTimeout(g.timer);
    setHeld(false);
  };

  // Teclado.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (sheetOpen) {
        if (e.key === "Escape") setSheetOpen(false);
        return;
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") music().start();
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose, sheetOpen, music]);

  // Precarga lo necesario para compartir cuando el teléfono está libre.
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(() => warmShareImage());
    return () => cancel(id);
  }, []);

  // Bloquea el scroll de fondo mientras está abierto.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const Slide = SLIDES[n];
  const OutSlide = trans ? SLIDES[trans.from] : null;
  const light = SLIDE_IS_LIGHT[n] === true;
  const fg = light ? "#0a0e1a" : "#fff";
  const track = light ? "rgba(10,14,26,.18)" : "rgba(255,255,255,.28)";
  const canShareHere = hasShare(n);

  const openShare = useCallback(() => setSheetOpen(true), []);
  const replay = useCallback(() => setPos(0), []);

  const segments = useMemo(() => slides.map((_, i) => i), [slides]);

  return (
    <div
      className={`wr-root wr-overlay${paused ? " is-paused" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Stability Wrapped 2026"
      data-wr-player=""
      data-wr-slide-n={n}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div style={{ width: 360 * scale, height: boxH * scale, position: "relative", flexShrink: 0 }}>
        <div
          style={{
            width: 360,
            height: boxH,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            position: "absolute",
            left: 0,
            top: 0,
            borderRadius: w > 500 ? 24 : 0,
            overflow: "hidden",
          }}
        >
          <div className={`wr-stage${trans ? ` wr-t-${trans.kind}` : ""}`}>
            {OutSlide && (
              <div className="wr-layer wr-out" aria-hidden="true" inert>
                <div className="wr-static">
                  <FrameFootContext.Provider value={footOf(trans!.from)}>
                    <OutSlide d={d} mode="play" height={contentH(trans!.from)} />
                  </FrameFootContext.Provider>
                </div>
              </div>
            )}
            <div key={`${pos}-${n}`} className="wr-layer wr-in">
              <FrameFootContext.Provider value={footOf(n)}>
                <Slide d={d} mode="play" height={contentH(n)} onShare={openShare} onReplay={replay} />
              </FrameFootContext.Provider>
            </div>
            {trans?.kind === "barrido" && <div key={trans.id} className="wr-sweep" aria-hidden="true" />}
          </div>

          {/* barra de progreso */}
          <div style={{ position: "absolute", left: 16, right: 16, top: 16, display: "flex", gap: 3, zIndex: 20 }} aria-hidden="true">
            {segments.map((i) => (
              <div key={i} className="wr-seg" style={{ background: track }}>
                <i
                  ref={i === pos ? (el) => { fillRef.current = el; } : undefined}
                  style={{ background: fg, transform: i < pos ? "scaleX(1)" : i === pos ? undefined : "scaleX(0)" }}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            aria-label={muted ? "Activar sonido" : "Silenciar"}
            aria-pressed={muted}
            data-wr-action="mute"
            className="wr-iconbtn"
            onClick={toggleMute}
            style={{ position: "absolute", right: 52, top: 24, zIndex: 21, color: fg }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" />
              {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13" />}
            </svg>
          </button>

          <button
            type="button"
            aria-label="Cerrar"
            className="wr-iconbtn"
            onClick={onClose}
            style={{ position: "absolute", right: 10, top: 24, zIndex: 21, color: fg }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          {/* pie dentro de la historia: Compartir (y el aviso del coach) */}
          {canShareHere && (
            <div
              style={{
                position: "absolute",
                left: 16,
                right: 16,
                bottom: 0,
                height: FOOT,
                zIndex: 21,
                display: "flex",
                alignItems: "center",
                justifyContent: viewer === "coach" ? "space-between" : "center",
                gap: 8,
              }}
            >
              {viewer === "coach" && <CoachBadge />}
              <button
                type="button"
                className="wr-btn"
                data-wr-action="share"
                onClick={openShare}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  height: 40,
                  padding: "0 20px",
                  borderRadius: 999,
                  background: light ? "#0a0e1a" : "#fff",
                  color: light ? "#fff" : "#0a0e1a",
                  fontSize: 13,
                  fontWeight: 800,
                  letterSpacing: ".06em",
                  boxShadow: "0 6px 18px rgba(0,0,0,.25)",
                }}
              >
                <ShareIcon size={16} color={light ? "#fff" : "#0a0e1a"} />
                Compartir
              </button>
            </div>
          )}
          {viewer === "coach" && !canShareHere && (
            <div style={{ position: "absolute", left: "50%", bottom: 6, transform: "translateX(-50%)", zIndex: 21 }}>
              <CoachBadge />
            </div>
          )}
        </div>
      </div>

      {sheetOpen && <ShareSheet slide={n} d={d} onClose={() => setSheetOpen(false)} />}
      <p className="sr-only" aria-live="polite">
        Slide {pos + 1} de {slides.length}
      </p>
    </div>
  );
}

function CoachBadge() {
  return (
    <div style={{ background: "rgba(10,14,26,.8)", color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: ".14em", padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap" }}>
      VISTA PREVIA DEL COACH
    </div>
  );
}
