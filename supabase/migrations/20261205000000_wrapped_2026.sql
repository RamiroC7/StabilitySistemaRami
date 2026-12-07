-- Stability Wrapped 2026 (specs/stability-wrapped/design.md).
--
-- * wrapped_views: recuerda si el alumno ya vio su Wrapped (entre dispositivos).
-- * get_wrapped_2026_status(): consulta liviana para decidir si se abre solo.
-- * get_wrapped_2026(p_student_id): TODO el Wrapped resumido en un JSON (R20).
-- * mark_wrapped_2026_seen(p_completed): marca visto.
-- * _wrapped_2026_sessions / _wrapped_2026_sets: helpers de limpieza de datos.
--
-- Todas SECURITY INVOKER (R30): corren con la RLS de quien llama. Un alumno solo
-- lee sus filas; el coach lee las de cualquier alumno (vista previa, US-8).
--
-- Período: 2026-03-01 a 2026-12-05 inclusive, hora de Córdoba.
-- Disponible para alumnos: 2026-12-07 a 2026-12-20 (Córdoba).
--
-- ROLLBACK:
--   drop function if exists public.mark_wrapped_2026_seen(boolean);
--   drop function if exists public.get_wrapped_2026(uuid);
--   drop function if exists public.get_wrapped_2026_status();
--   drop function if exists public._wrapped_2026_sets(uuid);
--   drop function if exists public._wrapped_2026_sessions(uuid);
--   drop table if exists public.wrapped_views;

-- ---------------------------------------------------------------------------
-- Tabla de "visto"
-- ---------------------------------------------------------------------------
create table if not exists public.wrapped_views (
  student_id    uuid        not null references public.profiles(id) on delete cascade,
  edition       smallint    not null,
  first_seen_at timestamptz not null default now(),
  completed     boolean     not null default false,
  constraint wrapped_views_pkey primary key (student_id, edition)  -- cubre la FK (R26)
);

alter table public.wrapped_views enable row level security;
revoke all on table public.wrapped_views from anon;

create policy wrapped_views_select on public.wrapped_views
  for select to authenticated
  using (
    student_id = (select auth.uid())
    or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach')
  );

create policy wrapped_views_insert on public.wrapped_views
  for insert to authenticated
  with check (student_id = (select auth.uid()));

create policy wrapped_views_update on public.wrapped_views
  for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Helper: sesiones del período, limpias.
--   dur: duración real si está entre 10 y 240 min; si no (vacía o absurda), 60.
--   lt_start: hora local estimada de inicio (fin - duración).
--   band: madrugada (<9h) / manana (9-14) / tarde (14-19) / noche (>=19).
-- ---------------------------------------------------------------------------
create or replace function public._wrapped_2026_sessions(p_sid uuid)
returns table (
  id            uuid,
  d             date,
  lt_start      timestamp,
  dur           integer,
  rpe           integer,
  mood          text,
  initial_mood  text,
  assignment_id uuid,
  day_number    integer,
  series_log    jsonb,
  band          text
)
language sql
stable
security invoker
set search_path = public
as $$
  with base as (
    select
      wc.id,
      wc.completed_at at time zone 'America/Argentina/Cordoba' as lt_end,
      case when wc.duration_minutes between 10 and 240 then wc.duration_minutes else 60 end as dur,
      case when wc.rpe between 1 and 10 then wc.rpe end as rpe,
      wc.mood::text,
      wc.initial_mood::text,
      wc.assignment_id,
      wc.day_number,
      wc.series_log
    from public.workout_completions wc
    where wc.student_id = p_sid
      and wc.completed_at >= (timestamp '2026-03-01 00:00' at time zone 'America/Argentina/Cordoba')
      and wc.completed_at <  (timestamp '2026-12-06 00:00' at time zone 'America/Argentina/Cordoba')
  ), t as (
    select b.*, b.lt_end - make_interval(mins => b.dur) as lt_start from base b
  )
  select
    t.id,
    t.lt_end::date,
    t.lt_start,
    t.dur,
    t.rpe,
    t.mood,
    t.initial_mood,
    t.assignment_id,
    t.day_number,
    t.series_log,
    case
      when extract(hour from t.lt_start) < 9  then 'madrugada'
      when extract(hour from t.lt_start) < 14 then 'manana'
      when extract(hour from t.lt_start) < 19 then 'tarde'
      else 'noche'
    end
  from t;
