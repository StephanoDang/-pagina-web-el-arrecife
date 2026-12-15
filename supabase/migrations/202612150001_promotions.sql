-- Promociones con imagen (15/12/2026).
--
-- El restaurante crea las promociones desde el panel: sube la imagen, escribe el título,
-- un texto corto y, si quiere, el precio de promoción; elige las fechas (hora de Perú,
-- ambos días incluidos) y puede ocultarla cuando quiera. La web las muestra en
-- /promociones y en una franja de la portada. Funciona igual que los eventos
-- (202612140001_events.sql).
--
-- Las imágenes se guardan en el bucket público `promotion-images` de Supabase Storage.
-- Solo el administrador sube o borra archivos; cualquiera puede verlos (son públicos).

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 300),
  price numeric(8, 2) check (price is null or (price > 0 and price < 10000)),
  image_path text not null check (image_path ~ '^[a-z0-9-]+/[a-z0-9-]+\.(jpg|png|webp)$'),
  starts_on date not null,
  ends_on date not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  check (ends_on <= starts_on + 366)
);

create index if not exists promotions_visible_idx on public.promotions(starts_on desc, ends_on) where active;

-- La función de eventos solo actualiza `updated_at`: sirve igual para esta tabla.
drop trigger if exists promotions_touch_updated_at on public.promotions;
create trigger promotions_touch_updated_at before update on public.promotions
  for each row execute function public.touch_event_updated_at();

alter table public.promotions enable row level security;

drop policy if exists "Public reads current promotions" on public.promotions;
create policy "Public reads current promotions" on public.promotions for select to anon, authenticated
  using (active and (now() at time zone 'America/Lima')::date between starts_on and ends_on);
drop policy if exists "Admins manage promotions" on public.promotions;
create policy "Admins manage promotions" on public.promotions for all to authenticated
  using (public.is_restaurant_admin()) with check (public.is_restaurant_admin());

grant select on public.promotions to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;

-- Supabase Storage. Las pruebas locales (PGlite) no tienen el esquema `storage`:
-- allí este bloque no hace nada.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    execute $sql$
      insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('promotion-images', 'promotion-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
      on conflict (id) do update set public = excluded.public,
        file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types
    $sql$;
    execute 'drop policy if exists "Admins upload promotion images" on storage.objects';
    execute $sql$
      create policy "Admins upload promotion images" on storage.objects for insert to authenticated
        with check (bucket_id = 'promotion-images' and public.is_restaurant_admin())
    $sql$;
    -- Borrar un archivo desde la API exige poder leerlo y borrarlo.
    execute 'drop policy if exists "Admins read promotion images" on storage.objects';
    execute $sql$
      create policy "Admins read promotion images" on storage.objects for select to authenticated
        using (bucket_id = 'promotion-images' and public.is_restaurant_admin())
    $sql$;
    execute 'drop policy if exists "Admins delete promotion images" on storage.objects';
    execute $sql$
      create policy "Admins delete promotion images" on storage.objects for delete to authenticated
        using (bucket_id = 'promotion-images' and public.is_restaurant_admin())
    $sql$;
  end if;
end;
$$;
