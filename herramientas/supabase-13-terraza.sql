-- Decimotercera parte: el ranking de la terraza (terraza.js). No depende de la 9 ni de la 11.
-- Va aparte del de Amigos: se entra a propósito desde la terraza, y solo lo ve quien también ha entrado.
-- Son totales de la semana, el mes y el año en curso: ni días, ni horas. Estar en el ranking es tener filas aquí.
begin;

create table public.humos (
  persona uuid not null references public.personas on delete cascade,
  -- «2027», «m2027-07» (mes) o «s2027-07-12» (semana, por su lunes)
  periodo text not null check (periodo ~ '^([0-9]{4}|m[0-9]{4}-[0-9]{2}|s[0-9]{4}-[0-9]{2}-[0-9]{2})$'),
  cigarro int not null, vape int not null, porro int not null, puro int not null,
  primary key (persona, periodo),
  check (least(cigarro, vape, porro, puro) >= 0 and greatest(cigarro, vape, porro, puro) <= 50000)
);
alter table public.humos enable row level security;
revoke all on public.humos from public, anon, authenticated;

-- que: 'entrar' (deja mis números por primera vez), 'contar' (los pone al día, si sigo dentro) o 'quitar' (los borra).
-- periodos: { "s2027-07-12": { cigarro, vape, porro, puro }, … }. Devuelve los de todos los que están, salvo al quitar
create function public.acceso_terraza(secreto text, que text, periodos jsonb default null) returns json language plpgsql security definer set search_path = '' as $$
declare p public.personas := public.acceso_de(secreto);
begin
  if p.id is null then raise exception 'permiso'; end if;
  -- De uno en uno: lo que estuviera en marcha no puede reaparecer después de borrarlo
  perform 1 from public.personas q where q.id = p.id for update;
  if que = 'quitar' then delete from public.humos h where h.persona = p.id; return '{"si": false}'; end if;
  if p.estado <> 'dentro' then raise exception 'permiso'; end if;
  if que = 'contar' then
    if not exists (select 1 from public.humos h where h.persona = p.id) then raise exception 'apagado'; end if;
  elsif que is distinct from 'entrar' then raise exception 'datos'; end if;
  if jsonb_typeof(periodos) is distinct from 'object' or (select count(*) from jsonb_object_keys(periodos)) not between 1 and 3 then raise exception 'datos'; end if;
  begin
    delete from public.humos h where h.persona = p.id;
    insert into public.humos (persona, periodo, cigarro, vape, porro, puro)
      select p.id, e.key, x.cigarro, x.vape, x.porro, x.puro
      from jsonb_each(acceso_terraza.periodos) e, jsonb_to_record(e.value) as x(cigarro int, vape int, porro int, puro int);
  exception when data_exception or integrity_constraint_violation then raise exception 'datos';
  end;
  return (select json_agg(json_build_object('id', q.id, 'nombre', q.nombre, 'yo', q.id = p.id, 'cara', q.cara, 'ratos', t.ratos) order by q.pedido)
    from public.personas q join (select h.persona, jsonb_object_agg(h.periodo, to_jsonb(h) - 'persona' - 'periodo') ratos from public.humos h group by h.persona) t on t.persona = q.id
    where q.estado = 'dentro');
end $$;

revoke execute on function public.acceso_terraza(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.acceso_terraza(text, text, jsonb) to anon;
commit;
