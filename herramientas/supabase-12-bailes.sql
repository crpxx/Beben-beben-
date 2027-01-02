-- Duodécima parte, después de supabase-10-personajes.sql: el personaje puede ser de cualquier color y tiene baile (munecos.js).
-- A las seis letras se les suman, si vienen, seis cifras de color y una letra de baile. La app anterior sigue con acceso_caras y solo ve las seis primeras.
begin;

alter table public.personas drop constraint personas_cara_check, add constraint personas_cara_check check (cara ~ '^[0-9a-z]{6}([0-9a-f]{6}[0-9a-z])?$');

-- Guarda el mío, si viene, y devuelve { id: cara } de quienes están en el ranking y lo han cambiado
create function public.acceso_personajes(secreto text, cara text) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  perform 1 from public.personas p where p.id = yo and p.comparte and p.ratos for update;
  if not found then raise exception 'apagado'; end if;
  if acceso_personajes.cara is not null then
    if acceso_personajes.cara !~ '^[0-9a-z]{6}([0-9a-f]{6}[0-9a-z])?$' then raise exception 'datos'; end if;
    update public.personas p set cara = acceso_personajes.cara where p.id = yo;
  end if;
  return (select coalesce(json_object_agg(p.id, p.cara), '{}') from public.personas p where p.comparte and p.estado = 'dentro' and p.cara is not null);
end $$;

-- La de la app anterior: solo acepta y devuelve las seis primeras
create or replace function public.acceso_caras(secreto text, cara text) returns json language plpgsql security definer set search_path = '' as $$
begin
  if acceso_caras.cara !~ '^[0-9a-z]{6}$' then raise exception 'datos'; end if;
  return (select coalesce(json_object_agg(e.key, left(e.value, 6)), '{}') from json_each_text(public.acceso_personajes(secreto, acceso_caras.cara)) e);
end $$;

revoke execute on function public.acceso_personajes(text, text) from public, anon, authenticated;
grant execute on function public.acceso_personajes(text, text) to anon;
commit;
