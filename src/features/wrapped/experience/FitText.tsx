import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

interface FitTextProps {
  children: ReactNode;
  /** Tamaño de diseño (px). */
  max: number;
  /** Tamaño mínimo legible (px). Si ni así entra, se recorta con "…". */
  min: number;
  /** Líneas permitidas. */
  lines?: number;
  /** Interlineado (multiplicador). */
  lh?: number;
  /** Alto máximo (px) del bloque: el texto se achica antes que crecer más. */
  maxH?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Achica el texto hasta que entra en su caja (US-4). Mide con
 * scrollWidth/scrollHeight, búsqueda binaria de 7 pasos: nada por frame.
 * Se vuelve a medir si cambia el tamaño del contenedor o cargan las fuentes.
 * `data-fit` / `data-clamped` los usan los e2e de desbordes.
 */
export function FitText({ children, max, min, lines = 1, lh = 0.92, maxH, className = "", style }: FitTextProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Con interlineado < 1 los glifos (Anton) asoman fuera de la caja de
    // línea y suman a scrollHeight: margen de 0,4em, menos que una línea extra.
    const tooTall = (size: number) =>
      el.scrollHeight > Math.min(size * lh * lines, maxH ?? Infinity) + size * 0.4;

    const fits = (size: number) => {
      el.style.fontSize = `${size}px`;
      const widthOk = el.scrollWidth <= el.clientWidth + 1;
      if (lines === 1 && maxH === undefined) return widthOk;
      return widthOk && !tooTall(size);
    };

    const fit = () => {
      // Oculto (display:none o sin layout todavía): medir daría "entra todo".
      if (el.clientWidth === 0) return;
      el.dataset.clamped = "0";
      el.style.removeProperty("-webkit-line-clamp");
      if (fits(max)) return;
      if (!fits(min)) {
        el.style.fontSize = `${min}px`;
        el.dataset.clamped = "1";
        if (lines > 1) el.style.setProperty("-webkit-line-clamp", String(lines));
        return;
      }
      let lo = min;
      let hi = max;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      el.style.fontSize = `${Math.floor(lo)}px`;
    };

    fit();
    let raf = 0;
    const refit = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    const ro = new ResizeObserver(refit);
    if (el.parentElement) ro.observe(el.parentElement);
    // Una medición más con el layout ya asentado, y otra cada vez que termina
    // de cargar una fuente (Anton/Inter cambian el ancho del texto).
    refit();
    const fonts = document.fonts;
    fonts?.ready.then(fit).catch(() => {});
    fonts?.addEventListener?.("loadingdone", refit);
    // Red de seguridad: a veces la fuente se aplica después de medir sin que
    // dispare ningún evento. Si en ese momento desborda, se vuelve a ajustar.
    const check = () => {
      if (el.dataset.clamped === "1" || el.clientWidth === 0) return;
      const size = parseFloat(el.style.fontSize) || max;
      const over =
        el.scrollWidth > el.clientWidth + 1 || ((lines > 1 || maxH !== undefined) && tooTall(size));
      if (over) fit();
    };
    const timers = [150, 600, 1500].map((ms) => window.setTimeout(check, ms));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      fonts?.removeEventListener?.("loadingdone", refit);
    };
  }, [children, max, min, lines, lh, maxH]);

  return (
    <div
      ref={ref}
      className={`wr-fit ${className}`}
      data-fit=""
      data-lines={lines}
      style={{
        fontSize: max,
        lineHeight: lh,
        maxHeight: lines > 1 ? `${lh * lines}em` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
