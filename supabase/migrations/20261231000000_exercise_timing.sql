-- Ejercicios y circuitos por tiempo (specs/entrenamiento-por-tiempo).
-- Agrega una columna opcional: no toca las filas que ya existen. El detalle lo
-- valida la app (src/lib/exerciseTiming.ts). Se aplica antes de publicar la app.
-- ROLLBACK:
--   alter table public.training_plan_exercises drop column if exists timing;

alter table public.training_plan_exercises
  add column timing jsonb
  constraint training_plan_exercises_timing_is_object
  check (timing is null or jsonb_typeof(timing) = 'object');

comment on column public.training_plan_exercises.timing is
  'Tiempos de un ejercicio por tiempo, en segundos. null = por repeticiones. En ese caso reps y pause guardan un resumen en texto.';
