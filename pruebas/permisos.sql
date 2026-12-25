-- Comprueba en Supabase (SQL Editor) que cada usuario solo ve lo suyo. Termina en rollback: no deja nada.
-- Esperado: "usuario 1 ve" su registro, "usuario 2 ve" 0, y las otras dos filas empiezan por "bloqueado".
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a1@example.invalid'),
  ('00000000-0000-0000-0000-0000000000a2', 'a2@example.invalid');
create temp table res (paso text, valor text);
grant all on res to authenticated, anon;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into public.registros (id, data) values ('peso/2026-12-25', '{"kg":82}');
insert into res select 'usuario 1 ve', string_agg(id || ' ' || data::text, ',') from public.registros;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
insert into res select 'usuario 2 ve', count(*)::text from public.registros;
do $$ begin
  insert into public.registros (user_id, id, data) values ('00000000-0000-0000-0000-0000000000a1', 'peso/x', '{}');
  insert into res values ('escribir a nombre de otro', 'PERMITIDO (mal)');
exception when others then insert into res values ('escribir a nombre de otro', 'bloqueado: ' || sqlerrm); end $$;
set local role anon;
do $$ begin
  perform 1 from public.registros;
  insert into res values ('sin sesion', 'PERMITIDO (mal)');
exception when others then insert into res values ('sin sesion', 'bloqueado: ' || sqlerrm); end $$;
select * from res;
rollback;
