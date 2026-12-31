// Foto de perfil obligatoria (STAB-48): decide si hay que pedírsela al alumno.

export function mustUploadPhoto(input: {
  role: "student" | "coach";
  profileImage?: string | null;
  workoutInProgress: boolean;
  pathname: string;
}): boolean {
  if (input.role !== "student" || input.profileImage) return false;
  // No se interrumpe un entrenamiento en curso ni su pantalla de cierre.
  if (input.workoutInProgress) return false;
  return !input.pathname.startsWith("/entrenamiento/completado");
}
