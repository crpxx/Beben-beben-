-- Undécima parte: el chat general, una sola sala para todos los que están dentro. No depende de la novena, supabase-9-rachas.sql.
-- Solo se guardan los 300 últimos mensajes. Si se olvida a alguien en la lista, se borran los suyos.
begin;

create table public.mensajes (
  id bigint generated always as identity primary key,
  persona uuid not null references public.personas on delete cascade,
  ficha text not null check (ficha ~ '^[0-9a-f]{64}$'), -- la pone el móvil: si repite un envío que se cortó, no sale dos veces
  texto text not null check (char_length(texto) between 1 and 500),
  creado timestamptz not null default now(),
  unique (persona, ficha)
);
alter table public.mensajes enable row level security;
revoke all on public.mensajes from public, anon, authenticated;

-- que: 'mirar', 'decir' o 'borrar' (lo suyo; quien manda, lo de cualquiera). Devuelve la sala entera, o solo { v } si sigue como en la v que ya tiene el móvil
create function public.acceso_chat(secreto text, que text default 'mirar', v text default null, texto text default null, ficha text default null, cual bigint default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto); manda boolean; t text; ahora text;
begin
  if que = 'decir' then
    -- De uno en uno por persona, para que el tope cuente bien
    perform 1 from public.personas p where p.id = yo for update;
    t := btrim(regexp_replace(regexp_replace(replace(coalesce(acceso_chat.texto, ''), E'\r', ''), '[\x01-\x09\x0b-\x1f\x7f]', ' ', 'g'), '\n{3,}', E'\n\n', 'g'), E' \n');
    if char_length(t) not between 1 and 500 or coalesce(acceso_chat.ficha, '') !~ '^[0-9a-f]{64}$' then raise exception 'datos'; end if;
    if not exists (select 1 from public.mensajes m where m.persona = yo and m.ficha = acceso_chat.ficha) then
      if (select count(*) from public.mensajes m where m.persona = yo and m.creado > now() - interval '1 minute') >= 15 then raise exception 'despacio'; end if;
      insert into public.mensajes (persona, ficha, texto) values (yo, acceso_chat.ficha, t);
      delete from public.mensajes m where m.id <= (select n.id from public.mensajes n order by n.id desc offset 300 limit 1);
    end if;
  elsif que = 'borrar' then
    select p.jefe into manda from public.personas p where p.id = yo;
    delete from public.mensajes m where m.id = cual and (m.persona = yo or manda);
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  select coalesce(max(m.id), 0) || '-' || count(*) into ahora from public.mensajes m;
  if ahora = acceso_chat.v then return json_build_object('v', ahora); end if;
  return json_build_object('v', ahora, 'mensajes', (select coalesce(json_agg(json_build_object('id', m.id, 'de', p.id, 'nombre', p.nombre, 'yo', p.id = yo, 'texto', m.texto, 'cuando', floor(extract(epoch from m.creado) * 1000)) order by m.id), '[]')
    from public.mensajes m join public.personas p on p.id = m.persona));
end $$;

revoke execute on function public.acceso_chat(text, text, text, text, text, bigint) from public, anon, authenticated;
grant execute on function public.acceso_chat(text, text, text, text, text, bigint) to anon;
commit;
