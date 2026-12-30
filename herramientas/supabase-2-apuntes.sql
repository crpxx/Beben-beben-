-- Segunda parte, después de supabase.sql: cada persona entra con su nombre y un PIN, y sus apuntes se guardan con su usuario.
-- Igual que la lista, las tablas están cerradas y solo se llega a ellas por las funciones, que miran de quién es el secreto.
begin;

-- Una persona puede tener varios móviles, y cada uno guarda su propio secreto
create table public.moviles (
  llave bytea primary key,
  persona uuid not null references public.personas on delete cascade,
  alta timestamptz not null default now()
);
create index moviles_persona on public.moviles (persona);
insert into public.moviles (llave, persona, alta) select llave, id, pedido from public.personas;

alter table public.personas
  drop column llave,
  add column pin text,                                  -- cifrado con bcrypt
  add column pin_temporal boolean not null default false, -- lo puso quien manda: la app pide cambiarlo
  add column fallos int not null default 0,
  add column bloqueo timestamptz;

-- lo guardado ahora y lo guardado antes. rev cambia cada vez: así un móvil atrasado no pisa lo que no ha visto
create table public.apuntes (
  persona uuid primary key references public.personas on delete cascade,
  datos jsonb not null,
  n int not null,
  rev bigint not null default 1,
  cuando timestamptz not null default now()
);
create table public.versiones (
  id bigint generated always as identity primary key,
  persona uuid not null references public.personas on delete cascade,
  datos jsonb not null,
  n int not null,
  cuando timestamptz not null
);
create index versiones_persona on public.versiones (persona, id desc);
alter table public.moviles enable row level security;
alter table public.apuntes enable row level security;
alter table public.versiones enable row level security;
revoke all on public.moviles, public.apuntes, public.versiones from public, anon, authenticated;

-- «María Luisa» y «maria luisa» son la misma persona
create function public.acceso_clave(nombre text) returns text language sql immutable set search_path = '' as $$
  select translate(lower(nombre), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc') $$;
create unique index personas_nombre on public.personas (public.acceso_clave(nombre));

create function public.acceso_de(secreto text) returns public.personas language sql stable set search_path = '' as $$
  select p.* from public.personas p join public.moviles m on m.persona = p.id where m.llave = public.acceso_llave(secreto) $$;

create or replace function public.acceso_estado(secreto text) returns json language plpgsql stable security definer set search_path = '' as $$
declare p public.personas := public.acceso_de(secreto); r jsonb;
begin
  if p.id is null then return json_build_object('estado', 'nada'); end if;
  r := jsonb_build_object('estado', p.estado, 'id', p.id, 'nombre', p.nombre, 'pin', p.pin is not null and not p.pin_temporal);
  if p.jefe then r := r || jsonb_build_object('jefe', true, 'esperan',
    (select coalesce(jsonb_agg(q.nombre order by q.pedido), '[]') from public.personas q where q.estado = 'espera')); end if;
  return r;
end $$;

create function public.acceso_cifrar(pin text) returns text language plpgsql volatile set search_path = '' as $$
begin
  if pin is null or pin !~ '^[0-9]{6}$' or pin ~ '^(.)\1{5}$' or pin in ('123456', '654321', '012345', '543210', '123123') then raise exception 'pin'; end if;
  return extensions.crypt(pin, extensions.gen_salt('bf', 10));
end $$;

-- Entrar con nombre y PIN. Si el nombre no existe, se pide entrar. Los fallos se devuelven en vez de lanzarse como error:
-- un error desharía la cuenta de intentos
create function public.acceso_entrar(secreto text, nombre text, pin text) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); o public.personas; nom text := public.acceso_nombre(nombre); quien uuid;
begin
  if yo.id is not null and yo.estado <> 'espera' then return public.acceso_estado(secreto); end if;
  select * into o from public.personas p where public.acceso_clave(p.nombre) = public.acceso_clave(nom) for update;
  if o.id is not null and o.id is distinct from yo.id then
    if o.pin is null then return json_build_object('fallo', 'sinpin'); end if;
    if o.bloqueo > now() then return json_build_object('fallo', 'bloqueo', 'minutos', ceil(extract(epoch from o.bloqueo - now()) / 60)); end if;
    if extensions.crypt(coalesce(acceso_entrar.pin, ''), o.pin) <> o.pin then
      -- A partir del quinto fallo hay que esperar, cada vez el doble y como mucho un día
      update public.personas p set fallos = p.fallos + 1,
        bloqueo = case when p.fallos >= 4 then now() + least(interval '1 day', interval '15 minutes' * power(2, least(p.fallos - 4, 10))) end where p.id = o.id;
      return json_build_object('fallo', 'pin');
    end if;
    update public.personas p set fallos = 0, bloqueo = null where p.id = o.id;
    insert into public.moviles (llave, persona) values (public.acceso_llave(secreto), o.id) on conflict (llave) do update set persona = excluded.persona, alta = now();
    -- Quien se equivocó de nombre y esperaba con otro no deja un fantasma en la lista
    delete from public.personas p where p.id = yo.id and not exists (select 1 from public.moviles m where m.persona = p.id);
  elsif yo.id is not null then
    update public.personas p set nombre = nom, pin = public.acceso_cifrar(acceso_entrar.pin), pin_temporal = false where p.id = yo.id;
  else
    if (select count(*) from public.personas p where p.estado = 'espera') >= 100 then raise exception 'lleno'; end if;
    insert into public.personas (nombre, pin) values (nom, public.acceso_cifrar(acceso_entrar.pin)) returning id into quien;
    insert into public.moviles (llave, persona) values (public.acceso_llave(secreto), quien);
  end if;
  return public.acceso_estado(secreto);
