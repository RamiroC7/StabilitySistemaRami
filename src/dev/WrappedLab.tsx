/* eslint-disable react-refresh/only-export-components -- página de laboratorio, sin HMR */
/**
 * Laboratorio del Wrapped SOLO para desarrollo: se abre en /wrapped-lab.html
 * con `npm run dev`. No entra al build (vite solo construye index.html).
 *
 *   ?f=tipico|extremo|minimo|tardeExcelente   fixture sintético
 *   ?f=json                                    lee el JSON de localStorage "wrapped-lab-json"
 *   ?mode=grid&h=640                           todas las slides quietas, lado a lado
 *   ?mode=play                                 el reproductor completo
 *   ?mode=perfil&theme=dark                     tarjeta del perfil (abre el Wrapped)
 *   ?mode=app                                  Inicio + Perfil reales con la barra (puntito rojo; ?reset=1 lo vuelve a prender)
 *   ?mode=loading                              pantalla de carga del Wrapped
 *   ?mode=share&n=13                           genera la imagen 1080×1920 de la slide n
 */
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/anton/latin-400.css";
import "../features/wrapped/experience/wrapped.css";
import "../index.css";
import { WRAPPED_FIXTURES } from "../features/wrapped/fixtures";
import { parseWrapped } from "../features/wrapped/schema";
import WrappedExperience from "../features/wrapped/experience/WrappedExperience";
import { SLIDES } from "../features/wrapped/experience/slides/registry";
import { WrappedLoading } from "../features/wrapped/WrappedLoading";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import TrainingLayout from "../features/training/TrainingLayout";
import TrainingHome from "../features/training/TrainingHome";
import TrainingProfile from "../features/training/TrainingProfile";
import { useWrappedStore } from "../features/wrapped/wrappedStore";
import { useAuthStore } from "../features/auth/store/authStore";
import { renderShareImage } from "../features/wrapped/experience/renderShareImage";

const q = new URLSearchParams(location.search);
const f = q.get("f") ?? "tipico";
const raw = f === "json" ? JSON.parse(localStorage.getItem("wrapped-lab-json") ?? "null") : WRAPPED_FIXTURES[f as keyof typeof WRAPPED_FIXTURES];
const parsed = parseWrapped(raw);

/** Lista de textos que se salen de su caja o de la slide (lo usa la auditoría). */
function findOverflow(): string[] {
  const out: string[] = [];
  document.querySelectorAll<HTMLElement>("[data-wr-slide]").forEach((slide) => {
    const label = slide.getAttribute("aria-label") ?? "?";
    const box = slide.getBoundingClientRect();
    slide.querySelectorAll<HTMLElement>("[data-fit]").forEach((el) => {
      if (el.dataset.clamped !== "1" && el.scrollWidth > el.clientWidth + 1) out.push(`${label}: desborda "${el.textContent}"`);
    });
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const t = walker.currentNode as Text;
      const parent = t.parentElement;
      if (!t.textContent?.trim() || !parent || parent.closest("[aria-hidden=true], .wr-clamp1, .wr-clamp2, [data-clamped=\"1\"]")) continue;
      const r = document.createRange();
      r.selectNodeContents(t);
      const rect = r.getBoundingClientRect();
      if (rect.width === 0) continue;
      if (rect.left < box.left - 1 || rect.right > box.right + 1 || rect.top < box.top - 1 || rect.bottom > box.bottom + 1) {
        out.push(`${label}: fuera de la slide "${t.textContent.trim().slice(0, 40)}"`);
      }
    }
  });
  return out;
}
(window as unknown as { __wrappedOverflow: () => string[] }).__wrappedOverflow = findOverflow;

function Grid() {
  const h = Number(q.get("h") ?? 720);
  if (!parsed || parsed.kind !== "ok") return <p>Fixture inválido</p>;
  const d = parsed.data;
  return (
    <div className="wr-root wr-static" style={{ display: "flex", flexWrap: "wrap", gap: 24, padding: 24, background: "#e5e7eb" }}>
      {d.visibleSlides.map((n) => {
        const S = SLIDES[n];
        return (
          <div key={n} style={{ borderRadius: 20, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.2)" }}>
            <S d={d} mode="play" height={h} />
          </div>
        );
      })}
    </div>
  );
}

function Share() {
  const n = Number(q.get("n") ?? 13);
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!parsed || parsed.kind !== "ok") return;
    const t0 = performance.now();
    renderShareImage(n, parsed.data)
      .then((b) => {
        console.info(`[lab] imagen ${b.size} bytes en ${Math.round(performance.now() - t0)} ms`);
        setUrl(URL.createObjectURL(b));
      })
      .catch((e: unknown) => setErr(String(e)));
  }, [n]);
  if (err) return <pre>{err}</pre>;
  return url ? <img src={url} alt="" data-lab-share="" style={{ width: 360, height: 640 }} /> : <p>Generando…</p>;
}

function Perfil() {
  const open = useWrappedStore((s) => s.open);
  const close = useWrappedStore((s) => s.closeWrapped);
  const dark = q.get("theme") === "dark";
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark">
      {/* El perfil REAL del alumno (sin sesión: datos vacíos) */}
      <TrainingProfile />
      {open && <WrappedExperience viewer="student" preload={parsed} onClose={close} />}
    </div>
  );
}

function Lab() {
  const mode = q.get("mode") ?? "grid";
  if (mode === "share") return <Share />;
  if (mode === "loading") return <WrappedLoading />;
  if (mode === "app") {
    if (q.get("reset") === "1") localStorage.removeItem("stability-wrapped-2026-profile-visited:lab");
    localStorage.setItem("stability-wrapped-2026-seen:lab", "1");
    localStorage.setItem("stability-wrapped-2026-eligible:lab", "1");
    useAuthStore.setState({ professor: { id: "lab", role: "student", firstName: "Máximo", lastName: "Fini" } } as never);
    useWrappedStore.setState({ userId: "lab", status: { eligible: true, available: true, featured: true, seen: true, sessions: 42 }, checked: true });
    return (
      <MemoryRouter initialEntries={["/entrenamiento"]}>
        <Routes>
          <Route path="/entrenamiento" element={<TrainingLayout />}>
            <Route index element={<TrainingHome />} />
            <Route path="perfil" element={<TrainingProfile />} />
            <Route path="*" element={<p className="p-6">Solo Inicio y Perfil en el laboratorio.</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  }
  if (mode === "perfil") {
    // Alumno y estado simulados: sin sesión ni requests.
    useAuthStore.setState({ professor: { id: "lab", role: "student", firstName: "Máximo", lastName: "Fini" } } as never);
    useWrappedStore.setState({ userId: "lab", status: { eligible: true, available: true, featured: false, seen: true, sessions: 42 }, checked: true });
    return <Perfil />;
  }
  if (mode === "play") {
    return <WrappedExperience viewer="student" preload={parsed} onClose={() => location.reload()} />;
  }
  return <Grid />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Lab />
  </StrictMode>,
);
