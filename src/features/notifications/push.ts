// Notificaciones push de plan nuevo (STAB-43).
import { supabase } from "@/lib/supabase";

// Clave pública VAPID; la privada vive como secreto de la Edge Function.
const VAPID_PUBLIC_KEY = "BP662koZsMhyt_eESLsERlsLulp33gOdNiLWs4SzvPyIWcTktBRqWaqGZun_wU3gJVID2sXFZ5LXqR5-JLi_fCE";

export type PushState = "unsupported" | "needs-install" | "ask" | "granted" | "denied";

export function getPushState(): PushState {
  const ua = navigator.userAgent;
  const isIOS =
    /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  // En iOS las notificaciones solo existen con la app en la pantalla de inicio.
  const installed =
    (navigator as { standalone?: boolean }).standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches;
  if (isIOS && !installed) return "needs-install";

  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "default") return "ask";
  return Notification.permission;
}

function keyToBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/** Pide permiso (si falta) y deja este dispositivo guardado para el alumno. */
export async function enablePush(userId: string): Promise<PushState> {
  if (Notification.permission === "default") await Notification.requestPermission();
  if (Notification.permission !== "granted") return getPushState();

  const registration = await navigator.serviceWorker.ready;
  const previous = await registration.pushManager.getSubscription();
  if (previous) {
    const { data } = await supabase
      .from("push_subscriptions")
      .select("id")
      .eq("endpoint", previous.endpoint)
      .maybeSingle();
    if (data) return "granted";
    // Es de otro usuario (RLS no la muestra): se descarta para no cruzar avisos.
    await previous.unsubscribe();
  }

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyToBytes(VAPID_PUBLIC_KEY),
  });
  const { endpoint, keys } = subscription.toJSON();
  const { error } = await supabase
    .from("push_subscriptions")
    .insert({ user_id: userId, endpoint, p256dh: keys?.p256dh, auth: keys?.auth });
  if (error) {
    await subscription.unsubscribe();
    throw error;
  }
  return "granted";
}

/** Deja de recibir avisos en este dispositivo. */
export async function disablePush(): Promise<void> {
  const registration = await navigator.serviceWorker?.getRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
  await subscription.unsubscribe();
}

/** Pide al servidor que avise; nunca rechaza. */
export async function notifyNewPlan(assignmentIds: string[]): Promise<void> {
  try {
    const { error } = await supabase.functions.invoke("notify-new-plan", {
      body: { assignmentIds },
    });
    if (error) console.warn("No se pudo avisar el plan nuevo:", error);
  } catch (error) {
    console.warn("No se pudo avisar el plan nuevo:", error);
  }
}
