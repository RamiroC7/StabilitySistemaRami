import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useAuthStore } from "@/features/auth/store/authStore";
import { AppSplash } from "@/components/layout/AppSplash";
import { useWrappedStore, wasSeenOnDevice } from "./wrappedStore";
import { WrappedLoading } from "./WrappedLoading";
import { isWithinWindow } from "./config";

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
 * de RequireAuth) mientras se consulta → pantalla de carga del Wrapped →
 * slides. Así no se ve el inicio un instante antes de que aparezca el Wrapped.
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

  if (open) {
    return (
      <Suspense fallback={<WrappedLoading />}>
        <WrappedExperience viewer="student" onClose={closeWrapped} onSeen={markSeenLocal} />
      </Suspense>
    );
  }
  // Respuesta recibida y hay que abrirlo: sin un cuadro del inicio en el medio.
  if (shouldAutoOpen) return <WrappedLoading />;
  if (waiting) return <AppSplash overlay />;
  return null;
}