$$;

-- ---------------------------------------------------------------------------
-- Helper: series con carga del período, limpias.
--   k: nombre normalizado (minúsculas, espacios colapsados) para agrupar.
--   kg: número entre 0,5 y 400 (acepta número o texto con coma o punto).
--   reps: actual_reps de texto a entero (parte entera), entre 1 y 100.
-- ---------------------------------------------------------------------------
create or replace function public._wrapped_2026_sets(p_sid uuid)
returns table (
  log_id        uuid,
  k             text,
  exercise_name text,
  logged_at     timestamptz,
  ord           bigint,
  kg            numeric,
  reps          integer
)
language sql
stable
security invoker
set search_path = public
as $$
  with l as (
    select
      e.id,
      lower(regexp_replace(btrim(e.exercise_name), '\s+', ' ', 'g')) as k,
      regexp_replace(btrim(e.exercise_name), '\s+', ' ', 'g') as exercise_name,
      e.logged_at,
      e.sets_detail
    from public.exercise_weight_logs e
    where e.student_id = p_sid
      and e.logged_at >= (timestamp '2026-03-01 00:00' at time zone 'America/Argentina/Cordoba')
      and e.logged_at <  (timestamp '2026-12-06 00:00' at time zone 'America/Argentina/Cordoba')
      and jsonb_typeof(e.sets_detail) = 'array'
      and btrim(e.exercise_name) <> ''
  ), raw as (
    select
      l.id, l.k, l.exercise_name, l.logged_at, x.ord,
      replace(btrim(x.v ->> 'kg'), ',', '.')          as kg_txt,
      replace(btrim(x.v ->> 'actual_reps'), ',', '.') as reps_txt
    from l
    cross join lateral jsonb_array_elements(l.sets_detail) with ordinality as x(v, ord)
  ), parsed as (
    select
      r.id, r.k, r.exercise_name, r.logged_at, r.ord,
      case when r.kg_txt   ~ '^\d{1,3}(\.\d+)?$' then r.kg_txt::numeric end           as kg,
      case when r.reps_txt ~ '^\d{1,3}(\.\d+)?$' then trunc(r.reps_txt::numeric)::int end as reps
    from raw r
  )
  select
    p.id, p.k, p.exercise_name, p.logged_at, p.ord,
    case when p.kg between 0.5 and 400 then p.kg end,
    case when p.reps between 1 and 100 then p.reps end
  from parsed p;
$$;

-- ---------------------------------------------------------------------------
-- Estado liviano: ¿tiene Wrapped, está disponible, ya lo vio?
-- ---------------------------------------------------------------------------
create or replace function public.get_wrapped_2026_status()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with me as (
    select (select auth.uid()) as uid
  ), st as (
    select p.id, coalesce(sp.is_archived, false) as archived
    from public.profiles p
    join public.student_profiles sp on sp.id = p.id
    join me on me.uid = p.id
    where p.role = 'student'
  ), c as (
    select count(*)::int as n
    from public.workout_completions wc
    join st on st.id = wc.student_id
    where wc.completed_at >= (timestamp '2026-03-01 00:00' at time zone 'America/Argentina/Cordoba')
      and wc.completed_at <  (timestamp '2026-12-06 00:00' at time zone 'America/Argentina/Cordoba')
  )
  select jsonb_build_object(
    'eligible',  coalesce((select not archived from st), false) and (select n from c) >= 8,
    'available', (now() at time zone 'America/Argentina/Cordoba')::date
                   between date '2026-12-07' and date '2026-12-20',
    'seen',      exists (
                   select 1 from public.wrapped_views v join me on v.student_id = me.uid
                   where v.edition = 2026
                 ),
    'sessions',  coalesce((select n from c), 0)
  );
$$;

