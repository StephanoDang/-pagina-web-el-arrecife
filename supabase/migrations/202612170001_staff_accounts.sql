-- Cuentas del equipo (17/12/2026): registro desde /admin/registro, aprobación del gerente
-- y dos tipos de cuenta.
--   manager (gerente): el panel completo, incluida la carta (precios, nombres, categorías) y la
--                      sección «Equipo», donde aprueba, rechaza o desactiva cuentas.
--   staff (trabajador): pedidos, reservas, eventos y promociones; en la carta solo puede
--                      marcar un plato como disponible o agotado. No cambia precios.
-- Toda cuenta nueva queda «pendiente» y no puede leer ni cambiar nada hasta que un gerente
-- la apruebe. El tipo que elige la persona al registrarse es solo una solicitud: el gerente
-- decide el tipo real al aprobarla.
-- Las cuentas creadas antes con app_metadata.role = 'admin' pasan a ser gerentes aprobados.

-- 1. Tabla del equipo ----------------------------------------------------------------

create table if not exists public.staff_members (
  user_id uuid primary key,
  email text not null default '' check (length(email) <= 320),
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  phone text not null default '' check (length(phone) <= 40),
  requested_role text not null default 'staff' check (requested_role in ('manager', 'staff')),
  role text check (role in ('manager', 'staff')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'disabled')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  check (status <> 'approved' or role is not null)
);

create index if not exists staff_members_status_idx on public.staff_members(status, created_at);

-- Con Supabase real, la fila desaparece si se borra el usuario en Authentication.
do $$
begin
  if to_regclass('auth.users') is not null and not exists (
    select 1 from pg_constraint where conname = 'staff_members_user_id_fkey'
  ) then
    alter table public.staff_members
      add constraint staff_members_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
end;
$$;

-- 2. Rol de quien llama ----------------------------------------------------------------

