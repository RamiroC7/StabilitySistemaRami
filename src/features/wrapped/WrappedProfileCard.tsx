import { useEffect, useMemo } from "react";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useWrappedStore, wasEligibleOnDevice } from "./wrappedStore";
import { isReleased } from "./config";
import { useWrappedProfileDot } from "./useWrappedProfileDot";

const RED = "#d62f2f";

/**
 * El Wrapped 2026 guardado en el perfil del alumno (specs/stability-wrapped-perfil).
 * Se puede abrir desde el 8/12 y no vence. Abre la misma experiencia que el
 * Inicio (la dibuja WrappedGate, en el layout), así que al cerrar se vuelve
 * al perfil. Liviana: sin dependencias; las slides siguen en su chunk diferido.
 */
export function WrappedProfileCard() {
  const userId = useAuthStore((s) => s.professor?.id);
  const role = useAuthStore((s) => s.professor?.role);
  const status = useWrappedStore((s) => s.status);
  const checked = useWrappedStore((s) => s.checked);
  const storeUser = useWrappedStore((s) => s.userId);
  const loadStatus = useWrappedStore((s) => s.loadStatus);
  const openWrapped = useWrappedStore((s) => s.openWrapped);
  const markProfileVisited = useWrappedStore((s) => s.markProfileVisited);
  const dot = useWrappedProfileDot();

  const isStudent = role === "student" && !!userId;
  const released = isReleased(new Date(), userId);
  const knownEligible = useMemo(() => (userId ? wasEligibleOnDevice(userId) : false), [userId]);

  useEffect(() => {
    if (isStudent && released) void loadStatus(userId);
  }, [isStudent, released, userId, loadStatus]);

  // Entró al Perfil con el puntito prendido: se apaga para siempre.
  useEffect(() => {
    if (dot && userId) markProfileVisited(userId);
  }, [dot, userId, markProfileVisited]);

  if (!isStudent || !released) return null;
  const pending = storeUser !== userId || !checked;
  const show = status ? status.eligible && status.available : pending && knownEligible;
  if (!show) return null;

  const sessions = status?.sessions ?? 0;

  return (
    <button
      type="button"
      onClick={() => openWrapped(false)}
      data-wr-profile-card=""
      aria-label="Ver mi Stability Wrapped 2026"
      className="relative block w-full overflow-hidden rounded-2xl bg-[#0a0e1a] px-5 pb-5 pt-4 text-left text-white shadow-lg ring-1 ring-black/5 transition-transform active:scale-[0.98] dark:ring-white/10"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-70"
        style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.09) 1.2px, transparent 1.3px)", backgroundSize: "9px 9px" }}
      />
      <span aria-hidden="true" className="absolute -bottom-3 -right-14 h-12 w-56 -rotate-[14deg]" style={{ background: RED }} />
      <span aria-hidden="true" className="absolute bottom-12 -right-14 h-2.5 w-56 -rotate-[14deg] bg-white/90" />

      <span className="relative flex items-center gap-2">
        <img
          src="/logo-nuevo-sinfondo.svg"
          alt=""
          width={20}
          height={20}
          decoding="async"
          loading="lazy"
          className="h-5 w-5 rounded-full bg-white p-[2px]"
        />
        <span className="text-[10px] font-extrabold tracking-[0.18em]">
          STABILITY WRAPPED <span style={{ color: RED }}>2026</span>
        </span>
      </span>

      <span className="relative mt-3 block text-[34px] font-black uppercase leading-[0.9] tracking-tight">
        Tu año,
        <br />
        en datos<span style={{ color: RED }}>.</span>
      </span>

      <span className="relative mt-2 block text-xs font-semibold text-slate-300">
        {sessions > 0 ? `${sessions} ${sessions === 1 ? "sesión" : "sesiones"} · ` : ""}13 historias
      </span>

      <span className="relative mt-4 inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-[11px] font-extrabold tracking-[0.14em] text-[#0a0e1a]">
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2 1l7 4-7 4z" fill={RED} />
        </svg>
        VER MI WRAPPED
      </span>
    </button>
  );
}
