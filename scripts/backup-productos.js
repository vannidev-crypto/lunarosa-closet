// Copia el catálogo de Supabase a backups/productos-AAAA-MM-DD.json (lectura pública).
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");

function creds() {
  let url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  const env = path.join(root, ".env");
  if ((!url || !key) && fs.existsSync(env)) {
    for (const l of fs.readFileSync(env, "utf8").split(/\r?\n/)) {
      const m = /^(SUPABASE_URL|SUPABASE_ANON_KEY)=(.*)$/.exec(l.trim());
      if (m) (m[1] === "SUPABASE_URL" ? (url = url || m[2]) : (key = key || m[2]));
    }
  }
  const cfg = path.join(root, "config.js");
  if ((!url || !key) && fs.existsSync(cfg)) {
    const t = fs.readFileSync(cfg, "utf8");
    url = url || (/url:\s*"([^"]+)"/.exec(t) || [])[1];
    key = key || (/anonKey:\s*"([^"]+)"/.exec(t) || [])[1];
  }
  return { url, key };
}

(async () => {
  const { url, key } = creds();
  if (!url || !key || url.includes("TU-PROYECTO")) {
    console.error("Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY (.env o config.js).");
    process.exit(1);
  }
  const res = await fetch(`${url}/rest/v1/productos?select=*&order=fecha.desc`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) { console.error("Error", res.status, await res.text()); process.exit(1); }
  const data = await res.json();
  const dir = path.join(root, "backups");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `productos-${new Date().toISOString().slice(0, 10)}.json`);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  console.log(`✔ ${data.length} piezas guardadas en ${path.relative(root, file)}`);
})();
