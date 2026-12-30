# Tasks: Foto de perfil obligatoria

**Status:** Draft
**Last updated:** 2026-12-30
**Design:** [design.md](./design.md)

- [ ] 1. `mustUploadPhoto` en `src/lib/photoGate.ts`, con sus pruebas unitarias. (US-2)
- [ ] 2. Registro: el paso 3 de `StudentProfileSetup` exige la foto, con "Subir Foto *" y el error visible. (US-1)
- [ ] 3. `completeStudentProfile`: sin foto o con subida fallida, lanza error y no crea el perfil. Prueba unitaria. (US-1)
- [ ] 4. Pantalla `StudentPhotoRequired` en `/register/foto`, con `lazy()`: subir foto y cerrar sesión. (US-2)
- [ ] 5. Compuerta en `RequireCompletedProfile`: consulta la base antes de redirigir y deja pasar si la consulta falla. (US-2)
- [ ] 6. Pruebas e2e con Supabase simulado: registro sin foto, alumno existente sin foto, entrenamiento en curso. Dar foto a los alumnos simulados de los e2e actuales. (US-1, US-2)
- [ ] 7. Verificación: `tsc`, lint, Vitest, build, `check:perf`, `check:icons`, e2e. Actualizar el PR.
