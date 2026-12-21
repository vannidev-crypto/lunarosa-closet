-- OPCIONAL pero recomendado: solo TU correo puede modificar el catálogo y las fotos.
-- Así, aunque alguien lograra crear otra cuenta, no podría escribir nada.
-- 1) Cambia el correo de abajo por el de tu usuario del panel (una sola vez).
-- 2) Pégalo completo en Supabase → SQL Editor → Run.

create or replace function public.es_admin()
returns boolean language sql stable as $$
  select (auth.jwt() ->> 'email') = 'TU-CORREO@ejemplo.com'
$$;

drop policy if exists "admin inserta" on public.productos;
drop policy if exists "admin edita" on public.productos;
drop policy if exists "admin borra" on public.productos;
create policy "admin inserta" on public.productos for insert to authenticated with check (public.es_admin());
create policy "admin edita" on public.productos for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin borra" on public.productos for delete to authenticated using (public.es_admin());

drop policy if exists "fotos subir" on storage.objects;
drop policy if exists "fotos cambiar" on storage.objects;
drop policy if exists "fotos borrar" on storage.objects;
create policy "fotos subir" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and public.es_admin());
create policy "fotos cambiar" on storage.objects for update to authenticated using (bucket_id = 'fotos' and public.es_admin());
create policy "fotos borrar" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and public.es_admin());
