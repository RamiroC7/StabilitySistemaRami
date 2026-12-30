import { Navigate } from "react-router-dom";
import { Camera, Loader2 } from "lucide-react";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useProfileImageUpload } from "@/features/training/profile/useProfileImageUpload";
import { Button } from "@/components/ui/button";

/** Pantalla para el alumno ya registrado que no tiene foto de perfil. */
export default function StudentPhotoRequired() {
  const professor = useAuthStore((s) => s.professor);
  const logout = useAuthStore((s) => s.logout);
  const { isUploadingImage, fileInputRef, handleImageClick, handleImageChange } =
    useProfileImageUpload();

  if (professor && !professor.hasCompletedProfile) {
    return <Navigate to="/register/complete-profile" replace />;
  }
  // Apenas se guarda la foto, el store la tiene y se sigue a la app.
  if (professor?.profileImage) return <Navigate to="/entrenamiento" replace />;

  return (
    <main className="min-h-[100dvh] flex flex-col items-center justify-center gap-6 p-6 text-center bg-background-light dark:bg-background-dark">
      <div className="w-28 h-28 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400">
        <Camera className="h-10 w-10" aria-hidden="true" />
      </div>
      <div className="max-w-sm">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Subí tu foto</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Para seguir usando la app necesitás una foto de perfil. Elegí la que quieras.
        </p>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageChange}
      />
      <Button onClick={handleImageClick} disabled={isUploadingImage} className="w-full max-w-sm h-12">
        {isUploadingImage && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isUploadingImage ? "Subiendo..." : "Elegir foto"}
      </Button>
      <Button variant="ghost" onClick={() => void logout()} disabled={isUploadingImage}>
        Cerrar sesión
      </Button>
    </main>
  );
}
