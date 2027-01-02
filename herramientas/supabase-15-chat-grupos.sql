-- Decimoquinta parte, después de supabase-11-chat.sql y supabase-14-grupos.sql: una sala de chat para cada grupo, además de la general.
-- La de un grupo solo la recibe quien está en él, también lo escrito antes de que entrara. Al borrar el grupo se borra. Quedan los 300 últimos mensajes de cada una.
begin;

alter table public.mensajes add column grupo uuid references public.grupos on delete cascade; -- sin grupo, la general
create index mensajes_grupo on public.mensajes (grupo, id);

-- Guarda un mensaje en su sala. Solo la llaman las dos funciones de abajo, que antes comprueban quién es y si está en ella
create function public.mensajes_decir(yo uuid, sala uuid, texto text, ficha text) returns void language plpgsql set search_path = '' as $$
declare t text;
begin
  -- De uno en uno por persona, para que el tope cuente bien
  perform 1 from public.personas p where p.id = yo for update;
  t := btrim(regexp_replace(regexp_replace(replace(coalesce(mensajes_decir.texto, ''), E'\r', ''), '[\x01-\x09\x0b-\x1f\x7f]', ' ', 'g'), '\n{3,}', E'\n\n', 'g'), E' \n');
  if char_length(t) not between 1 and 500 or coalesce(mensajes_decir.ficha, '') !~ '^[0-9a-f]{64}$' then raise exception 'datos'; end if;
  if exists (select 1 from public.mensajes m where m.persona = yo and m.ficha = mensajes_decir.ficha) then return; end if;
  if (select count(*) from public.mensajes m where m.persona = yo and m.creado > now() - interval '1 minute') >= 15 then raise exception 'despacio'; end if;
  insert into public.mensajes (persona, ficha, texto, grupo) values (yo, mensajes_decir.ficha, t, sala);
  delete from public.mensajes m where m.grupo is not distinct from sala
    and m.id <= (select n.id from public.mensajes n where n.grupo is not distinct from sala order by n.id desc offset 300 limit 1);
end $$;

-- La de la app anterior: igual que antes, pero solo con la sala general, para que nunca enseñe lo de un grupo
create or replace function public.acceso_chat(secreto text, que text default 'mirar', v text default null, texto text default null, ficha text default null, cual bigint default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto); ahora text;
begin
  if que = 'decir' then perform public.mensajes_decir(yo, null, acceso_chat.texto, acceso_chat.ficha);
  elsif que = 'borrar' then
    delete from public.mensajes m where m.id = cual and m.grupo is null and (m.persona = yo or exists (select 1 from public.personas p where p.id = yo and p.jefe));
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  select coalesce(max(m.id), 0) || '-' || count(*) into ahora from public.mensajes m where m.grupo is null;
  if ahora = acceso_chat.v then return json_build_object('v', ahora); end if;
  return json_build_object('v', ahora, 'mensajes', (select coalesce(json_agg(json_build_object('id', m.id, 'de', p.id, 'nombre', p.nombre, 'yo', p.id = yo, 'texto', m.texto, 'cuando', floor(extract(epoch from m.creado) * 1000)) order by m.id), '[]')
    from public.mensajes m join public.personas p on p.id = m.persona where m.grupo is null));
end $$;

-- Mis salas: la general y la de cada grupo en el que estoy, aunque no esté en el ranking. que: 'mirar', 'decir' o 'borrar' (lo suyo; quien manda, lo de cualquiera en sus salas)
-- v: { "general" o id del grupo: la v que ya tiene el móvil }. Devuelve [{ id, nombre, v, mensajes }], sin mensajes en las que siguen igual
create function public.acceso_salas(secreto text, que text default 'mirar', v jsonb default null, sala uuid default null, texto text default null, ficha text default null, cual bigint default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  if que = 'decir' then
    if sala is not null and not exists (select 1 from public.grupos_gente t where t.grupo = sala and t.persona = yo) then raise exception 'sala'; end if;
    perform public.mensajes_decir(yo, sala, acceso_salas.texto, acceso_salas.ficha);
  elsif que = 'borrar' then
    delete from public.mensajes m where m.id = cual
      and (m.grupo is null or exists (select 1 from public.grupos_gente t where t.grupo = m.grupo and t.persona = yo))
      and (m.persona = yo or exists (select 1 from public.personas p where p.id = yo and p.jefe));
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  return (
    with s as (select null::uuid as id, null::text as nombre, null::timestamptz as creado
        union all select g.id, g.nombre, g.creado from public.grupos g join public.grupos_gente t on t.grupo = g.id where t.persona = yo),
      a as (select s.*, (select coalesce(max(m.id), 0) || '-' || count(*) from public.mensajes m where m.grupo is not distinct from s.id) as ahora from s)
    select json_agg(json_build_object('id', a.id, 'nombre', a.nombre, 'v', a.ahora, 'mensajes', case when a.ahora is distinct from acceso_salas.v ->> coalesce(a.id::text, 'general') then
        (select coalesce(json_agg(json_build_object('id', m.id, 'de', p.id, 'nombre', p.nombre, 'yo', p.id = yo, 'texto', m.texto, 'cuando', floor(extract(epoch from m.creado) * 1000)) order by m.id), '[]')
          from public.mensajes m join public.personas p on p.id = m.persona where m.grupo is not distinct from a.id) end) order by a.creado nulls first) from a);
end $$;

revoke execute on function public.mensajes_decir(uuid, uuid, text, text), public.acceso_salas(text, text, jsonb, uuid, text, text, bigint) from public, anon, authenticated;
grant execute on function public.acceso_salas(text, text, jsonb, uuid, text, text, bigint) to anon;
commit;