-- security definer: lee staff_members sin pasar por su RLS (evita la recursión en las
-- políticas). Devuelve 'manager', 'staff' o null (sin acceso).
-- Una cuenta con fila en staff_members solo tiene acceso si está aprobada. Una cuenta sin
-- fila conserva el acceso de gerente si tiene app_metadata.role = 'admin' (asignado solo por
-- Supabase o por un proceso de confianza, nunca desde la web).
create or replace function public.current_staff_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when s.user_id is not null then case when s.status = 'approved' then s.role end
    when (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' then 'manager'
  end
  from (select 1) as caller
  left join public.staff_members s on s.user_id::text = auth.jwt() ->> 'sub';
$$;

-- Cualquier miembro aprobado del equipo (gerente o trabajador). Las políticas existentes de
-- pedidos, reservas, eventos, promociones y sus imágenes usan esta función.
create or replace function public.is_restaurant_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select public.current_staff_role() is not null;
$$;

create or replace function public.is_restaurant_manager()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(public.current_staff_role() = 'manager', false);
$$;

revoke all on function public.current_staff_role() from public;
grant execute on function public.current_staff_role() to anon, authenticated;
grant execute on function public.is_restaurant_manager() to anon, authenticated;

-- 3. Carta: solo el gerente edita; el equipo la lee completa y marca disponibilidad ------

drop policy if exists "Admins manage categories" on public.menu_categories;
drop policy if exists "Managers manage categories" on public.menu_categories;
create policy "Managers manage categories" on public.menu_categories for all to authenticated
  using ((select public.is_restaurant_manager())) with check ((select public.is_restaurant_manager()));
drop policy if exists "Staff read categories" on public.menu_categories;
create policy "Staff read categories" on public.menu_categories for select to authenticated
  using ((select public.is_restaurant_admin()));

drop policy if exists "Admins manage dishes" on public.dishes;
drop policy if exists "Managers manage dishes" on public.dishes;
create policy "Managers manage dishes" on public.dishes for all to authenticated
  using ((select public.is_restaurant_manager())) with check ((select public.is_restaurant_manager()));
drop policy if exists "Staff read dishes" on public.dishes;
create policy "Staff read dishes" on public.dishes for select to authenticated
  using ((select public.is_restaurant_admin()));
drop policy if exists "Staff update dish availability" on public.dishes;
create policy "Staff update dish availability" on public.dishes for update to authenticated
  using ((select public.is_restaurant_admin())) with check ((select public.is_restaurant_admin()));

drop policy if exists "Admins manage menu links" on public.dish_category_links;
drop policy if exists "Managers manage menu links" on public.dish_category_links;
create policy "Managers manage menu links" on public.dish_category_links for all to authenticated
  using ((select public.is_restaurant_manager())) with check ((select public.is_restaurant_manager()));
drop policy if exists "Staff read menu links" on public.dish_category_links;
create policy "Staff read menu links" on public.dish_category_links for select to authenticated
  using ((select public.is_restaurant_admin()));

drop policy if exists "Admins manage presentations" on public.dish_presentations;
drop policy if exists "Managers manage presentations" on public.dish_presentations;
create policy "Managers manage presentations" on public.dish_presentations for all to authenticated
  using ((select public.is_restaurant_manager())) with check ((select public.is_restaurant_manager()));
drop policy if exists "Staff read presentations" on public.dish_presentations;
create policy "Staff read presentations" on public.dish_presentations for select to authenticated
  using ((select public.is_restaurant_admin()));

drop policy if exists "Admins manage locations" on public.restaurant_locations;
drop policy if exists "Managers manage locations" on public.restaurant_locations;
create policy "Managers manage locations" on public.restaurant_locations for all to authenticated
  using ((select public.is_restaurant_manager())) with check ((select public.is_restaurant_manager()));

drop policy if exists "Admins update reservation policy" on public.reservation_policy;
drop policy if exists "Managers update reservation policy" on public.reservation_policy;
create policy "Managers update reservation policy" on public.reservation_policy for update to authenticated
  using ((select public.is_restaurant_manager())) with check ((select public.is_restaurant_manager()));

-- Un trabajador puede actualizar `dishes` (política anterior), pero solo la disponibilidad.
create or replace function public.enforce_staff_dish_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_restaurant_manager() and (
    new.code is distinct from old.code or new.name is distinct from old.name
    or new.description is distinct from old.description or new.sort_order is distinct from old.sort_order
  ) then
    raise exception 'manager_only' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists dishes_staff_update on public.dishes;
create trigger dishes_staff_update before update on public.dishes
  for each row execute function public.enforce_staff_dish_update();

-- Guardar un plato (nombre, categoría, precio) es solo del gerente. Mismo cuerpo que en
-- 202611300001_connected_operations.sql salvo la comprobación inicial.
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
  if not public.is_restaurant_manager() then
    raise exception 'manager_only' using errcode = '42501';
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
    select id into v_presentation_id from public.dish_presentations
    where dish_id = v_dish_id order by sort_order, code limit 1;
    update public.dish_presentations set price_cents = p_price_cents where id = v_presentation_id;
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

-- 4. RLS del equipo -------------------------------------------------------------------------

alter table public.staff_members enable row level security;
revoke all on public.staff_members from anon, authenticated;
grant select on public.staff_members to authenticated;

-- Cada persona ve su propia solicitud; el gerente ve todas. Nadie escribe directamente:
-- las altas llegan por el disparador de Authentication y los cambios, por set_staff_access.
drop policy if exists "Members read own staff row" on public.staff_members;
create policy "Members read own staff row" on public.staff_members for select to authenticated
  using (user_id::text = auth.jwt() ->> 'sub');
drop policy if exists "Managers read staff" on public.staff_members;
create policy "Managers read staff" on public.staff_members for select to authenticated
  using ((select public.is_restaurant_manager()));

-- 5. Alta automática al crear la cuenta -----------------------------------------------------

-- user_metadata lo escribe la propia persona: solo se usa para el nombre, el teléfono y el
-- tipo de cuenta que solicita, nunca para dar acceso.
create or replace function public.handle_new_staff_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text := left(btrim(coalesce(v_meta ->> 'full_name', '')), 120);
begin
  if v_name = '' then
    v_name := left(split_part(coalesce(new.email, 'Sin nombre'), '@', 1), 120);
  end if;
  insert into public.staff_members (user_id, email, full_name, phone, requested_role)
  values (
    new.id,
    left(coalesce(new.email, ''), 320),
    v_name,
    left(btrim(coalesce(v_meta ->> 'phone', '')), 40),
    case when v_meta ->> 'requested_role' = 'manager' then 'manager' else 'staff' end
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_staff_signup() from public, anon, authenticated;

do $$
begin
  if to_regclass('auth.users') is not null then
    execute 'drop trigger if exists on_auth_user_created_staff on auth.users';
    execute 'create trigger on_auth_user_created_staff after insert on auth.users
      for each row execute function public.handle_new_staff_signup()';

    -- Cuentas existentes: las de rol admin pasan a gerente aprobado; las demás, pendientes.
    execute $backfill$
      insert into public.staff_members (user_id, email, full_name, requested_role, role, status, reviewed_at)
      select u.id, left(coalesce(u.email, ''), 320),
        left(coalesce(nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(u.email, 'Gerente'), '@', 1)), 120),
        case when u.raw_app_meta_data ->> 'role' = 'admin' then 'manager' else 'staff' end,
        case when u.raw_app_meta_data ->> 'role' = 'admin' then 'manager' end,
        case when u.raw_app_meta_data ->> 'role' = 'admin' then 'approved' else 'pending' end,
        case when u.raw_app_meta_data ->> 'role' = 'admin' then now() end
      from auth.users u
      on conflict (user_id) do nothing
    $backfill$;
  end if;
end;
$$;

-- 6. Funciones para el panel ----------------------------------------------------------------

-- Estado de la cuenta de quien llama, para decidir qué muestra el panel tras iniciar sesión.
create or replace function public.current_staff_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when s.user_id is not null then jsonb_build_object(
      'status', s.status, 'role', case when s.status = 'approved' then s.role end,
      'full_name', s.full_name, 'requested_role', s.requested_role)
    when (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' then jsonb_build_object(
      'status', 'approved', 'role', 'manager', 'full_name', coalesce(auth.jwt() ->> 'email', ''), 'requested_role', 'manager')
    else jsonb_build_object('status', 'none', 'role', null, 'full_name', '', 'requested_role', null)
  end
  from (select 1) as caller
  left join public.staff_members s on s.user_id::text = auth.jwt() ->> 'sub';
$$;

revoke all on function public.current_staff_access() from public, anon;
grant execute on function public.current_staff_access() to authenticated;

-- Aprobar (con el tipo de cuenta), rechazar o desactivar. Solo el gerente, y nunca sobre su
-- propia cuenta: así siempre queda al menos un gerente con acceso.
create or replace function public.set_staff_access(p_user_id uuid, p_status text, p_role text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_row public.staff_members;
begin
  if not public.is_restaurant_manager() then
    raise exception 'manager_only' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id::text = auth.jwt() ->> 'sub' then
    raise exception 'cannot_change_own_access' using errcode = 'P0001';
  end if;
  if p_status not in ('approved', 'rejected', 'disabled') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;
  if p_status = 'approved' and (p_role is null or p_role not in ('manager', 'staff')) then
    raise exception 'invalid_role' using errcode = 'P0001';
  end if;

  update public.staff_members
  set status = p_status,
      role = case when p_status = 'approved' then p_role else role end,
      reviewed_at = now(),
      reviewed_by = nullif(auth.jwt() ->> 'sub', '')::uuid
  where user_id = p_user_id
  returning * into v_row;
  if v_row.user_id is null then
    raise exception 'staff_not_found' using errcode = 'P0001';
  end if;

  return jsonb_build_object('user_id', v_row.user_id, 'status', v_row.status, 'role', v_row.role);
end;
$$;

revoke all on function public.set_staff_access(uuid, text, text) from public, anon;
grant execute on function public.set_staff_access(uuid, text, text) to authenticated;
