-- Décima parte: el personaje de cada uno en el ranking (munecos.js). No depende de la novena, supabase-9-rachas.sql.
-- Son seis letras que dicen qué piezas lleva. Va en su propia función: quien tenga la app anterior no la llama y sigue funcionando.
begin;

alter table public.personas add column cara text check (cara ~ '^[0-9a-z]{6}$');

-- Al dejar de compartir se borra, como lo demás
create function public.personas_sin_cara() returns trigger language plpgsql set search_path = '' as $$
begin new.cara := null; return new; end $$;
create trigger quitar_cara before update of comparte on public.personas for each row when (not new.comparte) execute function public.personas_sin_cara();

-- Guarda el mío, si viene, y devuelve { id: cara } de quienes están en el ranking y lo han cambiado
create function public.acceso_caras(secreto text, cara text) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  perform 1 from public.personas p where p.id = yo and p.comparte and p.ratos for update;
  if not found then raise exception 'apagado'; end if;
  if acceso_caras.cara is not null then
    if acceso_caras.cara !~ '^[0-9a-z]{6}$' then raise exception 'datos'; end if;
    update public.personas p set cara = acceso_caras.cara where p.id = yo;
  end if;
  return (select coalesce(json_object_agg(p.id, p.cara), '{}') from public.personas p where p.comparte and p.estado = 'dentro' and p.cara is not null);
end $$;

revoke execute on function public.personas_sin_cara(), public.acceso_caras(text, text) from public, anon, authenticated;
grant execute on function public.acceso_caras(text, text) to anon;
commit;
