import { useContext, type CSSProperties, type ReactNode } from "react";
import { FrameFootContext } from "./frameFoot";
import type { WrappedData } from "../schema";

export const C = {
  ink: "#0a0e1a",
  navy: "#1a2340",
  red: "#d62f2f",
  blue: "#3b6fd6",
  cream: "#f4f2ee",
  slate: "#94a3b8",
  soft: "#d0d0d0",
  muted: "#5a6274",
} as const;

export type SlideMode = "play" | "share";

export interface SlideProps {
  d: WrappedData;
  mode: SlideMode;
  onShare?: () => void;
  onReplay?: () => void;
  height: number;
}

/** Marca arriba de cada slide (en el reproductor la barra de progreso va encima). */
export function Brand({ dark, mode }: { dark?: boolean; mode: SlideMode }) {
  const fg = dark ? C.ink : "#fff";
  return (
    <div
      style={{
        position: "absolute",
        left: 16,
        right: mode === "play" ? 64 : 16,
        top: 30,
        zIndex: 5,
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      <img
        src="/logo-nuevo-sinfondo.svg"
        alt=""
        width={24}
        height={24}
        decoding="async"
        style={{ width: 24, height: 24, borderRadius: "50%", background: "#fff", padding: 2, flexShrink: 0 }}
      />
      <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".18em", color: fg, whiteSpace: "nowrap" }}>
        STABILITY WRAPPED <span style={{ color: C.red }}>2026</span>
      </span>
      {mode === "share" && (
        <span style={{ marginLeft: "auto", fontSize: 10, fontWeight: 800, letterSpacing: ".12em", color: fg, opacity: 0.75 }}>
          @STABILITY.AR
        </span>
      )}
    </div>
  );
}

interface FrameProps {
  bg: string;
  dark?: boolean;
  dots?: "light" | "dark" | "none";
  className?: string;
  mode: SlideMode;
  height: number;
  label: string;
  children: ReactNode;
}

/** Marco común: fondo, puntos animados, marca. 360 px de ancho, alto flexible. */
export function Frame({ bg, dark, dots = "light", className = "", mode, height, label, children }: FrameProps) {
  const foot = useContext(FrameFootContext);
  return (
    <section
      className={`wr-slide ${className}`}
      aria-label={label}
      data-wr-slide=""
      style={{ height: height + foot, background: bg, color: dark ? C.ink : "#fff" }}
    >
      {dots !== "none" && (
        <div className={dots === "dark" ? "w-dots-dark" : "w-dots"} style={{ position: "absolute", inset: 0 }} />
      )}
      <Brand dark={dark} mode={mode} />
      {foot > 0 ? <div style={{ position: "absolute", left: 0, right: 0, top: 0, height }}>{children}</div> : children}
    </section>
  );
}

export function Chip({ children, bg = C.red, color = "#fff", outline, style }: {
  children: ReactNode;
  bg?: string;
  color?: string;
  outline?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className="wr-chip"
      style={{
        background: outline ? "transparent" : bg,
        color: outline ?? color,
        border: outline ? `1.5px solid ${outline}` : undefined,
        padding: outline ? "5px 10px" : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Cinta diagonal con texto en loop. `top` en % del alto de la slide. */
const NBSP = String.fromCharCode(160);

export function Tape({ text, top, rotate, bg = C.red, color = "#fff", size = 20, reverse, z }: {
  text: string;
  top: string;
  rotate: number;
  bg?: string;
  color?: string;
  size?: number;
  reverse?: boolean;
  z?: number;
}) {
  const content = `${Array.from({ length: 6 }, () => text).join(" ")}${NBSP}`;
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        left: -70,
        right: -70,
        top,
        transform: `rotate(${rotate}deg)`,
        background: bg,
        color,
        padding: "8px 0",
        overflow: "hidden",
        whiteSpace: "nowrap",
        zIndex: z,
      }}
    >
      <div className={`${reverse ? "w-tape-rev" : "w-tape"} wr-anton`} style={{ fontSize: size, letterSpacing: ".06em", lineHeight: 1.2 }}>
        {content}
        {content}
      </div>
    </div>
  );
}

export function ShareIcon({ size = 18, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
    </svg>
  );
}

export function BandIconSvg({ icon, color = "#fff" }: { icon: "sunrise" | "sun" | "sunset" | "moon"; color?: string }) {
  const common = { width: 16, height: 16, viewBox: "0 0 64 64", fill: "none", stroke: color, strokeWidth: 5, strokeLinecap: "round" as const, "aria-hidden": true };
  switch (icon) {
    case "sunrise":
      return <svg {...common}><path d="M6 46h52M18 46a14 14 0 0 1 28 0M32 12v8M13 22l6 6M51 22l-6 6" /></svg>;
    case "sun":
      return <svg {...common}><circle cx="32" cy="32" r="11" /><path d="M32 6v7M32 51v7M6 32h7M51 32h7M13 13l5 5M46 46l5 5M51 13l-5 5M18 46l-5 5" /></svg>;
    case "sunset":
      return <svg {...common}><path d="M6 46h52M18 46a14 14 0 0 1 28 0M32 30v-14M24 22l8 8 8-8" /></svg>;
    case "moon":
      return <svg {...common}><path d="M44 40A18 18 0 0 1 28 12a20 20 0 1 0 24 24 18 18 0 0 1-8 4z" /></svg>;
  }
}
