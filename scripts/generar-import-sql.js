// Genera supabase/import-catalogo.sql a partir de data/products.js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
global.window = {};
require(path.join(root, "data/products.js"));
const q = (v) => (v == null ? "null" : "'" + String(v).replace(/'/g, "''") + "'");
const base = Date.now() - 60 * 864e5;
const rows = window.PRODUCTS.map((p, i) =>
  `(${q(p.id)},${q(p.imagen)},${q(p.tipo)},${q(p.talla)},${p.precio == null ? "null" : Number(p.precio)},${q(p.precioModo || "prenda")},${p.piezas || 1},${q(p.disponibilidad || "disponible")},${q(p.condicion)},${q(p.descripcion)},${q(new Date(base + i * 36e5).toISOString())})`);
const sql = `-- Importa el catálogo actual. Pega en Supabase → SQL Editor → Run.
-- Es seguro repetirlo: no pisa prendas que ya existan.
insert into public.productos (id,imagen,tipo,talla,precio,precio_modo,piezas,disponibilidad,condicion,descripcion,fecha) values
${rows.join(",\n")}
on conflict (id) do nothing;
`;
fs.writeFileSync(path.join(root, "supabase/import-catalogo.sql"), sql);
console.log(`✔ ${rows.length} prendas en supabase/import-catalogo.sql`);
