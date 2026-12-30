-- Quinta parte, después de supabase-4-amigos.sql: la competición de semana, mes y año.
-- Son más datos que los de antes, así que cada persona lo acepta aparte (columna ratos), y solo los ve quien también lo ha aceptado.
-- Siguen siendo totales: ni bebidas, ni horas, ni sitios.
begin;

alter table public.personas add column ratos boolean not null default false;

create table public.periodos (
  persona uuid not null references public.personas on delete cascade,
  -- «2027», «m2027-07» (mes) o «s2027-07-12» (semana, por su lunes)
  periodo text not null check (periodo ~ '^([0-9]{4}|m[0-9]{4}-[0-9]{2}|s[0-9]{4}-[0-9]{2}-[0-9]{2})$'),
  n int not null, distintas int not null, secos int not null, agua int not null, puntos int not null,
  primary key (persona, periodo),
  check (least(n, distintas, secos, agua, puntos) >= 0),
  check (greatest(n, distintas) <= 50000 and greatest(secos, agua) <= 366 and puntos <= 1464)
);
alter table public.periodos enable row level security;
revoke all on public.periodos from public, anon, authenticated;

-- Igual que antes, y además dice si compite
create or replace function public.acceso_estado(secreto text) returns json language plpgsql stable security definer set search_path = '' as $$
declare p public.personas := public.acceso_de(secreto); r jsonb;
begin
  if p.id is null then return json_build_object('estado', 'nada'); end if;
  r := jsonb_build_object('estado', p.estado, 'id', p.id, 'nombre', p.nombre, 'copia', p.pin is not null, 'pin', p.pin is not null and not p.pin_temporal, 'comparte', p.comparte, 'ratos', p.ratos);
  if p.jefe then r := r || jsonb_build_object('jefe', true, 'esperan',
    (select coalesce(jsonb_agg(q.nombre order by q.pedido), '[]') from public.personas q where q.estado = 'espera')); end if;
  return r;
end $$;

-- Dejar de compartir borra también lo de la competición
create or replace function public.acceso_compartir(secreto text, si boolean) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto);
begin
  if yo.id is null or si is null or si and yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  update public.personas p set comparte = si, ratos = p.ratos and si where p.id = yo.id;
  if not si then
    delete from public.marcas m where m.persona = yo.id;
    delete from public.periodos m where m.persona = yo.id;
  end if;
  return public.acceso_estado(secreto);
end $$;

-- Entrar en la competición. Se sale con acceso_compartir(false)
create function public.acceso_entrar_competicion(secreto text) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  update public.personas p set comparte = true, ratos = true where p.id = yo;
  return public.acceso_estado(secreto);
end $$;

-- Deja mis números y devuelve los de los demás. periodos: { "s2027-07-12": { n, distintas, secos, agua, puntos }, … }
create function public.acceso_competir(secreto text, marcas jsonb, periodos jsonb) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  perform 1 from public.personas p where p.id = yo and p.ratos for update;
  if not found then raise exception 'apagado'; end if;
  if jsonb_typeof(periodos) is distinct from 'object' or (select count(*) from jsonb_object_keys(periodos)) > 10 then raise exception 'datos'; end if;
  perform public.acceso_amigos(secreto, acceso_competir.marcas);
  begin
    delete from public.periodos m where m.persona = yo;
    insert into public.periodos (persona, periodo, n, distintas, secos, agua, puntos)
      select yo, e.key, x.n, x.distintas, x.secos, x.agua, x.puntos
      from jsonb_each(acceso_competir.periodos) e, jsonb_to_record(e.value) as x(n int, distintas int, secos int, agua int, puntos int);
  exception when data_exception or integrity_constraint_violation then raise exception 'datos';
  end;
  return (select coalesce(json_agg(json_build_object('id', p.id, 'nombre', p.nombre, 'yo', p.id = yo,
      'anios', (select coalesce(jsonb_object_agg(m.anio, to_jsonb(m) - 'persona' - 'anio'), '{}') from public.marcas m where m.persona = p.id),
      'ratos', (select coalesce(jsonb_object_agg(m.periodo, to_jsonb(m) - 'persona' - 'periodo'), '{}') from public.periodos m where m.persona = p.id)) order by p.pedido), '[]')
    from public.personas p where p.comparte and p.estado = 'dentro');
end $$;

revoke execute on function public.acceso_entrar_competicion(text), public.acceso_competir(text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.acceso_entrar_competicion(text), public.acceso_competir(text, jsonb, jsonb) to anon;
commit;
