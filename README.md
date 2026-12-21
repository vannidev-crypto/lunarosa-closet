# LunaRosa Closet

Catálogo web de ropa de segunda mano (Zitácuaro, Mich.) con panel de administración para publicar prendas desde el celular.

- **Sitio público:** HTML + CSS + JS sin framework.
- **Panel `/admin/`:** tomar foto, girarla, poner precio y publicar en segundos.
- **Datos y fotos:** [Supabase](https://supabase.com) (Postgres + Storage + Realtime + Auth).
- **Hosting:** [Vercel](https://vercel.com), desplegado desde GitHub.

## Estructura

```
index.html · styles.css · theme.css   Sitio y diseño
app.js · fx.js · cloud.js             Catálogo, animaciones/corazones, sincronización
admin/                                Panel de administración
data/products.js                      Catálogo de respaldo (se usa si Supabase no responde)
vendor/supabase.js                    Librería de Supabase incluida (no depende de CDN)
assets/                               Logo y fotos (originales, thumbs/ y mid/ en WebP)
supabase/setup.sql                    Tablas, permisos y bucket de fotos
scripts/                              build-config.js (arma dist/) y backup-productos.js
config.example.js                     Plantilla de configuración (config.js real NO se sube)
vercel.json · package.json            Despliegue y versión
```

## Requisitos
Node.js 18+ (solo para `npm run dev`, `build` y `backup`) y Git.

## 1. Configurar Supabase (una vez)
1. Crea un proyecto en supabase.com.
2. **SQL Editor** → pega `supabase/setup.sql` → Run.
3. **Authentication → Users → Add user** con tu correo y contraseña (Auto confirm). Después, en **Sign In / Providers**, desactiva *Allow new users to sign up*.
4. **Project Settings → API**: copia *Project URL* y la clave *anon / publishable*.
   > Nunca uses la `service_role`/`secret`: el build la rechaza, pero no la pegues en ningún lado.

## 2. Probar en local
```bash
cp config.example.js config.js     # y pon tu URL y anon key (config.js está en .gitignore)
npm run dev                        # http://localhost:3000  ·  panel en /admin/
```

## 3. Subir a GitHub (primera vez)
Crea en GitHub un repositorio **vacío** (recomendado privado), por ejemplo `vannidev-crypto/lunarosa-closet`, y luego:

```bash
git init -b main
git add .
git status                         # comprueba que NO aparezcan config.js ni .env
git commit -m "feat: catálogo y panel de LunaRosa Closet v1.0.0"
git tag -a v1.0.0 -m "Primera versión"
git remote add origin https://github.com/vannidev-crypto/lunarosa-closet.git
git push -u origin main --follow-tags
```

## 4. Desplegar en Vercel
1. Vercel → **Add New → Project** → importa el repositorio. El preset es *Other*; `vercel.json` ya trae el build (`node scripts/build-config.js`) y la salida (`dist`).
2. En **Settings → Environment Variables** agrega, para *Production* y *Preview*:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
3. **Deploy**. Cada `git push` a `main` publica solo; cada rama o PR genera una URL de prueba.
4. Entra a `tu-dominio/admin/`, inicia sesión, abre la pestaña **Catálogo** y pulsa **Importar mi catálogo actual** (solo la primera vez).
   *Alternativa sin el botón:* pega `supabase/import-catalogo.sql` en el SQL Editor de Supabase y ejecútalo (es seguro repetirlo). Si cambias `data/products.js`, regenéralo con `node scripts/generar-import-sql.js`.

Después actualiza tu WhatsApp, Facebook e Instagram con la dirección oficial.

## Uso diario (celular)
`/admin/` → **Tomar foto** → toca tipo, talla y precio → **Guardar y siguiente**.
Si una foto sale de lado, usa ↺ ↻. Guarda `/admin/` en la pantalla de inicio como acceso directo.

## Versiones y cambios
Rama `main` = lo que está en producción. Para cambios grandes usa una rama:

```bash
git switch -c feat/nueva-seccion
# ...editas...
git add -A && git commit -m "feat: nueva sección"
git push -u origin feat/nueva-seccion     # Vercel te da una URL de prueba
```
Cuando se vea bien, fusiónala a `main` (Pull Request en GitHub o `git switch main && git merge feat/nueva-seccion`).

Para sacar una versión:
```bash
# anota el cambio en CHANGELOG.md y luego:
npm version patch        # 1.0.1 (correcciones) · minor 1.1.0 (novedades) · major 2.0.0
git push --follow-tags
```
Prefijos de commit sugeridos: `feat:` novedad · `fix:` corrección · `style:` diseño · `docs:` documentación.

## Volver a una versión anterior
| Necesidad | Cómo |
|---|---|
| **Urgente, sitio roto** | Vercel → *Deployments* → elige un despliegue bueno → **Instant Rollback / Promote to Production**. Tarda segundos y no toca Git. |
| Deshacer un cambio concreto (queda en el historial) | `git log --oneline` → `git revert <hash>` → `git push` |
| Ver cómo estaba una versión | `git checkout v1.0.0` (para volver: `git switch main`) |
| Recuperar un solo archivo | `git restore --source=v1.0.0 app.js` |
| Listar versiones | `git tag` · `git log --oneline --decorate` |

> Git guarda el **código**. Las prendas y fotos viven en Supabase y no vuelven atrás con un rollback. Haz una copia del catálogo cuando quieras con `npm run backup` (crea `backups/productos-AAAA-MM-DD.json`) y súbela con un commit.

## Seguridad
- **Recomendado:** ejecuta `supabase/endurecer.sql` (cambiando antes el correo) para que solo tu usuario pueda escribir en el catálogo y las fotos.
- `config.js`, `.env`, llaves y `dist/` están en `.gitignore`. En producción la configuración se genera en el build desde variables de entorno.
- La **anon key** es pública por diseño (va en el navegador); lo que protege los datos son las políticas RLS de `supabase/setup.sql`: cualquiera puede **leer** el catálogo y solo un usuario autenticado puede escribir.
- Desactiva el registro de usuarios en Supabase (paso 1.3). Usa una contraseña larga y única para el panel.
- Si alguna vez se sube una clave por error: rótala en Supabase (*Settings → API*) y actualiza la variable en Vercel; borrar el archivo no basta, queda en el historial.

## Problemas comunes
- **El sitio muestra solo el catálogo viejo:** faltan las variables en Vercel o la tabla está vacía; revisa el paso 4.2 y el 4.4.
- **El panel muestra un aviso amarillo de "Modo demostración":** todavía no está conectado a Supabase. Puedes probar el formulario y girar fotos, pero nada se guarda. En local copia `config.example.js` a `config.js`; en Vercel agrega las variables `SUPABASE_URL` y `SUPABASE_ANON_KEY` y haz *Redeploy*.
- **No puedo girar fotos en local:** abre el sitio con `npm run dev`, no con doble clic al archivo.
