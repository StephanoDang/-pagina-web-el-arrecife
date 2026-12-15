-- Eventos con afiche (14/12/2026).
--
-- Al abrir la portada, la web muestra el afiche del evento vigente en una ventana
-- emergente. El restaurante crea los eventos desde el panel: sube el afiche, elige
-- las fechas (hora de Perú, ambos días incluidos) y puede ocultarlo cuando quiera.
-- El público solo lee eventos activos dentro de sus fechas; si hay varios, la web
-- muestra el que empezó más recientemente.
--
-- Los afiches se guardan en el bucket público `event-images` de Supabase Storage.
-- Solo el administrador sube o borra archivos; cualquiera puede verlos (son públicos).

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 300),
  image_path text not null check (image_path ~ '^[a-z0-9-]+/[a-z0-9-]+\.(jpg|png|webp)$'),
  link_path text check (link_path in ('/reservas', '/carta', '/pedidos')),
  starts_on date not null,
  ends_on date not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  check (ends_on <= starts_on + 366)
);

create index if not exists events_visible_idx on public.events(starts_on desc, ends_on) where active;

create or replace function public.touch_event_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists events_touch_updated_at on public.events;
create trigger events_touch_updated_at before update on public.events
  for each row execute function public.touch_event_updated_at();

alter table public.events enable row level security;

drop policy if exists "Public reads current events" on public.events;
create policy "Public reads current events" on public.events for select to anon, authenticated
  using (active and (now() at time zone 'America/Lima')::date between starts_on and ends_on);
drop policy if exists "Admins manage events" on public.events;
create policy "Admins manage events" on public.events for all to authenticated
  using (public.is_restaurant_admin()) with check (public.is_restaurant_admin());

grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;

-- Supabase Storage. Las pruebas locales (PGlite) no tienen el esquema `storage`:
-- allí este bloque no hace nada.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    execute $sql$
      insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('event-images', 'event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
      on conflict (id) do update set public = excluded.public,
        file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types
    $sql$;
    execute 'drop policy if exists "Admins upload event images" on storage.objects';
    execute $sql$
      create policy "Admins upload event images" on storage.objects for insert to authenticated
        with check (bucket_id = 'event-images' and public.is_restaurant_admin())
    $sql$;
    -- Borrar un archivo desde la API exige poder leerlo y borrarlo.
    execute 'drop policy if exists "Admins read event images" on storage.objects';
    execute $sql$
      create policy "Admins read event images" on storage.objects for select to authenticated
        using (bucket_id = 'event-images' and public.is_restaurant_admin())
    $sql$;
    execute 'drop policy if exists "Admins delete event images" on storage.objects';
    execute $sql$
      create policy "Admins delete event images" on storage.objects for delete to authenticated
        using (bucket_id = 'event-images' and public.is_restaurant_admin())
    $sql$;
  end if;
end;
$$;
