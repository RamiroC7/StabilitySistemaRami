import { lazy, Suspense, useState } from "react";
import { WrappedLoading } from "./WrappedLoading";

const WrappedExperience = lazy(() => import("./experience/WrappedExperience"));

/**
 * Vista previa del coach (US-8): abre el Wrapped de este alumno en cualquier
 * fecha. No marca visto. Si no corresponde, el reproductor muestra el motivo.
 */
export function WrappedCoachButton({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-wr-coach-button=""
        className="inline-flex items-center gap-2 rounded-xl bg-[#0a0e1a] px-3 py-2 text-xs font-bold tracking-wide text-white shadow-sm transition-colors hover:bg-[#1a2340]"
      >
        <span className="h-2 w-2 rounded-full bg-[#d62f2f]" aria-hidden="true" />
        Ver Wrapped 2026
      </button>
      {open && (
        <Suspense fallback={<WrappedLoading />}>
          <WrappedExperience viewer="coach" studentId={studentId} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
