import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useAuthStore } from "@/features/auth/store/authStore";
import { AppSplash } from "@/components/layout/AppSplash";
import { useWrappedStore, wasSeenOnDevice } from "./wrappedStore";
import { WrappedLoading } from "./WrappedLoading";
import { isWithinWindow, LOADING_FADE_MS, LOADING_SCREEN_MANUAL_MS, LOADING_SCREEN_MIN_MS } from "./config";

// Chunk diferido (R1/R2): slides, CSS, Anton y el generador de imágenes.
const WrappedExperience = lazy(() => import("./experience/WrappedExperience"));

/** Si la consulta tarda más que esto, se muestra el inicio igual. */
const SPLASH_MAX_MS = 3000;

/**
 * Montado en el layout del alumno. En la ventana de lanzamiento, si hay Wrapped
 * y no lo vio, lo abre solo una vez por sesión (US-1). Fuera de la ventana no
 * consulta nada al abrir la app. También muestra el Wrapped cuando se abre a
 * mano (tarjeta del Inicio o del Perfil).
 * Las rutas de entrenamiento en curso (/dia, /mood, /completado) no usan este
 * layout, así que nunca interrumpe una sesión.
 *
 * Orden de carga al abrir la app: splash de Stability (el mismo de la PWA y
 * de RequireAuth) mientras se consulta → pantalla de carga del Wrapped (al
 * menos LOADING_SCREEN_MIN_MS, mientras bajan en paralelo el código y los
 * datos) → fundido a la primera slide. La pantalla de carga es una sola
 * instancia todo el tiempo (no se reinicia su animación) y queda encima del
 * reproductor hasta que este está listo.
 */
export function WrappedGate() {
  const userId = useAuthStore((s) => s.professor?.id);
  const role = useAuthStore((s) => s.professor?.role);
  const status = useWrappedStore((s) => s.status);
  const checked = useWrappedStore((s) => s.checked);
  const open = useWrappedStore((s) => s.open);
  const autoOpened = useWrappedStore((s) => s.autoOpened);
  const loadStatus = useWrappedStore((s) => s.loadStatus);
  const openWrapped = useWrappedStore((s) => s.openWrapped);
  const closeWrapped = useWrappedStore((s) => s.closeWrapped);
  const markSeenLocal = useWrappedStore((s) => s.markSeenLocal);
  const loader = useWrappedStore((s) => s.loader);
  const openedAt = useWrappedStore((s) => s.openedAt);
  const openedAuto = useWrappedStore((s) => s.openedAuto);
  const prefetched = useWrappedStore((s) => s.prefetched);
  const revealWrapped = useWrappedStore((s) => s.revealWrapped);
  const finishReveal = useWrappedStore((s) => s.finishReveal);
  const [splashExpired, setSplashExpired] = useState(false);

  const isStudent = role === "student" && !!userId;
  const seenOnDevice = useMemo(() => (userId ? wasSeenOnDevice(userId) : false), [userId]);
  const inWindow = isWithinWindow(new Date(), userId);
  const shouldAutoOpen = !!status && status.eligible && status.featured && !status.seen && !autoOpened;
  const waiting = isStudent && !checked && !autoOpened && !seenOnDevice && !splashExpired && inWindow;

  useEffect(() => {
    if (isStudent && inWindow) void loadStatus(userId);
  }, [isStudent, inWindow, userId, loadStatus]);

  useEffect(() => {
    if (shouldAutoOpen && !open) openWrapped(true);
  }, [shouldAutoOpen, open, openWrapped]);

  useEffect(() => {
    if (!waiting) return;
    const t = window.setTimeout(() => setSplashExpired(true), SPLASH_MAX_MS);
    return () => window.clearTimeout(t);
  }, [waiting]);

  // Fundido de la pantalla de carga a la primera slide.
  useEffect(() => {
    if (loader !== "leaving") return;
    const t = window.setTimeout(finishReveal, LOADING_FADE_MS);
    return () => window.clearTimeout(t);
  }, [loader, finishReveal]);

  // Al abrirse solo, la pantalla de carga se ve completa; desde el Perfil, más corta.
  const holdUntil = openedAt + (openedAuto ? LOADING_SCREEN_MIN_MS : LOADING_SCREEN_MANUAL_MS);
  // Respuesta recibida y hay que abrirlo: sin un cuadro del inicio en el medio.
  const showLoader = shouldAutoOpen || (open && loader !== "off");

  return (
    <>
      {open && (
        <Suspense fallback={null}>
          <WrappedExperience
            viewer="student"
            prefetched={prefetched ?? undefined}
            holdUntil={holdUntil}
            hideLoading
            onReady={revealWrapped}
            onClose={closeWrapped}
            onSeen={markSeenLocal}
          />
        </Suspense>
      )}
      {showLoader ? (
        <WrappedLoading leaving={open && loader === "leaving"} fadeMs={LOADING_FADE_MS} />
      ) : waiting ? (
        <AppSplash overlay />
      ) : null}
    </>
  );
}
