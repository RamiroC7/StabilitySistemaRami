import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useTrainingStore } from "@/features/training/store/trainingStore";
import { mustUploadPhoto } from "@/lib/photoGate";
import { supabase } from "@/lib/supabase";

/**
 * Manda a /register/foto al alumno sin foto. Solo se carga cuando la sesión
 * local no tiene foto; como esa sesión no se refresca al abrir la app, antes de
 * redirigir consulta la base. Si la consulta falla (sin señal), deja pasar.
 */
export default function PhotoGate({ children }: { children: React.ReactNode }) {
  const professor = useAuthStore((s) => s.professor);
  const workoutInProgress = useTrainingStore((s) => !!(s.currentDay && s.pendingDayId));
  const { pathname } = useLocation();
  const [result, setResult] = useState<"checking" | "pass" | "ask">("checking");

  const userId = professor?.id;
  const needed =
    !!professor &&
    mustUploadPhoto({
      role: professor.role,
      profileImage: professor.profileImage,
      workoutInProgress,
      pathname,
    });

  useEffect(() => {
    if (!needed || !userId) return;
    let cancelled = false;
    void (async () => {
      const { data, error } = await supabase
        .from("student_profiles")
        .select("profile_image_url")
        .eq("id", userId)
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) return setResult("pass");
      const url = data.profile_image_url as string | null;
      if (!url) return setResult("ask");
      useAuthStore.setState((state) => ({
        professor: state.professor ? { ...state.professor, profileImage: url } : null,
      }));
    })();
    return () => {
      cancelled = true;
    };
  }, [needed, userId]);

  if (!needed || result === "pass") return <>{children}</>;
  if (result === "ask") return <Navigate to="/register/foto" replace />;
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 size={36} className="animate-spin text-primary" />
    </div>
  );
}
