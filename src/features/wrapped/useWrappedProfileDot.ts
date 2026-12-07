import { useAuthStore } from "@/features/auth/store/authStore";
import { useWrappedStore, wasEligibleOnDevice, wasProfileVisited, wasSeenOnDevice } from "./wrappedStore";

/**
 * Puntito rojo en la pestaña Perfil (specs/stability-wrapped-perfil, US-4):
 * aparece después de que el alumno vio su Wrapped (para que sepa que quedó
 * guardado en el Perfil) y se apaga para siempre la primera vez que entra al
 * Perfil con el puntito prendido. Sin requests: usa el estado ya cargado o lo
 * que recuerda el dispositivo.
 */
export function useWrappedProfileDot(): boolean {
  const userId = useAuthStore((s) => s.professor?.id);
  const role = useAuthStore((s) => s.professor?.role);
  const status = useWrappedStore((s) => s.status);
  const storeUser = useWrappedStore((s) => s.userId);
  const cleared = useWrappedStore((s) => s.profileDotCleared);

  if (role !== "student" || !userId) return false;
  if (storeUser === userId && cleared) return false;
  if (wasProfileVisited(userId)) return false;
  if (storeUser === userId && status) return status.eligible && status.available && status.seen;
  return wasSeenOnDevice(userId) && wasEligibleOnDevice(userId);
}