-- ---------------------------------------------------------------------------
-- El Wrapped completo.
-- ---------------------------------------------------------------------------
create or replace function public.get_wrapped_2026(p_student_id uuid default null)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_uid        uuid := (select auth.uid());
  v_is_coach   boolean := false;
  v_sid        uuid;
  v_available  boolean := (now() at time zone 'America/Argentina/Cordoba')::date
                            between date '2026-12-07' and date '2026-12-20';
  v_cutoff     date := date '2026-12-05';
  v_first_name text;
  v_archived   boolean;
  v_total      integer;
  v_first_day  date;
  v_weeks_since integer;
  v_active_weeks integer;

  j_sessions   jsonb;
  j_volume     jsonb;
  j_best_month jsonb;
  j_streak     jsonb;
  j_schedule   jsonb;
  j_top        jsonb;
  j_before     jsonb;
  j_records    jsonb;
  j_effort     jsonb;
  j_mood       jsonb;
  j_person     jsonb;
  v_visible    int[];
begin
  if v_uid is null then
    return null;
  end if;

  select (p.role = 'coach') into v_is_coach from public.profiles p where p.id = v_uid;
  v_is_coach := coalesce(v_is_coach, false);
  v_sid := coalesce(p_student_id, v_uid);

  -- Un alumno solo ve el suyo y solo dentro de la ventana de disponibilidad.
  if not v_is_coach and (v_sid <> v_uid or not v_available) then
    return null;
  end if;

  select p.first_name, coalesce(sp.is_archived, false)
    into v_first_name, v_archived
  from public.profiles p
  join public.student_profiles sp on sp.id = p.id
  where p.id = v_sid and p.role = 'student';

  if not found then
    return null;
  end if;

  select count(*)::int, min(s.d), count(distinct date_trunc('week', s.d))::int
    into v_total, v_first_day, v_active_weeks
  from public._wrapped_2026_sessions(v_sid) s;

  if v_archived or v_total < 8 then
    if v_is_coach then
      return jsonb_build_object('eligible', false, 'sessions', v_total, 'archived', v_archived);
    end if;
    return null;
  end if;

  v_weeks_since := greatest(1, ((v_cutoff - date_trunc('week', v_first_day)::date) / 7) + 1);

  -- Entrenamientos ----------------------------------------------------------
  j_sessions := jsonb_build_object(
    'total',          v_total,
    'perWeek',        round(v_total::numeric / v_weeks_since, 1),
    'activeWeeks',    v_active_weeks,
    'weeksSinceStart', v_weeks_since
  );

  -- Tiempo y volumen --------------------------------------------------------
  select jsonb_build_object(
    'hours',             round(sum(s.dur) / 60.0)::int,
    'minutesPerSession', round(avg(s.dur))::int,
    'sets', (
      select count(*)::int
      from (
        select x.series_log from public._wrapped_2026_sessions(v_sid) x
        where jsonb_typeof(x.series_log) = 'object'
      ) o
      cross join lateral jsonb_each(o.series_log) e
      where (e.value ->> 'done') = 'true'
    ),
    'kgLifted', coalesce((
      select round(sum(t.kg * t.reps))::bigint
      from public._wrapped_2026_sets(v_sid) t
      where t.kg is not null and t.reps is not null
    ), 0)
  )
  into j_volume
  from public._wrapped_2026_sessions(v_sid) s;

  -- Mes más fuerte (≥ 4 sesiones) -------------------------------------------
  select jsonb_build_object('month', m.mon, 'days', m.days, 'trainedDays', m.trained)
    into j_best_month
  from (
    select
      extract(month from s.d)::int as mon,
      count(distinct s.d)::int as days,
      count(*) as n,
      jsonb_agg(distinct extract(day from s.d)::int order by extract(day from s.d)::int) as trained
    from public._wrapped_2026_sessions(v_sid) s
    group by 1
  ) m
  where m.n >= 4
  order by m.days desc, m.n desc, m.mon desc
  limit 1;

  -- Racha (semanas consecutivas con al menos 1 sesión) ----------------------
  with w as (
    select distinct date_trunc('week', s.d)::date as wk from public._wrapped_2026_sessions(v_sid) s
  ), isl as (
    select wk, wk - (row_number() over (order by wk))::int * 7 as grp from w
  ), best as (
    select count(*)::int as weeks, min(wk) as f, max(wk) as t
    from isl group by grp
    order by count(*) desc, max(wk) desc
    limit 1
  ), grid as (
    select jsonb_agg(exists (select 1 from w where w.wk = g::date) order by g) as cells
    from generate_series(date_trunc('week', date '2026-03-01'),
                         date_trunc('week', v_cutoff), interval '1 week') g
  )
  select case when b.weeks >= 2 then jsonb_build_object(
           'weeks', b.weeks, 'fromWeek', b.f, 'toWeek', b.t, 'weekGrid', (select cells from grid))
         end
    into j_streak
  from best b;

  -- Horario -----------------------------------------------------------------
  with s as (
    select * from public._wrapped_2026_sessions(v_sid)
  ), b as (
    select s.band, count(*) as n,
           case s.band when 'madrugada' then 1 when 'manana' then 2 when 'tarde' then 3 else 4 end as o
    from s group by s.band
    order by n desc, o
    limit 1
  ), tm as (
    select (round(percentile_cont(0.5) within group (
              order by extract(hour from s.lt_start) * 60 + extract(minute from s.lt_start)
            ) / 5) * 5)::int as mins
    from s join b on b.band = s.band
  ), wd as (
    select g as dow, (select count(*) from s where extract(isodow from s.d) = g)::int as n
    from generate_series(1, 7) g
  )
  select jsonb_build_object(
    'band',        (select band from b),
    'bandPct',     round(100.0 * (select n from b) / v_total)::int,
    'typicalTime', lpad(((select mins from tm) / 60 % 24)::text, 2, '0') || ':' ||
                   lpad(((select mins from tm) % 60)::text, 2, '0'),
    'favDay',      (select dow from wd order by n desc, dow limit 1),
    'byWeekday',   (select jsonb_agg(n order by dow) from wd)
  )
  into j_schedule;

  -- Top ejercicios (con carga registrada) -----------------------------------
  with t as (
    select * from public._wrapped_2026_sets(v_sid)
  ), names as (
    select t.k, mode() within group (order by t.exercise_name) as name
    from (select distinct log_id, k, exercise_name from t) t
    group by t.k
  ), agg as (
    select t.k, count(distinct t.log_id) filter (where t.kg is not null) as logs, max(t.kg) as max_kg
    from t group by t.k
  )
  select coalesce(jsonb_agg(jsonb_build_object('name', n.name, 'logs', a.logs, 'maxKg', a.max_kg)
                            order by a.logs desc, a.max_kg desc nulls last, n.name), '[]'::jsonb)
    into j_top
  from (select * from agg where logs > 0 order by logs desc, max_kg desc nulls last, k limit 5) a
  join names n on n.k = a.k;

  -- Antes / después: mayor subida entre el primer y el último registro ------
  with t as (
    select * from public._wrapped_2026_sets(v_sid)
  ), per_log as (
    select t.k, t.log_id, min(t.logged_at) as at, max(t.kg) as kg
    from t where t.kg is not null
    group by t.k, t.log_id
  ), ends as (
    select distinct on (k) k,
      first_value(kg) over w as first_kg,
      last_value(kg)  over w as last_kg,
      first_value(at) over w as first_at,
      last_value(at)  over w as last_at,
      count(*) over (partition by k) as n
    from per_log
    window w as (partition by k order by at rows between unbounded preceding and unbounded following)
  ), names as (
    select t.k, mode() within group (order by t.exercise_name) as name
    from (select distinct log_id, k, exercise_name from t) t
    group by t.k
  )
  select jsonb_build_object(
    'name', n.name, 'firstKg', e.first_kg, 'lastKg', e.last_kg,
    'firstDate', (e.first_at at time zone 'America/Argentina/Cordoba')::date,
    'lastDate',  (e.last_at  at time zone 'America/Argentina/Cordoba')::date)
    into j_before
  from ends e join names n on n.k = e.k
  where e.n >= 2 and e.last_kg > e.first_kg
  order by (e.last_kg - e.first_kg) desc, e.n desc, n.name
  limit 1;

  -- Récords: RM estimado (1ª serie válida, Epley kg × (1 + reps/30)) -------
  with t as (
    select * from public._wrapped_2026_sets(v_sid)
  ), first_set as (
    select distinct on (t.log_id) t.k, t.log_id, t.logged_at, t.kg, t.reps
    from t
    where t.kg is not null and t.reps is not null
    order by t.log_id, t.ord
  ), rm as (
    select k, logged_at, kg * (1 + reps / 30.0) as rm from first_set
  ), per_ex as (
    select k,
      max(rm) as best,
      (array_agg(rm order by logged_at))[1] as first_rm,
      count(*) as n
    from rm group by k
  ), names as (
    select t.k, mode() within group (order by t.exercise_name) as name
    from (select distinct log_id, k, exercise_name from t) t
    group by t.k
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'name', n.name,
           'rmKg', round(p.best, 1),
           'deltaKg', case when p.n >= 2 and p.best - p.first_rm >= 0.5 then round(p.best - p.first_rm, 1) end)
           order by p.best desc), '[]'::jsonb)
    into j_records
  from (select * from per_ex order by best desc, k limit 4) p
  join names n on n.k = p.k;

  -- Esfuerzo ----------------------------------------------------------------
  with s as (
    select x.*, lead(x.d) over (order by x.lt_start) as next_d
    from public._wrapped_2026_sessions(v_sid) x
  ), h as (
    select s.* from s where s.rpe is not null
    order by s.rpe desc, s.dur desc, s.lt_start desc
    limit 1
  )
  select case when h.id is null then null else jsonb_build_object(
    'avgRpe', (select round(avg(rpe), 1) from s where rpe is not null),
    'hardest', jsonb_build_object(
      'date',          h.d,
      'dayName',       (select tpd.day_name
                        from public.training_plan_assignments a
                        join public.training_plan_days tpd
                          on tpd.plan_id = a.plan_id and tpd.day_number = h.day_number
                        where a.id = h.assignment_id
                        limit 1),
      'durationMin',   h.dur,
      'rpe',           h.rpe,
      'daysUntilNext', h.next_d - h.d))
  end
    into j_effort
  from (select 1) one
  left join h on true;

  -- Ánimo -------------------------------------------------------------------
  with s as (
    select * from public._wrapped_2026_sessions(v_sid)
  ), c as (
    select
      count(*) filter (where initial_mood = 'sad')::int                          as sad,
      count(*) filter (where initial_mood = 'sad' and mood = 'excellent')::int   as sad_high,
      count(*) filter (where mood = 'excellent')::int                            as excellent
    from s
  )
  select jsonb_build_object(
    'variant', case
                 when c.sad >= 3 and c.sad_high >= 1 then 'bajon'
                 when c.excellent >= 1 then 'excelente'
               end,
    'sadArrivals', c.sad,
    'leftHighAfterSad', c.sad_high,
    'excellentFinishes', c.excellent)
    into j_mood
  from c;

  -- Personalidad (reglas fijas, ver design.md) ------------------------------
  declare
    v_streak_w   int := coalesce((j_streak ->> 'weeks')::int, 0);
    v_ratio      numeric := v_active_weeks::numeric / v_weeks_since;
    v_band       text := j_schedule ->> 'band';
    v_band_pct   int := coalesce((j_schedule ->> 'bandPct')::int, 0);
    v_jump       numeric := coalesce((j_before ->> 'lastKg')::numeric - (j_before ->> 'firstKg')::numeric, 0);
    v_n_records  int := jsonb_array_length(j_records);
    v_first90    int;
    v_last90     int;
    v_progress   int;
    v_arch       text;
  begin
    select
      count(*) filter (where s.d < v_first_day + 90),
      count(*) filter (where s.d > v_cutoff - 90)
      into v_first90, v_last90
    from public._wrapped_2026_sessions(v_sid) s;

    -- Progreso: subida % promedio entre primer y último registro, × 2, tope 100.
    with t as (
      select k, log_id, min(logged_at) as at, max(kg) as kg
      from public._wrapped_2026_sets(v_sid) where kg is not null
      group by k, log_id
    ), e as (
      select k,
        (array_agg(kg order by at))[1] as f,
        (array_agg(kg order by at desc))[1] as l,
        count(*) as n
      from t group by k
    )
    select least(100, greatest(0, round(coalesce(avg((l - f) / f * 100), 0) * 2)))::int
      into v_progress
    from e where n >= 2 and f > 0;

    v_arch := case
      when v_streak_w >= 8 or v_ratio >= 0.8                      then 'maquina_constante'
      when v_band = 'madrugada' and v_band_pct >= 60              then 'madrugador_imparable'
      when v_band = 'noche' and v_band_pct >= 60                  then 'nocturno'
      when v_jump >= 20 or v_n_records >= 3                       then 'fuerza_bruta'
      when v_first_day < v_cutoff - 180 and v_last90 > v_first90  then 'en_ascenso'
      else 'todo_terreno'
    end;

    j_person := jsonb_build_object(
      'archetype', v_arch,
      'traits', jsonb_build_array(
        jsonb_build_object('key', 'constancia', 'score', least(100, round(v_ratio * 100))::int),
        jsonb_build_object('key', 'horario',    'score', v_band_pct),
        jsonb_build_object('key', 'progreso',   'score', coalesce(v_progress, 0)),
        jsonb_build_object('key', 'esfuerzo',   'score',
          coalesce(round((j_effort ->> 'avgRpe')::numeric * 10)::int, 0))
      )
    );
  end;

  -- Slides visibles ---------------------------------------------------------
  v_visible := array[1, 2, 3];
  if j_best_month is not null then v_visible := v_visible || 4; end if;
  if j_streak is not null then v_visible := v_visible || 5; end if;
  v_visible := v_visible || 6;
  if jsonb_array_length(j_top) >= 1 then v_visible := v_visible || 7; end if;
  if j_before is not null then v_visible := v_visible || 8; end if;
  if jsonb_array_length(j_records) >= 1 then v_visible := v_visible || 9; end if;
  if j_effort is not null then v_visible := v_visible || 10; end if;
  if (j_mood ->> 'variant') is not null then v_visible := v_visible || 11; end if;
  v_visible := v_visible || array[12, 13];

  return jsonb_build_object(
    'eligible',     true,
    'edition',      2026,
    'student',      jsonb_build_object('firstName', btrim(v_first_name)),
    'period',       jsonb_build_object('from', '2026-03-01', 'to', '2026-12-05'),
    'lowActivity',  v_total < 10,
    'sessions',     j_sessions,
    'volume',       j_volume,
    'bestMonth',    j_best_month,
    'streak',       j_streak,
    'schedule',     j_schedule,
    'topExercises', j_top,
    'beforeAfter',  j_before,
    'records',      j_records,
    'effort',       j_effort,
    'mood',         j_mood,
    'personality',  j_person,
    'visibleSlides', to_jsonb(v_visible)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Marcar visto (nunca lo llama la vista previa del coach).
-- ---------------------------------------------------------------------------
create or replace function public.mark_wrapped_2026_seen(p_completed boolean default false)
returns void
language sql
volatile
security invoker
set search_path = public
as $$
  insert into public.wrapped_views (student_id, edition, completed)
  values ((select auth.uid()), 2026, coalesce(p_completed, false))
  on conflict (student_id, edition)
  do update set completed = public.wrapped_views.completed or excluded.completed;
$$;

-- ---------------------------------------------------------------------------
-- Permisos (R30)
-- ---------------------------------------------------------------------------
revoke execute on function public._wrapped_2026_sessions(uuid) from public, anon, authenticated;
revoke execute on function public._wrapped_2026_sets(uuid)     from public, anon, authenticated;
revoke execute on function public.get_wrapped_2026_status()   from public, anon, authenticated;
revoke execute on function public.get_wrapped_2026(uuid)      from public, anon, authenticated;
revoke execute on function public.mark_wrapped_2026_seen(boolean) from public, anon, authenticated;

grant execute on function public._wrapped_2026_sessions(uuid) to authenticated;
grant execute on function public._wrapped_2026_sets(uuid)     to authenticated;
grant execute on function public.get_wrapped_2026_status()   to authenticated;
grant execute on function public.get_wrapped_2026(uuid)      to authenticated;
grant execute on function public.mark_wrapped_2026_seen(boolean) to authenticated;
