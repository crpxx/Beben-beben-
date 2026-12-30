-- Tercera parte, después de supabase-2-apuntes.sql: se entra solo con el nombre, y la copia en la nube es para quien la active con un PIN.
-- Tener PIN y tener copia es lo mismo: sin PIN no se guarda nada.
begin;

-- El nombre solo tiene que ser único entre quienes tienen copia, porque con él y el PIN se recupera
drop index public.personas_nombre;
create unique index personas_nombre on public.personas (public.acceso_clave(nombre)) where pin is not null;

create or replace function public.acceso_estado(secreto text) returns json language plpgsql stable security definer set search_path = '' as $$
declare p public.personas := public.acceso_de(secreto); r jsonb;
begin
  if p.id is null then return json_build_object('estado', 'nada'); end if;
  r := jsonb_build_object('estado', p.estado, 'id', p.id, 'nombre', p.nombre, 'copia', p.pin is not null, 'pin', p.pin is not null and not p.pin_temporal);
  if p.jefe then r := r || jsonb_build_object('jefe', true, 'esperan',
    (select coalesce(jsonb_agg(q.nombre order by q.pedido), '[]') from public.personas q where q.estado = 'espera')); end if;
  return r;
end $$;

-- Activar la copia: nombre con el que se recuperará y PIN
create function public.acceso_copia(secreto text, nombre text, pin text) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  update public.personas p set nombre = public.acceso_nombre(acceso_copia.nombre), pin = public.acceso_cifrar(acceso_copia.pin), pin_temporal = false, fallos = 0, bloqueo = null where p.id = yo;
  return public.acceso_estado(secreto);
exception when unique_violation then raise exception 'nombre';
end $$;

-- Desactivarla: se borra todo lo guardado, versiones anteriores incluidas, y el PIN
create function public.acceso_sin_copia(secreto text) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto);
begin
  if yo.id is null then raise exception 'permiso'; end if;
  update public.personas p set pin = null, pin_temporal = false, fallos = 0, bloqueo = null where p.id = yo.id;
  delete from public.apuntes a where a.persona = yo.id;
  delete from public.versiones v where v.persona = yo.id;
  return public.acceso_estado(secreto);
end $$;

-- Recuperar la copia en otro móvil. Los fallos se devuelven en vez de lanzarse como error: un error desharía la cuenta de intentos
create function public.acceso_recuperar(secreto text, nombre text, pin text) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); o public.personas; nom text := public.acceso_nombre(nombre); ll bytea := public.acceso_llave(secreto);
begin
  -- Quien manda, quien está fuera y quien ya tiene su propia copia no cambian de persona
  if yo.jefe or yo.estado = 'fuera' or yo.pin is not null and public.acceso_clave(yo.nombre) <> public.acceso_clave(nom) and yo.estado = 'dentro' then raise exception 'permiso'; end if;
  select * into o from public.personas p where public.acceso_clave(p.nombre) = public.acceso_clave(nom) and p.pin is not null for update;
  if o.id is null then return json_build_object('fallo', 'pin'); end if;
  if o.bloqueo > now() then return json_build_object('fallo', 'bloqueo', 'minutos', ceil(extract(epoch from o.bloqueo - now()) / 60)); end if;
  if extensions.crypt(coalesce(acceso_recuperar.pin, ''), o.pin) <> o.pin then
    -- A partir del quinto fallo hay que esperar, cada vez el doble y como mucho un día
    update public.personas p set fallos = p.fallos + 1,
      bloqueo = case when p.fallos >= 4 then now() + least(interval '1 day', interval '15 minutes' * power(2, least(p.fallos - 4, 10))) end where p.id = o.id;
    return json_build_object('fallo', 'pin');
  end if;
  update public.personas p set fallos = 0, bloqueo = null where p.id = o.id;
  insert into public.moviles (llave, persona) values (ll, o.id) on conflict (llave) do update set persona = excluded.persona, alta = now();
  -- Si este móvil ya había pedido entrar con otro nombre, no deja un fantasma en la lista
  delete from public.personas p where p.id = yo.id and p.id <> o.id and not exists (select 1 from public.moviles m where m.persona = p.id);
  return public.acceso_estado(secreto);
end $$;

create or replace function public.acceso_pin(secreto text, pin text) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto);
begin
  if yo.id is null then raise exception 'permiso'; end if;
  update public.personas p set pin = public.acceso_cifrar(acceso_pin.pin), pin_temporal = false, fallos = 0, bloqueo = null where p.id = yo.id;
  delete from public.moviles m where m.persona = yo.id and m.llave <> public.acceso_llave(secreto);
  return public.acceso_estado(secreto);
exception when unique_violation then raise exception 'nombre';
end $$;

-- El PIN de paso es solo para quien tiene copia
create or replace function public.acceso_pin_nuevo(secreto text, quien uuid) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); n text; b bytea := extensions.gen_random_bytes(4);
begin
  if yo.id is null or not yo.jefe or yo.estado <> 'dentro' or quien = yo.id then raise exception 'permiso'; end if;
  n := (100000 + (get_byte(b, 0)::bigint * 16777216 + get_byte(b, 1) * 65536 + get_byte(b, 2) * 256 + get_byte(b, 3)) % 900000)::text;
  update public.personas p set pin = extensions.crypt(n, extensions.gen_salt('bf', 10)), pin_temporal = true, fallos = 0, bloqueo = null where p.id = quien and p.pin is not null;
  if not found then raise exception 'permiso'; end if;
  return json_build_object('pin', n);