exception when unique_violation then raise exception 'nombre';
end $$;

-- Poner o cambiar mi PIN. Cierra mis otros móviles, por si alguno se ha perdido
create function public.acceso_pin(secreto text, pin text) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto);
begin
  if yo.id is null then raise exception 'permiso'; end if;
  update public.personas p set pin = public.acceso_cifrar(acceso_pin.pin), pin_temporal = false, fallos = 0, bloqueo = null where p.id = yo.id;
  delete from public.moviles m where m.persona = yo.id and m.llave <> public.acceso_llave(secreto);
  return public.acceso_estado(secreto);
end $$;

-- Quien manda le da un PIN de paso a quien ha olvidado el suyo
create function public.acceso_pin_nuevo(secreto text, quien uuid) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); n text; b bytea := extensions.gen_random_bytes(4);
begin
  if yo.id is null or not yo.jefe or yo.estado <> 'dentro' or quien = yo.id then raise exception 'permiso'; end if;
  n := (100000 + (get_byte(b, 0)::bigint * 16777216 + get_byte(b, 1) * 65536 + get_byte(b, 2) * 256 + get_byte(b, 3)) % 900000)::text;
  update public.personas p set pin = extensions.crypt(n, extensions.gen_salt('bf', 10)), pin_temporal = true, fallos = 0, bloqueo = null where p.id = quien;
  if not found then raise exception 'permiso'; end if;
  return json_build_object('pin', n);
end $$;

-- Para móviles con la app anterior, que piden sin PIN
create or replace function public.acceso_pedir(secreto text, nombre text) returns json language plpgsql security definer set search_path = '' as $$
declare quien uuid;
begin
  if (public.acceso_de(secreto)).id is null then
    if (select count(*) from public.personas p where p.estado = 'espera') >= 100 then raise exception 'lleno'; end if;
    insert into public.personas (nombre) values (public.acceso_nombre(acceso_pedir.nombre)) returning id into quien;
    insert into public.moviles (llave, persona) values (public.acceso_llave(secreto), quien);
  end if;
  return public.acceso_estado(secreto);
exception when unique_violation then raise exception 'nombre';
end $$;

