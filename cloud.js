// Sincroniza el catálogo con Supabase. Si no hay config o la base está vacía,
// el sitio sigue usando data/products.js como respaldo.
(() => {
  const C = window.LR_CONFIG;
  if (!C || !C.url || C.url.includes("TU-PROYECTO") || !window.supabase) return;
  const sb = window.supabase.createClient(C.url, C.anonKey);
  const map = (r) => ({
    id: r.id,
    imagen: r.imagen,
    tipo: r.tipo,
    talla: r.talla,
    precio: r.precio == null ? null : Number(r.precio),
    precioModo: r.precio_modo,
    piezas: r.piezas,
    disponibilidad: r.disponibilidad,
    condicion: r.condicion,
    descripcion: r.descripcion || r.tipo,
    fecha: r.fecha,
  });
  let timer;
  async function load() {
    const { data, error } = await sb.from("productos").select("*").order("fecha", { ascending: false });
    if (error || !data || !data.length) return;
    window.PRODUCTS = data.map(map);
    window.LR.refresh();
  }
  load();
  sb.channel("catalogo")
    .on("postgres_changes", { event: "*", schema: "public", table: "productos" }, () => {
      clearTimeout(timer);
      timer = setTimeout(load, 300);
    })
    .subscribe();
})();
