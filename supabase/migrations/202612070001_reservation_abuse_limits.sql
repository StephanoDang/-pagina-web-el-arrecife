-- Límites contra reservas repetidas o de broma (07/12/2026).
--
-- 1. Teléfono: una sola reserva pendiente por teléfono y fecha de visita. Se comparan
--    los últimos 9 dígitos, así "+51 922 798 039" y "922798039" cuentan como el mismo.
-- 2. IP: como máximo 5 solicitudes por dirección IP en 24 horas. Es un límite suave a
--    propósito: en Perú muchas personas comparten IP (datos móviles con CGNAT, WiFi de
--    familia u oficina). La IP no se guarda en claro: se guarda un hash con sal secreta
--    y se borra a las 48 horas. Sin cabecera de IP (pruebas, llamadas internas) no aplica.
--
-- Un reintento con el mismo request_id sigue devolviendo la reserva original sin
-- contar como solicitud nueva.

create schema if not exists private;
revoke all on schema private from public;

create table if not exists private.app_secrets (
  name text primary key,
  value text not null
);
revoke all on private.app_secrets from public;
insert into private.app_secrets (name, value)
values ('reservation_ip_salt', encode(sha256(convert_to(gen_random_uuid()::text || clock_timestamp()::text, 'UTF8')), 'hex'))
on conflict (name) do nothing;

alter table public.reservations add column if not exists client_ip_hash text;
create index if not exists reservations_ip_recent_idx
  on public.reservations(client_ip_hash, created_at) where client_ip_hash is not null;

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
  v_phone_key text;
  v_now timestamp := now() at time zone 'America/Lima';
  v_policy public.reservation_policy%rowtype;
  v_reservation public.reservations%rowtype;
  v_booked bigint;
  v_headers jsonb;
  v_ip text;
  v_ip_hash text;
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
  v_phone_key := right(regexp_replace(v_phone, '\D', '', 'g'), 9);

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

  -- IP del visitante según las cabeceras que PostgREST deja en request.headers.
  v_headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  v_ip := nullif(btrim(coalesce(v_headers ->> 'cf-connecting-ip',
    split_part(v_headers ->> 'x-forwarded-for', ',', 1), v_headers ->> 'x-real-ip', '')), '');
  if v_ip is not null then
    select encode(sha256(convert_to(s.value || '|' || v_ip, 'UTF8')), 'hex') into v_ip_hash
    from private.app_secrets s where s.name = 'reservation_ip_salt';
  end if;

  -- Orden fijo de bloqueos (IP y después fecha) para no provocar interbloqueos.
  if v_ip_hash is not null then
    perform pg_advisory_xact_lock(hashtext('el-arrecife:reservation-ip'), hashtext(v_ip_hash));
  end if;
  -- Serializa las solicitudes del mismo día: dos envíos simultáneos no pueden
  -- leer la misma ocupación y superar juntos la capacidad.
  perform pg_advisory_xact_lock(hashtext('el-arrecife:reservations'), hashtext(p_visit_date::text));

  -- La IP solo se conserva 48 horas.
  update public.reservations set client_ip_hash = null
  where client_ip_hash is not null and created_at < now() - interval '48 hours';

  if v_ip_hash is not null and (
    select count(*) from public.reservations r
    where r.client_ip_hash = v_ip_hash and r.created_at > now() - interval '24 hours'
  ) >= 5 then
    raise exception 'too_many_reservations' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.reservations r
    where r.visit_date = p_visit_date and r.status = 'pending'
      and right(regexp_replace(r.phone, '\D', '', 'g'), 9) = v_phone_key
  ) then
    raise exception 'reservation_already_pending' using errcode = 'P0001';
  end if;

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

  insert into public.reservations (request_id, visit_date, visit_time, customer_name, phone, people, status, client_ip_hash)
  values (p_request_id, p_visit_date, p_visit_time, v_name, v_phone, p_people, 'pending', v_ip_hash)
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
