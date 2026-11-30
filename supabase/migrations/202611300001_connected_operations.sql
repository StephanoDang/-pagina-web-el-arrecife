-- Operaciones conectadas (días 49–52, 24–30/11/2026).
-- 1. Orden estable de la carta y fecha de actualización de platos.
-- 2. Guardado atómico de platos desde el panel (solo administradores).
-- 3. Reservas solo mediante public.create_reservation: validación de fecha,
--    horario y personas en el servidor, idempotencia por request_id y control
--    opcional de capacidad, serializado por fecha para evitar sobreventa.
--    Horario confirmado el 30/11 (todos los días, 11:00–17:00); el máximo de 10
--    personas es provisional (27/10) y la capacidad queda desactivada (null) hasta que el
--    restaurante confirme aforo por sede y duración de cada visita.

-- 1. Carta ---------------------------------------------------------------------

alter table public.dishes add column if not exists sort_order integer not null default 0;
create index if not exists dishes_sort_order_idx on public.dishes(sort_order);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists dishes_touch_updated_at on public.dishes;
create trigger dishes_touch_updated_at before update on public.dishes
  for each row execute function public.touch_updated_at();

-- 2. Guardado de platos ---------------------------------------------------------

-- security invoker: se aplican las políticas RLS del administrador que llama.
create or replace function public.admin_save_dish(
  p_code text,
  p_create boolean,
  p_name text,
  p_description text,
  p_category_code text,
  p_price_cents integer
)
returns jsonb
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_description text := btrim(coalesce(p_description, ''));
  v_dish_id uuid;
  v_category_id uuid;
  v_presentation_id uuid;
begin
  if not public.is_restaurant_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_code is null or p_code !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_code) > 80 then
    raise exception 'invalid_dish_code' using errcode = 'P0001';
  end if;
  if length(v_name) not between 1 and 80 then
    raise exception 'invalid_dish_name' using errcode = 'P0001';
  end if;
  if length(v_description) > 240 then
    raise exception 'invalid_dish_description' using errcode = 'P0001';
  end if;
  if p_price_cents is null or p_price_cents < 0 or p_price_cents > 10000000 then
    raise exception 'invalid_price' using errcode = 'P0001';
  end if;
  select id into v_category_id from public.menu_categories where code = p_category_code;
  if v_category_id is null then
    raise exception 'invalid_category' using errcode = 'P0001';
  end if;

  if p_create then
    insert into public.dishes (code, name, description, available, sort_order)
    values (p_code, v_name, v_description, true,
      coalesce((select max(sort_order) + 1 from public.dishes), 0))
    on conflict (code) do nothing
    returning id into v_dish_id;
    if v_dish_id is null then
      raise exception 'duplicate_dish_code' using errcode = 'P0001';
    end if;
    insert into public.dish_presentations (dish_id, code, name, price_cents, sort_order)
    values (v_dish_id, 'unica', 'Única', p_price_cents, 0);
    insert into public.dish_category_links (dish_id, category_id, is_primary, sort_order)
    values (v_dish_id, v_category_id, true, 0);
  else
    update public.dishes set name = v_name, description = v_description
    where code = p_code
    returning id into v_dish_id;
    if v_dish_id is null then
      raise exception 'dish_not_found' using errcode = 'P0001';
    end if;
    -- Solo cambia la primera presentación; las demás conservan sus precios.
    select id into v_presentation_id from public.dish_presentations
    where dish_id = v_dish_id order by sort_order, code limit 1;
    update public.dish_presentations set price_cents = p_price_cents where id = v_presentation_id;
    -- Nueva categoría principal: si ya era adicional, deja de serlo.
    if not exists (select 1 from public.dish_category_links
      where dish_id = v_dish_id and is_primary and category_id = v_category_id) then
      delete from public.dish_category_links where dish_id = v_dish_id and category_id = v_category_id;
      update public.dish_category_links set category_id = v_category_id
      where dish_id = v_dish_id and is_primary;
      if not found then
        insert into public.dish_category_links (dish_id, category_id, is_primary, sort_order)
        values (v_dish_id, v_category_id, true, 0);
      end if;
    end if;
  end if;

  return jsonb_build_object('code', p_code, 'created', p_create);
end;
$$;

revoke all on function public.admin_save_dish(text, boolean, text, text, text, integer) from public;
grant execute on function public.admin_save_dish(text, boolean, text, text, text, integer) to authenticated;

-- 3. Reservas -------------------------------------------------------------------

create table if not exists public.reservation_policy (
  id boolean primary key default true check (id),
  opens_at time not null default '11:00',
  closes_at time not null default '17:00',
  max_people integer not null default 10 check (max_people between 1 and 10),
  -- null = sin control automático de capacidad (reglas aún no confirmadas).
  capacity_people integer check (capacity_people is null or capacity_people > 0),
  visit_minutes integer check (visit_minutes is null or visit_minutes between 15 and 600),
  updated_at timestamptz not null default now(),
  check (opens_at < closes_at)
);
insert into public.reservation_policy (id) values (true) on conflict (id) do nothing;