-- «Olvidar» borra también lo guardado y sus versiones
create or replace function public.acceso_lista(secreto text, que text default 'mirar', quien uuid default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto);
begin
  if yo.id is null or not yo.jefe or yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  if que = 'dentro' then update public.personas p set estado = 'dentro' where p.id = quien and p.id <> yo.id;
  elsif que = 'fuera' then update public.personas p set estado = 'fuera', jefe = false where p.id = quien and p.id <> yo.id;
  elsif que = 'olvidar' then delete from public.personas p where p.id = quien and p.id <> yo.id;
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  return (select coalesce(json_agg(json_build_object('id', p.id, 'nombre', p.nombre, 'estado', p.estado, 'jefe', p.jefe, 'pedido', p.pedido, 'yo', p.id = yo.id) order by p.pedido), '[]') from public.personas p);
end $$;

-- ---------- Los apuntes. Cada función trabaja solo con la persona dueña del secreto ----------
create function public.acceso_dentro(secreto text) returns uuid language plpgsql stable set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto);
begin
  if yo.id is null or yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  return yo.id;
end $$;

-- Si el móvil ya tiene la última, no se le manda otra vez
create function public.acceso_traer(secreto text, rev bigint default 0) returns json language plpgsql stable security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto); a public.apuntes;
begin
  select * into a from public.apuntes x where x.persona = yo;
  if a.persona is null then return json_build_object('id', yo, 'rev', 0); end if;
  return json_build_object('id', yo, 'rev', a.rev, 'datos', case when a.rev is distinct from acceso_traer.rev then a.datos end);
end $$;

-- rev es la última que vio el móvil. Si ya hay otra, no se guarda nada y se le devuelve para que junte las dos
create function public.acceso_guardar(secreto text, datos jsonb, rev bigint) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto); a public.apuntes; cuantos int;
begin
  if jsonb_typeof(datos) is distinct from 'object' or jsonb_typeof(datos -> 'tragos') is distinct from 'array' then raise exception 'datos'; end if;
  if octet_length(datos::text) > 4000000 then raise exception 'grande'; end if;
  cuantos := jsonb_array_length(datos -> 'tragos');
  perform 1 from public.personas p where p.id = yo for update; -- de uno en uno, también la primera vez
  select * into a from public.apuntes x where x.persona = yo;
  if coalesce(a.rev, 0) is distinct from acceso_guardar.rev then return json_build_object('id', yo, 'rev', coalesce(a.rev, 0), 'datos', a.datos, 'choque', true); end if;
  if a.persona is null then insert into public.apuntes (persona, datos, n) values (yo, acceso_guardar.datos, cuantos); return json_build_object('id', yo, 'rev', 1); end if;
  -- Se aparta lo anterior al empezar un día nuevo y siempre que desaparezcan varios apuntes de golpe. Quedan las 30 últimas
  if (a.cuando at time zone 'Europe/Madrid')::date < (now() at time zone 'Europe/Madrid')::date or cuantos <= a.n - 3 then
    insert into public.versiones (persona, datos, n, cuando) values (yo, a.datos, a.n, a.cuando);
    delete from public.versiones v where v.persona = yo and v.id not in (select w.id from public.versiones w where w.persona = yo order by w.id desc limit 30);
  end if;
  update public.apuntes x set datos = acceso_guardar.datos, n = cuantos, rev = a.rev + 1, cuando = now() where x.persona = yo;
  return json_build_object('id', yo, 'rev', a.rev + 1);
end $$;

-- Sin id, la lista de versiones anteriores; con id, esa versión
create function public.acceso_versiones(secreto text, cual bigint default null) returns json language plpgsql stable security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  if cual is not null then return (select v.datos from public.versiones v where v.persona = yo and v.id = cual); end if;
  return (select coalesce(json_agg(json_build_object('id', v.id, 'n', v.n, 'cuando', v.cuando) order by v.id desc), '[]') from public.versiones v where v.persona = yo);
end $$;

drop function if exists public.acceso_mandar(text, text, text);
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.acceso_estado(text), public.acceso_pedir(text, text), public.acceso_entrar(text, text, text), public.acceso_pin(text, text),
  public.acceso_pin_nuevo(text, uuid), public.acceso_lista(text, text, uuid), public.acceso_traer(text, bigint), public.acceso_guardar(text, jsonb, bigint), public.acceso_versiones(text, bigint) to anon;
commit;