end $$;

create or replace function public.acceso_lista(secreto text, que text default 'mirar', quien uuid default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto);
begin
  if yo.id is null or not yo.jefe or yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  if que = 'dentro' then update public.personas p set estado = 'dentro' where p.id = quien and p.id <> yo.id;
  elsif que = 'fuera' then update public.personas p set estado = 'fuera', jefe = false where p.id = quien and p.id <> yo.id;
  elsif que = 'olvidar' then delete from public.personas p where p.id = quien and p.id <> yo.id;
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  return (select coalesce(json_agg(json_build_object('id', p.id, 'nombre', p.nombre, 'estado', p.estado, 'jefe', p.jefe, 'pedido', p.pedido, 'copia', p.pin is not null, 'yo', p.id = yo.id) order by p.pedido), '[]') from public.personas p);
end $$;

create or replace function public.acceso_guardar(secreto text, datos jsonb, rev bigint) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto); a public.apuntes; cuantos int; r bigint;
begin
  if jsonb_typeof(datos) is distinct from 'object' or jsonb_typeof(datos -> 'tragos') is distinct from 'array' then raise exception 'datos'; end if;
  if octet_length(datos::text) > 4000000 then raise exception 'grande'; end if;
  cuantos := jsonb_array_length(datos -> 'tragos');
  -- De uno en uno, también la primera vez. Si la copia se ha desactivado desde otro móvil, no se vuelve a guardar nada
  perform 1 from public.personas p where p.id = yo and p.pin is not null for update;
  if not found then raise exception 'sincopia'; end if;
  select * into a from public.apuntes x where x.persona = yo;
  if coalesce(a.rev, 0) is distinct from acceso_guardar.rev then return json_build_object('id', yo, 'rev', coalesce(a.rev, 0), 'datos', a.datos, 'choque', true); end if;
  -- Empieza en la hora y no en 1: tras desactivar y volver a activar, un móvil atrasado no confunde lo nuevo con lo viejo
  r := greatest(coalesce(a.rev, 0) + 1, (extract(epoch from clock_timestamp()) * 1000)::bigint);
  if a.persona is null then insert into public.apuntes (persona, datos, n, rev) values (yo, acceso_guardar.datos, cuantos, r); return json_build_object('id', yo, 'rev', r); end if;
  -- Se aparta lo anterior al empezar un día nuevo y siempre que desaparezcan varios apuntes de golpe. Quedan las 30 últimas
  if (a.cuando at time zone 'Europe/Madrid')::date < (now() at time zone 'Europe/Madrid')::date or cuantos <= a.n - 3 then
    insert into public.versiones (persona, datos, n, cuando) values (yo, a.datos, a.n, a.cuando);
    delete from public.versiones v where v.persona = yo and v.id not in (select w.id from public.versiones w where w.persona = yo order by w.id desc limit 30);
  end if;
  update public.apuntes x set datos = acceso_guardar.datos, n = cuantos, rev = r, cuando = now() where x.persona = yo;
  return json_build_object('id', yo, 'rev', r);
end $$;

-- acceso_entrar solo la usa la versión 19 de la app, que pedía el PIN a todo el mundo. Cuando no quede ningún móvil con ella, se puede quitar
create or replace function public.acceso_entrar(secreto text, nombre text, pin text) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); quien uuid;
begin
  if yo.id is not null and yo.estado <> 'espera' then return public.acceso_estado(secreto); end if;
  if exists (select 1 from public.personas p where public.acceso_clave(p.nombre) = public.acceso_clave(public.acceso_nombre(acceso_entrar.nombre)) and p.pin is not null and p.id is distinct from yo.id) then
    return public.acceso_recuperar(secreto, nombre, pin);
  elsif yo.id is not null then
    update public.personas p set nombre = public.acceso_nombre(acceso_entrar.nombre), pin = public.acceso_cifrar(acceso_entrar.pin), pin_temporal = false where p.id = yo.id;
  else
    if (select count(*) from public.personas p where p.estado = 'espera') >= 100 then raise exception 'lleno'; end if;
    insert into public.personas (nombre, pin) values (public.acceso_nombre(acceso_entrar.nombre), public.acceso_cifrar(acceso_entrar.pin)) returning id into quien;
    insert into public.moviles (llave, persona) values (public.acceso_llave(secreto), quien);
  end if;
  return public.acceso_estado(secreto);
exception when unique_violation then raise exception 'nombre';
end $$;

drop table if exists public.mando; -- sobraba desde que no se puede tomar el mando desde la app
revoke execute on function public.acceso_copia(text, text, text), public.acceso_sin_copia(text), public.acceso_recuperar(text, text, text) from public, anon, authenticated;
grant execute on function public.acceso_copia(text, text, text), public.acceso_sin_copia(text), public.acceso_recuperar(text, text, text) to anon;
commit;
