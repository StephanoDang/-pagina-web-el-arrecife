-- Eliminar cuentas del equipo (17/12/2026), desde la sección «Equipo» del panel.
-- Solo el gerente, nunca su propia cuenta, y solo cuentas ya rechazadas o desactivadas
-- (primero se quita el acceso; eliminar es el paso definitivo). Borra el usuario de
-- Authentication; su fila de staff_members desaparece con él. Pedidos, reservas, eventos y
-- promociones no están ligados a la cuenta y no cambian. La persona podría volver a
-- registrarse con el mismo correo (quedaría pendiente otra vez).

create or replace function public.delete_staff_member(p_user_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if not public.is_restaurant_manager() then
    raise exception 'manager_only' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id::text = auth.jwt() ->> 'sub' then
    raise exception 'cannot_change_own_access' using errcode = 'P0001';
  end if;
  select status into v_status from public.staff_members where user_id = p_user_id;
  if v_status is null then
    raise exception 'staff_not_found' using errcode = 'P0001';
  end if;
  if v_status not in ('rejected', 'disabled') then
    raise exception 'staff_must_be_disabled' using errcode = 'P0001';
  end if;

  update public.staff_members set reviewed_by = null where reviewed_by = p_user_id;
  begin
    if to_regclass('auth.users') is not null then
      execute 'delete from auth.users where id = $1' using p_user_id;
    end if;
  exception when foreign_key_violation then
    raise exception 'staff_delete_blocked' using errcode = 'P0001';
  end;
  -- Sin la relación con auth.users (pruebas locales) la fila se borra aquí.
  delete from public.staff_members where user_id = p_user_id;
end;
$$;

revoke all on function public.delete_staff_member(uuid) from public, anon;
grant execute on function public.delete_staff_member(uuid) to authenticated;
