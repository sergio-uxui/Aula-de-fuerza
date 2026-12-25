-- Restaura la cuenta de demostración: borra lo que tenga y le pone unas semanas de datos inventados que acaban ayer.
-- Solo toca a ese usuario. Se ejecuta en el SQL Editor de Supabase, o pidiéndoselo a Claude.
do $$
declare
  u uuid := '7ae13eb1-8dd1-4427-8020-a77764c3be82';  -- cuenta de demostración
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  -- sesiones del plan PPLB: ejercicio:series:kilos del primer microciclo
  plan text[] := array[
    'jalon:2x10-12:45 gironda:1x10-12:40 remobarra:1x6-8,1x8-10:50 jalonuni:3x8-10:22.5 pullover:2x12-15:15 posterior:3x12-15:8 dominada:1x6-8,1x8-10:5',
    'latmaq:3x12-15:25 pressplano:1x6-8,1x8-10,1x10-12:55 pressinc:1x6-8,1x8-10:20 aperturas:2x12-15:12 militar:1x6-8,1x8-10,1x10-12:30 latdb:7x10:7',
    'aductor:3x12-15:45 femoral:2x12-15:35 sentadilla:1x6-8,1x8-10:75 rumano:1x6-8,1x8-10:70 bulgara:1x6-8,1x8-10:16 extension:10x10:40 talones:4x12-15:60',
    'militar:1x6-8,1x8-10,1x10-12:30 lat65:2x12-15:6 martillo:3x12-15:10 bayesian:2x12-15:10 fondos:1x6-8,1x8-10:5 trialta:3x8-10:20 katana:2x8-10:12',
    'jalon:2x10-12:45 gironda:3x10-12:40 remouni:3x8-10:22.5 pullover:3x12-15:15 posterior:3x12-15:8 dominada:1x6-8,1x8-10:5',
    'latmaq:3x12-15:25 pressinc:1x6-8,1x8-10,1x10-12:20 pressplano:1x6-8,1x8-10:55 aperturas:3x12-15:12 militar:1x6-8,1x8-10,1x10-12:30 latdb:7x10:7',
    'aductor:3x12-15:45 femoral:2x12-15:35 rumano:1x6-8,1x8-10:70 sentadilla:1x6-8,1x8-10:75 prensa:1x6-8,1x8-10:120 extension:3x12-15:45 talones:4x12-15:60',
    'militar:7x10:20 latdb:7x10:7 fondos:1x6-8,1x8-10:5 frances:3x12-15:20 katana:2x8-10:12 curlz:1x6-8,1x8-10:25 martillo:3x12-15:10 curl45:2x12-15:8'];
  dias date[]; d date; e text; g text; p text[]; sets jsonb; m int; s int; i int; k int; n int; serie int;
  kg numeric; paso numeric; rmin int; rmax int; azar int; t text; comidas jsonb; v int;
begin
  if not exists (select 1 from auth.users where id = u) then raise exception 'No existe la cuenta de demostración'; end if;
  delete from public.registros where user_id = u;

  -- 26 sesiones, en lunes, martes, jueves y viernes: tres microciclos completos y el cuarto empezado
  select array_agg(x order by x) into dias from (
    select x::date from generate_series(hoy - 60, hoy - 1, interval '1 day') x where extract(isodow from x) in (1, 2, 4, 5) order by x desc limit 26) q(x);
  for i in 1..26 loop
    m := (i - 1) / 8 + 1; s := (i - 1) % 8 + 1; d := dias[i];
    foreach e in array string_to_array(plan[s], ' ') loop
      p := string_to_array(e, ':'); sets := '[]'; serie := 0;
      paso := case when p[3]::numeric >= 20 then 2.5 else 1 end;
      foreach g in array string_to_array(p[2], ',') loop
        n := split_part(g, 'x', 1)::int; t := split_part(g, 'x', 2);
        rmin := split_part(t, '-', 1)::int; rmax := coalesce(nullif(split_part(t, '-', 2), '')::int, rmin);
        kg := p[3]::numeric + paso * (m - 1) - (case when serie > 0 then paso * 2 else 0 end);
        for k in 1..n loop
          azar := abs(hashtext(p[1] || i || g || k)) % (rmax - rmin + 1);
          sets := sets || jsonb_build_object('kg', greatest(kg, 0), 'r', rmin + azar);
        end loop;
        serie := serie + 1;
      end loop;
      insert into public.registros (user_id, id, data) values (u, format('series/p1-%s-%s_%s', m, s, p[1]),
        jsonb_build_object('d', d, 'ex', p[1], 'sets', sets, 'nota', case when p[1] = 'sentadilla' and m = 3 then 'Más profundidad y mejor control' else '' end, 'run', 1, 'm', m, 's', s));
    end loop;
    insert into public.registros (user_id, id, data) values (u, format('ajustes/fin-1-%s-%s', m, s), jsonb_build_object('fin', d));
  end loop;

  -- pesaje cada 3 días, bajando unos 0,35 kg por semana
  for i in 0..15 loop
    d := hoy - 1 - i * 3;
    insert into public.registros (user_id, id, data) values (u, 'peso/' || d,
      jsonb_build_object('d', d, 'kg', round(74.2 + i * 0.15 + (abs(hashtext('peso' || i)) % 9 - 4) * 0.1, 1)));
  end loop;

  -- dieta de las últimas 5 semanas: casi todo hecho, comida libre los domingos y hoy a medias
  for i in 0..34 loop
    d := hoy - i; t := case when extract(isodow from d) in (1, 2, 4, 5) then 'e' else 'd' end; comidas := '[]';
    for k in 1..5 loop
      azar := abs(hashtext('dieta' || i || k)) % 100;
      v := case when i = 0 then (k <= 2)::int when k = 5 and extract(isodow from d) = 7 then 2 when azar < 88 then 1 else 0 end;
      comidas := comidas || case when v = 0 then '{"v":0,"o":[]}'::jsonb
        else jsonb_build_object('v', v, 't', t, 'o', case when v = 1 and t = 'e' and k = 3 then jsonb_build_array(0, 0, azar % 5) else '[]'::jsonb end) end;
    end loop;
    insert into public.registros (user_id, id, data) values (u, 'ajustes/dieta-' || d,
      jsonb_build_object('p', case when d < date '2026-12-25' then 1 else 2 end, 't', t, 'm', comidas));
  end loop;

  insert into public.registros (user_id, id, data) values
    (u, 'ajustes/plan', '{"run":1,"desde":1}'), (u, 'ajustes/peso', '{"meta":72}');
end $$;
