import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { enablePush, getPushState, type PushState } from "./push";

const DISMISSED_KEY = "push_card_dismissed";

/** Tarjeta de Inicio para activar las notificaciones de plan nuevo. */
export default function PushCard({ userId }: { userId: string }) {
  const [state, setState] = useState<PushState>(getPushState);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === "1");
  const [busy, setBusy] = useState(false);

  // Permiso ya dado (p. ej. volvió a iniciar sesión): se guarda sin preguntar.
  useEffect(() => {
    if (getPushState() !== "granted") return;
    enablePush(userId).catch((error) => console.warn("No se pudo reactivar el aviso:", error));
  }, [userId]);

  if (dismissed || (state !== "ask" && state !== "needs-install")) return null;

  const activate = async () => {
    setBusy(true);
    try {
      setState(await enablePush(userId));
    } catch (error) {
      console.error("No se pudieron activar los avisos:", error);
      toast.error("No se pudieron activar los avisos. Probá de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, "1");
    setDismissed(true);
  };

  return (
    <section
      aria-label="Activar avisos"
      className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start gap-3">
        <Bell className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-sm text-slate-700 dark:text-slate-300">
          {state === "needs-install"
            ? "Para recibir avisos de tu plan nuevo, tocá Compartir y después \"Agregar a pantalla de inicio\"."
            : "Enterate apenas tengas un plan nuevo."}
        </p>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={dismiss}>
          Ahora no
        </Button>
        {state === "ask" && (
          <Button size="sm" onClick={() => void activate()} disabled={busy}>
            Activar
          </Button>
        )}
      </div>
    </section>
  );
}
