-- Sexta parte, después de supabase-5-competicion.sql: las semanas y los meses, también por cervezas, cubatas y tintos y más.
-- Son opcionales: quien tenga la app anterior no las manda y sigue funcionando.
begin;

alter table public.periodos add column cerveza int, add column cubata int, add column otra int,
  add constraint periodos_tipos check (least(cerveza, cubata, otra) >= 0 and greatest(cerveza, cubata, otra) <= n);

-- Igual que antes, y además guarda los tres tipos. periodos: { "s2027-07-12": { n, cerveza, cubata, otra, distintas, secos, agua, puntos }, … }
create or replace function public.acceso_competir(secreto text, marcas jsonb, periodos jsonb) returns json language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.acceso_dentro(secreto);
begin
  perform 1 from public.personas p where p.id = yo and p.ratos for update;
  if not found then raise exception 'apagado'; end if;
  if jsonb_typeof(periodos) is distinct from 'object' or (select count(*) from jsonb_object_keys(periodos)) > 10 then raise exception 'datos'; end if;
  perform public.acceso_amigos(secreto, acceso_competir.marcas);
  begin
    delete from public.periodos m where m.persona = yo;
    insert into public.periodos (persona, periodo, n, distintas, secos, agua, puntos, cerveza, cubata, otra)
      select yo, e.key, x.n, x.distintas, x.secos, x.agua, x.puntos, x.cerveza, x.cubata, x.otra
      from jsonb_each(acceso_competir.periodos) e, jsonb_to_record(e.value) as x(n int, distintas int, secos int, agua int, puntos int, cerveza int, cubata int, otra int);
  exception when data_exception or integrity_constraint_violation then raise exception 'datos';
  end;
  return (select coalesce(json_agg(json_build_object('id', p.id, 'nombre', p.nombre, 'yo', p.id = yo,
      'anios', (select coalesce(jsonb_object_agg(m.anio, to_jsonb(m) - 'persona' - 'anio'), '{}') from public.marcas m where m.persona = p.id),
      'ratos', (select coalesce(jsonb_object_agg(m.periodo, jsonb_strip_nulls(to_jsonb(m)) - 'persona' - 'periodo'), '{}') from public.periodos m where m.persona = p.id)) order by p.pedido), '[]')
    from public.personas p where p.comparte and p.estado = 'dentro');
end $$;
commit;
