import { createRoot } from "react-dom/client";
import antonUrl from "@fontsource/anton/files/anton-latin-400-normal.woff2?url";
import type { WrappedData } from "../schema";
import { SLIDES } from "./slides/registry";

/** Tamaño de diseño de la imagen: 360×640 a 3x = 1080×1920 (formato historia), JPEG. */
const W = 360;
const H = 640;
const RATIO = 3;

const INTER_CSS =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&display=swap";

let fontCssPromise: Promise<string> | null = null;

async function toDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`font ${res.status}`);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

/**
 * CSS de fuentes embebidas para la imagen. Anton viene del propio chunk (sin
 * red si ya se cargó). Inter se intenta embeber desde Google Fonts (solo el
 * subset latin); si falla, la imagen usa la fuente de sistema para los textos
 * chicos y Anton para todo lo grande.
 */
function fontEmbedCss(): Promise<string> {
  if (!fontCssPromise) {
    fontCssPromise = (async () => {
      const parts: string[] = [];
      try {
        const anton = await toDataUrl(antonUrl);
        parts.push(`@font-face{font-family:Anton;font-style:normal;font-weight:400;src:url(${anton}) format("woff2");}`);
      } catch {
        /* sin Anton embebida: usa la ya cargada en el documento */
      }
      try {
        const css = await (await fetch(INTER_CSS)).text();
        const blocks = css.split("/* latin */").slice(1).map((b) => b.split("}")[0] + "}");
        for (const b of blocks) {
          const m = /url\((https:[^)]+\.woff2)\)/.exec(b);
          if (!m) continue;
          const data = await toDataUrl(m[1]);
          parts.push(b.replace(m[1], data));
        }
      } catch {
        /* Inter no disponible (sin red): fuente de sistema */
      }
      return parts.join("\n");
    })();
  }
  return fontCssPromise;
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

async function waitImages(node: HTMLElement) {
  const imgs = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) =>
      img.complete ? Promise.resolve() : new Promise<void>((r) => {
        img.onload = () => r();
        img.onerror = () => r();
      }),
    ),
  );
}

/** Precarga fuentes y librería (en idle, al abrir el reproductor) para que compartir tarde < 2 s. */
export function warmShareImage(): void {
  void fontEmbedCss();
  void import("html-to-image");
}

/**
 * Dibuja la slide `n` en su versión estática (sin animaciones, con marca y
 * @stability.ar) fuera de pantalla y la convierte en PNG de 1080×1920.
 */
export async function renderShareImage(n: number, d: WrappedData): Promise<Blob> {
  const Slide = SLIDES[n];
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${W}px;height:${H}px;pointer-events:none;`;
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    root.render(
      <div className="wr-root wr-static" style={{ width: W, height: H }}>
        <Slide d={d} mode="share" height={H} />
      </div>,
    );
    // Arranca a preparar fuentes y librería mientras React pinta.
    const libs = Promise.all([import("html-to-image"), fontEmbedCss()]);
    await new Promise((r) => setTimeout(r, 0));
    await document.fonts?.ready;
    await waitImages(host);
    await nextFrame();
    await nextFrame();

    const node = host.firstElementChild as HTMLElement;
    const [{ toCanvas }, fontCss] = await libs;
    const opts = {
      width: W,
      height: H,
      pixelRatio: RATIO,
      canvasWidth: W * RATIO,
      canvasHeight: H * RATIO,
      backgroundColor: "#0a0e1a",
      fontEmbedCSS: fontCss || undefined,
      cacheBust: false,
    };
    // Safari: el primer render de foreignObject a veces sale sin fuentes.
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    if (isSafari) await toCanvas(node, opts).catch(() => null);
    const canvas = await toCanvas(node, opts);
    // JPEG: codifica ~5x más rápido que PNG y pesa ~5x menos; Instagram lo recomprime igual.
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.92));
    if (!blob) throw new Error("No se pudo generar la imagen");
    return blob;
  } finally {
    root.unmount();
    host.remove();
  }
}
