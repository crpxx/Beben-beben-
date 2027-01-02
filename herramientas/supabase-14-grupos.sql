-- Decimocuarta parte, después de supabase-6-tipos.sql: grupos de amigos dentro del ranking. No depende de la 9, la 11 ni la 13.
-- Solo los crea y los llena quien lleva la lista. No cambian lo que se ve en el ranking general: son el mismo ranking, con menos gente.
-- Cada uno recibe solo los grupos en los que está, y de ellos solo a quienes están en el ranking.
begin;

create table public.grupos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 30),
  creado timestamptz not null default now()
);
create table public.grupos_gente (
  grupo uuid not null references public.grupos on delete cascade,
  persona uuid not null references public.personas on delete cascade,
  primary key (grupo, persona)
);
create index grupos_gente_persona on public.grupos_gente (persona);
alter table public.grupos enable row level security;
alter table public.grupos_gente enable row level security;
revoke all on public.grupos, public.grupos_gente from public, anon, authenticated;

-- Mis grupos: [{ id, nombre, gente: [id de cada persona] }]
create function public.acceso_grupos(secreto text) returns json language plpgsql stable security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  if not exists (select 1 from public.personas p where p.id = yo and p.comparte and p.ratos) then raise exception 'apagado'; end if;
  return (select coalesce(json_agg(json_build_object('id', g.id, 'nombre', g.nombre, 'gente',
      (select coalesce(json_agg(p.id), '[]') from public.grupos_gente t join public.personas p on p.id = t.persona where t.grupo = g.id and p.comparte and p.estado = 'dentro')) order by g.creado), '[]')
    from public.grupos g where exists (select 1 from public.grupos_gente t where t.grupo = g.id and t.persona = yo));
end $$;

-- Solo para quien manda. que: 'mirar', 'crear' (y se mete en él), 'nombrar', 'borrar', 'meter' o 'sacar'
-- Devuelve { grupos: [{ id, nombre, gente }], personas: [{ id, nombre, yo, ranking }] }
create function public.acceso_grupos_mando(secreto text, que text default 'mirar', grupo uuid default null, nombre text default null, quien uuid default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); nuevo uuid;
begin
  if yo.id is null or not yo.jefe or yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  if que = 'crear' then
    if (select count(*) from public.grupos) >= 30 then raise exception 'lleno'; end if;
    insert into public.grupos (nombre) values (public.acceso_nombre(acceso_grupos_mando.nombre)) returning id into nuevo;
    insert into public.grupos_gente (grupo, persona) values (nuevo, yo.id);
  elsif que = 'nombrar' then update public.grupos g set nombre = public.acceso_nombre(acceso_grupos_mando.nombre) where g.id = acceso_grupos_mando.grupo;
  elsif que = 'borrar' then delete from public.grupos g where g.id = acceso_grupos_mando.grupo;
  elsif que = 'meter' then
    insert into public.grupos_gente (grupo, persona) select g.id, p.id from public.grupos g, public.personas p
      where g.id = acceso_grupos_mando.grupo and p.id = quien and p.estado = 'dentro' on conflict do nothing;
  elsif que = 'sacar' then delete from public.grupos_gente t where t.grupo = acceso_grupos_mando.grupo and t.persona = quien;
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  return json_build_object('nuevo', nuevo,
    'grupos', (select coalesce(json_agg(json_build_object('id', g.id, 'nombre', g.nombre, 'gente',
        (select coalesce(json_agg(p.id), '[]') from public.grupos_gente t join public.personas p on p.id = t.persona where t.grupo = g.id and p.estado = 'dentro')) order by g.creado), '[]') from public.grupos g),
    'personas', (select coalesce(json_agg(json_build_object('id', p.id, 'nombre', p.nombre, 'yo', p.id = yo.id, 'ranking', p.comparte) order by p.pedido), '[]') from public.personas p where p.estado = 'dentro'));
end $$;

revoke execute on function public.acceso_grupos(text), public.acceso_grupos_mando(text, text, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.acceso_grupos(text), public.acceso_grupos_mando(text, text, uuid, text, uuid) to anon;
commit;
