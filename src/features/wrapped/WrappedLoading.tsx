import antonUrl from "@fontsource/anton/files/anton-latin-400-normal.woff2?url";

/**
 * Pantalla de carga del Wrapped (US-1), con el mismo lenguaje visual que las
 * slides ("Póster Impacto"): fondo navy con puntos, Anton enorme, cintas
 * diagonales y la barra de segmentos de las historias.
 *
 * Vive fuera del chunk diferido porque también es el fallback de Suspense
 * mientras baja el código del Wrapped: sin dependencias, CSS en línea. De
 * Anton solo trae la URL; la fuente se baja cuando esta pantalla aparece.
 */
const NAVY = "#1a2340";
const INK = "#0a0e1a";
const RED = "#d62f2f";
const SEGMENTS = 13;

const CSS = `
@font-face{font-family:WrLoadAnton;font-style:normal;font-weight:400;font-display:swap;src:url(${antonUrl}) format("woff2");}
[data-wr-loading] .wrl-a{font-family:WrLoadAnton,Anton,Impact,"Arial Narrow",sans-serif;font-weight:400;}
@keyframes wrlDots{from{background-position:0 0}to{background-position:90px 90px}}
@keyframes wrlRise{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@keyframes wrlSlam{0%{opacity:0;transform:scale(2.4)}60%{opacity:1;transform:scale(.95)}100%{opacity:1;transform:none}}
@keyframes wrlTape{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes wrlSeg{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
@keyframes wrlBlink{0%,100%{opacity:1}50%{opacity:.25}}
[data-wr-loading] .wrl-rise{animation:wrlRise .7s cubic-bezier(.2,.8,.2,1) both}
[data-wr-loading] .wrl-slam{animation:wrlSlam .7s cubic-bezier(.2,.9,.3,1) .35s both}
[data-wr-loading] .wrl-seg>i{display:block;height:100%;width:100%;transform-origin:left;transform:scaleX(0);animation:wrlSeg 3.9s linear infinite}
@media (prefers-reduced-motion:reduce){[data-wr-loading] *{animation:none!important}[data-wr-loading] .wrl-seg>i{transform:scaleX(.5)}}
`;

function Tape({ text, top, rotate, bg, color, reverse }: { text: string; top: string; rotate: number; bg: string; color: string; reverse?: boolean }) {
  const content = Array.from({ length: 8 }, () => text).join(" ");
  return (
    <div
      aria-hidden="true"
      style={{ position: "absolute", left: -70, right: -70, top, transform: `rotate(${rotate}deg)`, background: bg, color, padding: "8px 0", overflow: "hidden", whiteSpace: "nowrap" }}
    >
      <span
        className="wrl-a"
        style={{ display: "inline-block", fontSize: 20, letterSpacing: ".04em", animation: `wrlTape 16s linear infinite${reverse ? " reverse" : ""}` }}
      >
        {content} {content}
      </span>
    </div>
  );
}

/** `leaving`: se desvanece mostrando la primera slide, que ya está debajo. */
export function WrappedLoading({ leaving = false, fadeMs = 450 }: { leaving?: boolean; fadeMs?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Armando tu Wrapped 2026"
      aria-hidden={leaving || undefined}
      data-wr-loading={leaving ? "leaving" : ""}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 210,
        background: NAVY,
        color: "#fff",
        overflow: "hidden",
        fontFamily: "Inter, system-ui, sans-serif",
        opacity: leaving ? 0 : 1,
        transition: `opacity ${fadeMs}ms ease`,
        pointerEvents: leaving ? "none" : undefined,
      }}
    >
      <style>{CSS}</style>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "radial-gradient(rgba(255,255,255,.09) 1.2px, transparent 1.3px)",
          backgroundSize: "9px 9px",
          animation: "wrlDots 9s linear infinite",
        }}
      />

      <div
        style={{
          position: "relative",
          height: "100%",
          maxWidth: 480,
          margin: "0 auto",
          padding: "calc(env(safe-area-inset-top,0px) + 28px) 24px calc(env(safe-area-inset-bottom,0px) + 28px)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* marca, igual que en las slides */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <img
            src="/logo-nuevo-sinfondo.svg"
            alt=""
            width={24}
            height={24}
            decoding="async"
            style={{ width: 24, height: 24, borderRadius: "50%", background: "#fff", padding: 2 }}
          />
          <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".18em", whiteSpace: "nowrap" }}>
            STABILITY WRAPPED <span style={{ color: RED }}>2026</span>
          </span>
        </div>

        <div style={{ flex: 1, minHeight: 24, maxHeight: 90 }} />

        <div className="wrl-rise" style={{ alignSelf: "flex-start", background: RED, padding: "6px 10px", borderRadius: 3, fontSize: 11, fontWeight: 800, letterSpacing: ".18em" }}>
          TU AÑO, EN DATOS
        </div>
        <div className="wrl-a" style={{ marginTop: 18, fontSize: "clamp(72px, 25vw, 112px)", lineHeight: 0.88, letterSpacing: "-.02em" }}>
          <div className="wrl-rise" style={{ animationDelay: ".08s" }}>ARMANDO</div>
          <div className="wrl-rise" style={{ animationDelay: ".18s" }}>TU</div>
          <div className="wrl-slam" style={{ color: RED, textShadow: `6px 6px 0 ${INK}`, transformOrigin: "left center" }}>
            2026<span style={{ animation: "wrlBlink 1.2s ease-in-out infinite" }}>.</span>
          </div>
        </div>

        <div style={{ flex: 1 }} />

        {/* barra de segmentos, como las historias */}
        <div aria-hidden="true" style={{ display: "flex", gap: 3 }}>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <div key={i} className="wrl-seg" style={{ flex: 1, height: 3, borderRadius: 2, overflow: "hidden", background: "rgba(255,255,255,.22)" }}>
              <i style={{ background: "#fff", animationDelay: `${(i * 0.3).toFixed(1)}s` }} />
            </div>
          ))}
        </div>
        <div style={{ marginTop: 10, fontSize: 11, fontWeight: 800, letterSpacing: ".18em", color: "#94a3b8" }}>CARGANDO TUS DATOS…</div>
      </div>

      <Tape text="STABILITY WRAPPED 2026 ✕" top="63%" rotate={-11} bg={RED} color="#fff" />
      <Tape text="EL PROGRESO NO SE IMPROVISA ·" top="73%" rotate={7} bg="#fff" color={INK} reverse />
    </div>
  );
}
