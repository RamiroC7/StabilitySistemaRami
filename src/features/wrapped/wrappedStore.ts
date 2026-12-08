import { create } from "zustand";
import { fetchWrappedStatus, type WrappedStatus } from "./statusApi";
import { isReleased } from "./config";

/** "Ya lo vio" guardado en el dispositivo: evita esperar la consulta al abrir la app. */
const seenKey = (userId: string) => `stability-wrapped-2026-seen:${userId}`;

export function wasSeenOnDevice(userId: string): boolean {
  try {
    return localStorage.getItem(seenKey(userId)) === "1";
  } catch {
    return false;
  }
}

/** "Tiene Wrapped" guardado en el dispositivo: la tarjeta del perfil aparece sin esperar (sin saltos). */
const eligibleKey = (userId: string) => `stability-wrapped-2026-eligible:${userId}`;

export function wasEligibleOnDevice(userId: string): boolean {
  try {
    return localStorage.getItem(eligibleKey(userId)) === "1";
  } catch {
    return false;
  }
}

function rememberEligible(userId: string, eligible: boolean) {
  try {
    if (eligible) localStorage.setItem(eligibleKey(userId), "1");
    else localStorage.removeItem(eligibleKey(userId));
  } catch {
    // modo privado / sin espacio: la tarjeta aparece al llegar la respuesta
  }
}

/** Ya entró al Perfil después de ver el Wrapped: se apaga el puntito rojo de la pestaña. */
const profileVisitedKey = (userId: string) => `stability-wrapped-2026-profile-visited:${userId}`;

export function wasProfileVisited(userId: string): boolean {
  try {
    return localStorage.getItem(profileVisitedKey(userId)) === "1";
  } catch {
    return false;
  }
}

function rememberSeen(userId: string | null) {
  if (!userId) return;
  try {
    localStorage.setItem(seenKey(userId), "1");
  } catch {
    // modo privado / sin espacio: no pasa nada, se consulta al servidor
  }
}

/**
 * Estado del Wrapped del alumno logueado (una consulta por sesión de la app).
 * Antes del lanzamiento (8/12) no hace ninguna request. La piden el gate (solo
 * en la ventana) y la tarjeta del perfil; se consulta una sola vez igual.
 */
interface WrappedState {
  userId: string | null;
  status: WrappedStatus | null;
  loading: boolean;
  /** Ya se resolvió (con o sin éxito) si hay Wrapped para este usuario. */
  checked: boolean;
  /** Ya se abrió solo en esta sesión (no se repite al cambiar de pestaña). */
  autoOpened: boolean;
  open: boolean;
  /** Se apagó el puntito del Perfil en esta sesión (espejo del localStorage, para re-render). */
  profileDotCleared: boolean;
  loadStatus: (userId: string) => Promise<void>;
  openWrapped: (auto?: boolean) => void;
  closeWrapped: () => void;
  markSeenLocal: () => void;
  markProfileVisited: (userId: string) => void;
}

export const useWrappedStore = create<WrappedState>((set, get) => ({
  userId: null,
  status: null,
  loading: false,
  checked: false,
  autoOpened: false,
  open: false,
  profileDotCleared: false,
  loadStatus: async (userId) => {
    // Otro usuario en el mismo dispositivo: se descarta lo anterior.
    if (get().userId !== userId) set({ userId, status: null, checked: false, autoOpened: false, open: false, profileDotCleared: false });
    if (get().status || get().loading) return;
    if (!isReleased(new Date(), userId)) {
      set({ checked: true });
      return;
    }
    set({ loading: true });
    try {
      const status = await fetchWrappedStatus();
      if (get().userId === userId) {
        set({ status });
        if (status.seen) rememberSeen(userId);
        rememberEligible(userId, status.eligible && status.available);
      }
    } catch (err) {
      console.warn("[wrapped] no se pudo consultar el estado", err);
    } finally {
      set({ loading: false, checked: true });
    }
  },
  openWrapped: (auto = false) => set({ open: true, autoOpened: get().autoOpened || auto }),
  closeWrapped: () => set({ open: false }),
  markSeenLocal: () => {
    const s = get().status;
    rememberSeen(get().userId);
    if (s && !s.seen) set({ status: { ...s, seen: true } });
  },
  markProfileVisited: (userId) => {
    try {
      localStorage.setItem(profileVisitedKey(userId), "1");
    } catch {
      // sin localStorage: se apaga igual en esta sesión
    }
    if (get().userId === userId) set({ profileDotCleared: true });
  },
}));
