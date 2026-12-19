create or replace function public.delete_past_reservations(p_month date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (pg_catalog.now() at time zone 'America/Lima')::date;
  v_deleted integer;
begin
  if not public.is_restaurant_manager() then
    raise exception 'manager_only' using errcode = 'P0001';
  end if;

  if p_month is not null and (
    p_month <> pg_catalog.date_trunc('month', p_month)::date
    or p_month > pg_catalog.date_trunc('month', v_today)::date
  ) then
    raise exception 'invalid_month' using errcode = 'P0001';
  end if;

  delete from public.reservations r
  where r.visit_date < v_today
    and (
      p_month is null
      or (r.visit_date >= p_month and r.visit_date < (p_month + interval '1 month')::date)
    );

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.delete_past_reservations(date) from public, anon, authenticated;
grant execute on function public.delete_past_reservations(date) to authenticated;
