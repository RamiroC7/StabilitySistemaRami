-- STAB-43: notificaciones push de plan nuevo.
-- ROLLBACK:
--   drop table if exists public.push_subscriptions;
--   alter table public.training_plan_assignments drop column if exists notified_at;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_id_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on table public.push_subscriptions from anon;

create policy "push: ver los propios" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "push: guardar los propios" on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push: borrar los propios" on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Evita avisar dos veces la misma asignacion.
alter table public.training_plan_assignments add column notified_at timestamptz;