alter table public.reservation_policy enable row level security;
create policy "Admins read reservation policy" on public.reservation_policy for select to authenticated
  using ((select public.is_restaurant_admin()));
create policy "Admins update reservation policy" on public.reservation_policy for update to authenticated
  using ((select public.is_restaurant_admin())) with check ((select public.is_restaurant_admin()));
revoke all on public.reservation_policy from anon, authenticated;
grant select, update (opens_at, closes_at, max_people, capacity_people, visit_minutes) on public.reservation_policy to authenticated;

drop trigger if exists reservation_policy_touch_updated_at on public.reservation_policy;
create trigger reservation_policy_touch_updated_at before update on public.reservation_policy
  for each row execute function public.touch_updated_at();

alter table public.reservations add column if not exists request_id uuid;
create unique index if not exists reservations_request_id_key on public.reservations(request_id);

-- Sin inserciones directas: así no se puede saltar la validación ni la capacidad.
drop policy if exists "Public creates pending reservations" on public.reservations;
revoke insert on public.reservations from anon, authenticated;

create or replace function public.create_reservation(
  p_request_id uuid,
  p_customer_name text,
  p_phone text,
  p_visit_date date,
  p_visit_time time,
  p_people integer
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := btrim(coalesce(p_phone, ''));
  v_now timestamp := now() at time zone 'America/Lima';
  v_policy public.reservation_policy%rowtype;
  v_reservation public.reservations%rowtype;
  v_booked bigint;
begin
  if p_request_id is null then
    raise exception 'invalid_request_id' using errcode = 'P0001';
  end if;

  select * into v_reservation from public.reservations where request_id = p_request_id;
  if found then
    return jsonb_build_object('reservation_id', v_reservation.id, 'status', v_reservation.status,
      'created_at', v_reservation.created_at, 'duplicate', true);
  end if;

  if length(v_name) not between 1 and 100 then
    raise exception 'invalid_customer_name' using errcode = 'P0001';
  end if;
  if length(v_phone) > 40 or regexp_replace(v_phone, '[\s().-]', '', 'g') !~ '^\+?[0-9]{7,15}$' then
    raise exception 'invalid_phone' using errcode = 'P0001';
  end if;

  select * into v_policy from public.reservation_policy where id;
  if p_people is null or p_people < 1 or p_people > v_policy.max_people then
    raise exception 'invalid_people' using errcode = 'P0001';
  end if;
  if p_visit_date is null or p_visit_date < v_now::date or p_visit_date > v_now::date + 365 then
    raise exception 'invalid_visit_date' using errcode = 'P0001';
  end if;
  if p_visit_time is null or p_visit_time < v_policy.opens_at or p_visit_time >= v_policy.closes_at
    or p_visit_time <> date_trunc('minute', p_visit_time) then
    raise exception 'invalid_visit_time' using errcode = 'P0001';
  end if;
  if p_visit_date = v_now::date and p_visit_time <= date_trunc('minute', v_now)::time then
    raise exception 'invalid_visit_time' using errcode = 'P0001';
  end if;

  -- Serializa las solicitudes del mismo día: dos envíos simultáneos no pueden
  -- leer la misma ocupación y superar juntos la capacidad.
  perform pg_advisory_xact_lock(hashtext('el-arrecife:reservations'), hashtext(p_visit_date::text));

  if v_policy.capacity_people is not null and v_policy.visit_minutes is not null then
    select coalesce(sum(r.people), 0) into v_booked
    from public.reservations r
    where r.visit_date = p_visit_date and r.status in ('pending', 'confirmed')
      and r.visit_time < p_visit_time + make_interval(mins => v_policy.visit_minutes)
      and p_visit_time < r.visit_time + make_interval(mins => v_policy.visit_minutes);
    if v_booked + p_people > v_policy.capacity_people then
      raise exception 'capacity_exceeded' using errcode = 'P0001';
    end if;
  end if;

  insert into public.reservations (request_id, visit_date, visit_time, customer_name, phone, people, status)
  values (p_request_id, p_visit_date, p_visit_time, v_name, v_phone, p_people, 'pending')
  on conflict (request_id) do nothing
  returning * into v_reservation;

  if v_reservation.id is null then
    select * into v_reservation from public.reservations where request_id = p_request_id;
    return jsonb_build_object('reservation_id', v_reservation.id, 'status', v_reservation.status,
      'created_at', v_reservation.created_at, 'duplicate', true);
  end if;

  return jsonb_build_object('reservation_id', v_reservation.id, 'status', v_reservation.status,
    'created_at', v_reservation.created_at, 'duplicate', false);
end;
$$;

revoke all on function public.create_reservation(uuid, text, text, date, time, integer) from public;
grant execute on function public.create_reservation(uuid, text, text, date, time, integer) to anon, authenticated;
