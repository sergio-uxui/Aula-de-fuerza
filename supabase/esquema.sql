-- Aula de fuerza: una sola tabla; cada fila es un registro (entreno, pesaje o ajuste).
create table public.registros (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^(peso|series|ajustes)/[A-Za-z0-9_.-]{1,120}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 8000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create function public.registros_fecha() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger registros_fecha before update on public.registros
  for each row execute function public.registros_fecha();

-- Sin sesión no se ve nada; con sesión, cada usuario solo ve y toca lo suyo.
alter table public.registros enable row level security;
revoke all on public.registros from anon, authenticated;
grant select, insert, update, delete on public.registros to authenticated;
create policy "leer lo propio" on public.registros for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear lo propio" on public.registros for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "cambiar lo propio" on public.registros for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "borrar lo propio" on public.registros for delete to authenticated using ((select auth.uid()) = user_id);
