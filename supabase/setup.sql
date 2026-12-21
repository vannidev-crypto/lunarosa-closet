-- Pega esto completo en Supabase → SQL Editor → Run.
-- Se puede ejecutar varias veces sin problema.

create table if not exists public.productos (
  id text primary key,
  imagen text not null,
  tipo text not null,
  talla text default 'Única',
  precio numeric,
  precio_modo text default 'prenda',
  piezas int default 1,
  disponibilidad text default 'disponible',
  condicion text default 'Usado · buen estado',
  descripcion text,
  fecha timestamptz default now()
);

-- Permisos de acceso (sin esto sale "permission denied for table productos")
grant usage on schema public to anon, authenticated;
grant select on public.productos to anon, authenticated;
grant insert, update, delete on public.productos to authenticated;

-- Reglas de seguridad por fila: todos leen, solo tu usuario escribe
alter table public.productos enable row level security;
drop policy if exists "ver catalogo" on public.productos;
drop policy if exists "admin inserta" on public.productos;
drop policy if exists "admin edita" on public.productos;
drop policy if exists "admin borra" on public.productos;
create policy "ver catalogo" on public.productos for select using (true);
create policy "admin inserta" on public.productos for insert to authenticated with check (true);
create policy "admin edita" on public.productos for update to authenticated using (true) with check (true);
create policy "admin borra" on public.productos for delete to authenticated using (true);

-- Tiempo real
do $$ begin
  alter publication supabase_realtime add table public.productos;
exception when duplicate_object then null;
end $$;

-- Fotos
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict (id) do nothing;
drop policy if exists "fotos lectura" on storage.objects;
drop policy if exists "fotos subir" on storage.objects;
drop policy if exists "fotos cambiar" on storage.objects;
drop policy if exists "fotos borrar" on storage.objects;
create policy "fotos lectura" on storage.objects for select using (bucket_id = 'fotos');
create policy "fotos subir" on storage.objects for insert to authenticated with check (bucket_id = 'fotos');
create policy "fotos cambiar" on storage.objects for update to authenticated using (bucket_id = 'fotos');
create policy "fotos borrar" on storage.objects for delete to authenticated using (bucket_id = 'fotos');
