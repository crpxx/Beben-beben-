-- Cuarta parte, después de supabase-3-copia-opcional.sql: clasificación entre quienes quieran compartir sus números.
-- Está apagado hasta que cada persona lo enciende. Aquí solo hay cifras por año: ni bebidas, ni horas, ni sitios.
-- Quien no comparte no ve a los demás, y al dejar de compartir se borra lo suyo.
begin;

alter table public.personas add column comparte boolean not null default false;

create table public.marcas (
  persona uuid not null references public.personas on delete cascade,
  anio int not null check (anio between 2000 and 2100),
  n int not null, cl int not null, cerveza int not null, cubata int not null, otra int not null,
  distintas int not null, secos int not null, racha int not null, medallas int not null,
  primary key (persona, anio),
  check (least(n, cl, cerveza, cubata, otra, distintas, secos, racha, medallas) >= 0),
  check (greatest(n, cerveza, cubata, otra, distintas) <= 50000 and cl <= 25000000 and greatest(secos, racha) <= 366 and medallas <= 1000)
);
alter table public.marcas enable row level security;
revoke all on public.marcas from public, anon, authenticated;

-- Igual que antes, y además dice si comparte
create or replace function public.acceso_estado(secreto text) returns json language plpgsql stable security definer set search_path = '' as $$
declare p public.personas := public.acceso_de(secreto); r jsonb;
begin
  if p.id is null then return json_build_object('estado', 'nada'); end if;
  r := jsonb_build_object('estado', p.estado, 'id', p.id, 'nombre', p.nombre, 'copia', p.pin is not null, 'pin', p.pin is not null and not p.pin_temporal, 'comparte', p.comparte);
  if p.jefe then r := r || jsonb_build_object('jefe', true, 'esperan',
    (select coalesce(jsonb_agg(q.nombre order by q.pedido), '[]') from public.personas q where q.estado = 'espera')); end if;
  return r;
end $$;

-- Empezar o dejar de compartir. Dejarlo se puede siempre, también desde fuera
create function public.acceso_compartir(secreto text, si boolean) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto);
begin
  if yo.id is null or si is null or si and yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  update public.personas p set comparte = si where p.id = yo.id;
  if not si then delete from public.marcas m where m.persona = yo.id; end if;
  return public.acceso_estado(secreto);
end $$;

-- Deja mis números y devuelve los de quienes comparten. marcas: { "2027": { n, cl, cerveza, … } }
create function public.acceso_amigos(secreto text, marcas jsonb) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  -- La fila se bloquea: si a la vez se deja de compartir en otro móvil, no vuelve a aparecer lo borrado
  perform 1 from public.personas p where p.id = yo and p.comparte for update;
  if not found then raise exception 'apagado'; end if;
  if jsonb_typeof(marcas) is distinct from 'object' or (select count(*) from jsonb_object_keys(marcas)) > 6 then raise exception 'datos'; end if;
  begin
    delete from public.marcas m where m.persona = yo;
    insert into public.marcas (persona, anio, n, cl, cerveza, cubata, otra, distintas, secos, racha, medallas)
      select yo, e.key::int, x.n, x.cl, x.cerveza, x.cubata, x.otra, x.distintas, x.secos, x.racha, x.medallas
      from jsonb_each(acceso_amigos.marcas) e, jsonb_to_record(e.value) as x(n int, cl int, cerveza int, cubata int, otra int, distintas int, secos int, racha int, medallas int);
  exception when data_exception or integrity_constraint_violation then raise exception 'datos';
  end;
  return (select coalesce(json_agg(json_build_object('id', p.id, 'nombre', p.nombre, 'yo', p.id = yo, 'anios',
      (select coalesce(jsonb_object_agg(m.anio, to_jsonb(m) - 'persona' - 'anio'), '{}') from public.marcas m where m.persona = p.id)) order by p.pedido), '[]')
    from public.personas p where p.comparte and p.estado = 'dentro');
end $$;

revoke execute on function public.acceso_compartir(text, boolean), public.acceso_amigos(text, jsonb) from public, anon, authenticated;
grant execute on function public.acceso_compartir(text, boolean), public.acceso_amigos(text, jsonb) to anon;
commit;
