import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { WrappedData } from "../schema";
import { renderShareImage } from "./renderShareImage";
import { C } from "./parts";

interface ShareSheetProps {
  slide: number;
  d: WrappedData;
  onClose: () => void;
}

type Dest = "instagram" | "whatsapp" | "save" | "more";

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Hoja de compartir estilo Spotify (US-5): vista previa en formato historia y
 * destinos. La imagen se genera al abrir la hoja, así `navigator.share` sale
 * directo del toque (iOS lo exige). En la web, Instagram y WhatsApp abren el
 * menú del teléfono con la imagen ya cargada.
 */
export function ShareSheet({ slide, d, onClose }: ShareSheetProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let alive = true;
    let url: string | null = null;
    renderShareImage(slide, d)
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setPreview(url);
        setFile(new File([blob], `stability-wrapped-2026-${slide}.jpg`, { type: "image/jpeg" }));
      })
      .catch((err) => {
        console.error("[wrapped] no se pudo generar la imagen", err);
        if (alive) setFailed(true);
      });
    closeRef.current?.focus();
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [slide, d]);

  const canShareFiles =
    file !== null && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

  const act = async (dest: Dest) => {
    if (!file) return;
    if (dest === "save" || !canShareFiles) {
      download(file, file.name);
      toast.success("Imagen guardada: subila a tu historia");
      return;
    }
    try {
      await navigator.share({ files: [file], title: "Mi Stability Wrapped 2026" });
    } catch (err) {
      if ((err as DOMException)?.name !== "AbortError") {
        download(file, file.name);
        toast.success("Imagen guardada: subila a tu historia");
      }
    }
  };

  const dests: { id: Dest; label: string; bg: string; icon: ReactNode }[] = [
    {
      id: "instagram",
      label: "Historias",
      bg: "linear-gradient(45deg,#f9a825,#e1306c 50%,#833ab4)",
      icon: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="#fff" />
        </svg>
      ),
    },
    {
      id: "whatsapp",
      label: "WhatsApp",
      bg: "#25d366",
      icon: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
        </svg>
      ),
    },
    {
      id: "save",
      label: "Guardar",
      bg: "#2a3350",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
      ),
    },
    {
      id: "more",
      label: "Más",
      bg: "#2a3350",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compartir"
      data-wr-sheet=""
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      style={{ position: "absolute", inset: 0, zIndex: 30, background: "rgba(5,7,13,.72)", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}
    >
      <button type="button" aria-label="Cerrar" onClick={onClose} style={{ flex: 1, background: "transparent", border: 0 }} />
      <div className="wr-sheet" style={{ background: "#121829", borderRadius: "20px 20px 0 0", padding: "14px 20px calc(20px + env(safe-area-inset-bottom,0px))", color: "#fff" }}>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: "rgba(255,255,255,.25)", margin: "0 auto 14px" }} />
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
          <div style={{ width: 150, height: 267, borderRadius: 12, overflow: "hidden", background: C.ink, boxShadow: "0 12px 30px rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {preview ? (
              <img src={preview} alt="Vista previa de la imagen para compartir" width={150} height={267} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : failed ? (
              <span style={{ fontSize: 12, color: C.slate, padding: 12, textAlign: "center" }}>No pudimos armar la imagen. Probá de nuevo.</span>
            ) : (
              <span className="w-blink" style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".14em", color: C.slate }}>PREPARANDO…</span>
            )}
          </div>
        </div>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: ".14em", color: C.slate, textAlign: "center", marginBottom: 14 }}>COMPARTIR EN</div>
        <div style={{ display: "flex", justifyContent: "space-around", gap: 8 }}>
          {dests.map((x) => (
            <button
              key={x.id}
              type="button"
              className="wr-btn"
              data-wr-dest={x.id}
              disabled={!file}
              onClick={() => void act(x.id)}
              style={{ background: "transparent", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: file ? 1 : 0.4, width: 68 }}
            >
              <span style={{ width: 56, height: 56, borderRadius: "50%", background: x.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>{x.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{x.label}</span>
            </button>
          ))}
        </div>
        <button ref={closeRef} type="button" className="wr-btn" onClick={onClose} style={{ marginTop: 18, width: "100%", height: 46, borderRadius: 999, background: "rgba(255,255,255,.08)", color: "#fff", fontSize: 14, fontWeight: 700 }}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
