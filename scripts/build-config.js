// Arma dist/ con el sitio y genera config.js desde variables de entorno.
// Así las claves nunca viven en el repositorio.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const out = path.join(root, "dist");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const f of ["index.html", "robots.txt", "styles.css", "theme.css", "app.js", "fx.js", "cloud.js", "data", "assets", "admin", "vendor"]) {
  fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true });
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY;
const local = path.join(root, "config.js");

function isSecret(k) {
  if (/^sb_secret_/.test(k)) return true;
  try {
    return JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString()).role === "service_role";
  } catch { return false; }
}

if (url && key) {
  if (isSecret(key)) {
    console.error("✖ SUPABASE_ANON_KEY parece una clave SECRETA (service_role). Usa la anon/publishable key. Build cancelado.");
    process.exit(1);
  }
  const cfg = `window.LR_CONFIG = ${JSON.stringify({ url, anonKey: key }, null, 2)};\n`;
  fs.writeFileSync(path.join(out, "config.js"), cfg);
  console.log("✔ config.js generado desde variables de entorno.");
} else if (fs.existsSync(local)) {
  fs.copyFileSync(local, path.join(out, "config.js"));
  console.log("✔ config.js local copiado a dist/.");
} else {
  fs.copyFileSync(path.join(root, "config.example.js"), path.join(out, "config.js"));
  console.warn("⚠ Sin SUPABASE_URL/SUPABASE_ANON_KEY: el sitio usará data/products.js y el panel no funcionará.");
}
console.log("✔ dist/ listo.");
