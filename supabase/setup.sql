-- Pega esto completo en Supabase → SQL Editor → Run.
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
alter table public.productos enable row level security;
create policy "ver catalogo" on public.productos for select using (true);
create policy "admin inserta" on public.productos for insert to authenticated with check (true);
create policy "admin edita" on public.productos for update to authenticated using (true) with check (true);
create policy "admin borra" on public.productos for delete to authenticated using (true);
alter publication supabase_realtime add table public.productos;

insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict (id) do nothing;
create policy "fotos lectura" on storage.objects for select using (bucket_id = 'fotos');
create policy "fotos subir" on storage.objects for insert to authenticated with check (bucket_id = 'fotos');
create policy "fotos cambiar" on storage.objects for update to authenticated using (bucket_id = 'fotos');
create policy "fotos borrar" on storage.objects for delete to authenticated using (bucket_id = 'fotos');
