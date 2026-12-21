(() => {
  "use strict";
  const C = window.LR_CONFIG;
  const $ = (s) => document.querySelector(s);
  const configured = C && C.url && !C.url.includes("TU-PROYECTO") && C.anonKey && !C.anonKey.includes("TU-ANON");
  const demo = !configured || !window.supabase;
  const sb = demo ? null : window.supabase.createClient(C.url, C.anonKey);

  const TIPOS = ["Blusa", "Falda", "Top", "Vestido", "Pantalón", "Conjunto", "Sudadera", "Suéter", "Body", "Short", "Leggins", "Chamarra"];
  const TALLAS = ["XS", "S", "M", "L", "XL", "Única"];
  const PRECIOS = [30, 40, 50, 60, 70, 80, 100, 120, 150];
  const mem = JSON.parse(localStorage.getItem("lr_last") || "{}");
  let items = [], queue = [], total = 0, cur = null, editing = null;

  /* ---------- Íconos (SVG incluido, sin librerías externas) ---------- */
  const ICONS = {
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    images: '<path d="M18 22H4a2 2 0 0 1-2-2V6"/><path d="m22 13-1.3-1.3a2.4 2.4 0 0 0-3.4 0L11 18"/><circle cx="12" cy="8" r="2"/><rect width="16" height="16" x="6" y="2" rx="2"/>',
    "rotate-cw": '<path d="M21 12a9 9 0 1 1-9-9c2.5 0 4.9 1 6.7 2.7L21 8"/><path d="M21 3v5h-5"/>',
    "rotate-ccw": '<path d="M3 12a9 9 0 1 0 9-9 9.8 9.8 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    pencil: '<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    "share-2": '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    "trash-2": '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    tag: '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1" fill="currentColor"/>',
    "undo-2": '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    "plus-circle": '<circle cx="12" cy="12" r="10"/><path d="M8 12h8M12 8v8"/>',
    "layout-grid": '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    "external-link": '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    "eye-off": '<path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-3 4M6.6 6.6A17 17 0 0 0 2 12s3.5 8 10 8a10 10 0 0 0 5.4-1.6"/><path d="m2 2 20 20"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  };
  const ic = (n) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ""}</svg>`;
  const paintIcons = () => document.querySelectorAll("[data-i]").forEach((e) => (e.innerHTML = ic(e.dataset.i)));

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
  const src = (p) => (/^(https?:|blob:)/.test(p) ? p : "../" + p);
  const listSrc = (p) => { const m = /^assets\/products\/([^/]+)\.[a-z0-9]+$/i.exec(p || ""); return m ? `../assets/products/thumbs/${m[1]}.webp` : src(p); };
  function toast(m) {
    const t = $("#toast");
    t.textContent = m;
    t.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove("show"), 2800);
  }
  const noSave = () => {
    if (!demo) return false;
    toast("Modo demostración: conecta Supabase para guardar");
    return true;
  };

  /* ---------- Sesión ---------- */
  paintIcons();
  function show(ok) {
    $("#login").hidden = ok;
    $("#app").hidden = !ok;
    if (ok) loadItems();
  }
  /* ---------- Imagen: orientación EXIF, giro y compresión ---------- */
  async function render(blob, rot = 0, max = 1200) {
    const bm = await createImageBitmap(blob, { imageOrientation: "from-image" });
    const swap = rot % 180 !== 0;
    const w = swap ? bm.height : bm.width, h = swap ? bm.width : bm.height;
    const k = Math.min(1, max / Math.max(w, h));
    const cv = document.createElement("canvas");
    cv.width = Math.round(w * k);
    cv.height = Math.round(h * k);
    const g = cv.getContext("2d");
    g.translate(cv.width / 2, cv.height / 2);
    g.rotate((rot * Math.PI) / 180);
    g.scale(k, k);
    g.drawImage(bm, -bm.width / 2, -bm.height / 2);
    let out = await new Promise((r) => cv.toBlob(r, "image/webp", 0.82));
    if (!out || out.type !== "image/webp") out = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.85));
    return out;
  }
  async function upload(blob, name) {
    const path = `${name}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
    const { error } = await sb.storage.from("fotos").upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: true });
    if (error) throw error;
    return sb.storage.from("fotos").getPublicUrl(path).data.publicUrl;
  }
  const stamp = () => Date.now().toString(36);

  async function rotateStored(p, deg) {
    if (noSave()) return;
    toast("Girando…");
    try {
      const blob = await (await fetch(src(p.imagen))).blob();
      const url = await upload(await render(blob, deg), `${p.id}-${stamp()}`);
      const { error } = await sb.from("productos").update({ imagen: url }).eq("id", p.id);
      if (error) throw error;
      toast("Foto girada");
      if (editing && editing.id === p.id) $("#preview").src = url;
    } catch (e) { console.error(e); toast("No se pudo girar la foto"); }
    loadItems();
  }
  async function rotate(deg) {
    if (cur) {
      cur.blob = await render(cur.blob, deg, 1600);
      URL.revokeObjectURL(cur.url);
      cur.url = URL.createObjectURL(cur.blob);
      $("#preview").src = cur.url;
    } else if (editing) rotateStored(editing, deg);
    else toast("Primero toma o elige una foto");
  }
  $("#rotL").onclick = () => rotate(270);
  $("#rotR").onclick = () => rotate(90);

  /* ---------- Formulario ---------- */
  function chipGroup(el, opts, input) {
    el.innerHTML = opts.map((o) => `<button type="button" data-v="${esc(o)}">${esc(o)}</button>`).join("");
    el.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      input.value = b.dataset.v;
      sync(el, input);
    };
    input.oninput = () => sync(el, input);
  }
  const sync = (el, input) => el.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === String(input.value)));
  chipGroup($("#cTipo"), TIPOS, $("#tipo"));
  chipGroup($("#cTalla"), TALLAS, $("#talla"));
  chipGroup($("#cPrecio"), PRECIOS, $("#precio"));

  function fill(v) {
    $("#tipo").value = v.tipo || "";
    $("#talla").value = v.talla || "";
    $("#precio").value = v.precio ?? "";
    $("#modo").value = v.modo || "prenda";
    $("#piezas").value = v.piezas || 1;
    $("#condicion").value = v.condicion || "Usado · buen estado";
    $("#desc").value = v.desc || "";
    sync($("#cTipo"), $("#tipo")); sync($("#cTalla"), $("#talla")); sync($("#cPrecio"), $("#precio"));
  }
  function setPhoto(url) {
    const img = $("#preview");
    img.hidden = !url;
    $("#empty").hidden = !!url;
    if (url) img.src = url; else img.removeAttribute("src");
  }
  function reset() {
    cur = null; editing = null;
    setPhoto(null);
    $("#progress").textContent = "Nueva prenda";
    $("#saveTxt").textContent = "Guardar y siguiente";
    $("#fCam").value = ""; $("#fGal").value = "";
    fill(mem);
  }
  async function next() {
    if (!queue.length) return reset();
    const file = queue.shift();
    try {
      const blob = await render(file, 0, 1600);
      cur = { blob, url: URL.createObjectURL(blob) };
    } catch (e) { toast("No se pudo leer esa foto"); return next(); }
    editing = null;
    setPhoto(cur.url);
    $("#progress").textContent = total > 1 ? `Foto ${total - queue.length} de ${total}` : "Nueva prenda";
    $("#saveTxt").textContent = "Guardar y siguiente";
    fill(mem);
  }
  const pick = (e) => { queue = [...e.target.files]; total = queue.length; if (total) next(); };
  $("#fCam").onchange = pick;
  $("#fGal").onchange = pick;
  $("#cancel").onclick = () => { queue = []; reset(); };

  // Siguiente clave consecutiva, calculada con lo que hay en la base en este momento.
  async function nextId() {
    const { data, error } = await sb.from("productos").select("id");
    if (error) throw error;
    const n = data.reduce((m, p) => Math.max(m, parseInt(String(p.id).replace(/\D/g, ""), 10) || 0), 0);
    return "LR-" + String(n + 1).padStart(3, "0");
  }

  $("#save").onclick = async () => {
    const tipo = $("#tipo").value.trim(), talla = $("#talla").value.trim(), precio = Number($("#precio").value);
    if (!editing && !cur) return toast("Toma o elige una foto primero");
    if (!tipo || !precio) return toast("Falta el tipo y el precio");
    if (noSave()) return;
    const btn = $("#save");
    btn.disabled = true;
    try {
      const modo = $("#modo").value;
      const row = {
        tipo, talla: talla || "Única", precio, precio_modo: modo,
        piezas: Number($("#piezas").value) || 1,
        condicion: $("#condicion").value,
        descripcion: $("#desc").value.trim() || `${tipo} en buen estado${talla ? `, talla ${talla}` : ""}.`,
      };
      if (editing) {
        const { error } = await sb.from("productos").update(row).eq("id", editing.id);
        if (error) throw error;
        toast("Cambios guardados");
        reset(); tab("list");
      } else {
        row.id = await nextId();
        row.imagen = await upload(cur.blob, `${row.id}-${stamp()}`);
        const { error } = await sb.from("productos").insert(row);
        if (error) throw error;
        items.unshift({ ...row, disponibilidad: "disponible" });
        const last = { tipo, talla, precio, modo, piezas: row.piezas, condicion: row.condicion };
        localStorage.setItem("lr_last", JSON.stringify(last));
        Object.assign(mem, last);
        toast(`${row.id} publicada`);
        await next();
      }
    } catch (e) { console.error(e); toast("No se pudo guardar. Revisa tu conexión."); }
    btn.disabled = false;
  };

  /* ---------- Catálogo ---------- */
  const loadScript = (s) => new Promise((ok, no) => { const el = document.createElement("script"); el.src = s; el.onload = ok; el.onerror = no; document.head.append(el); });
  const fromLocal = () => {
    const base = Date.now() - 60 * 864e5;
    return window.PRODUCTS.map((p, i) => ({
      id: p.id, imagen: p.imagen, tipo: p.tipo, talla: p.talla, precio: p.precio,
      precio_modo: p.precioModo || "prenda", piezas: p.piezas || 1,
      disponibilidad: p.disponibilidad || "disponible", condicion: p.condicion,
      descripcion: p.descripcion, fecha: new Date(base + i * 36e5).toISOString(),
    }));
  };
  async function loadItems() {
    if (demo) {
      if (!window.PRODUCTS) { try { await loadScript("../data/products.js"); } catch (e) { return toast("No se encontró data/products.js"); } }
      items = fromLocal().reverse();
      return renderList();
    }
    const { data, error } = await sb.from("productos").select("*").order("fecha", { ascending: false });
    if (error) {
      console.error(error);
      $("#count").textContent = "";
      $("#import").hidden = true;
      $("#list").innerHTML = `<li class="card"><b>No se pudo leer el catálogo.</b><span>${esc(error.message)}</span><small>Si dice que la tabla "productos" no existe, pega <b>supabase/setup.sql</b> en el SQL Editor de Supabase, ejecútalo y recarga esta página.</small></li>`;
      return;
    }
    items = data;
    renderList();
  }
  function renderList() {
    const q = $("#q").value.toLowerCase();
    const v = items.filter((p) => `${p.id} ${p.tipo} ${p.talla}`.toLowerCase().includes(q));
    $("#import").hidden = !demo && items.length > 0;
    $("#count").textContent = `${items.length} piezas · ${items.filter((p) => p.disponibilidad !== "vendido").length} disponibles`;
    $("#list").innerHTML = (!v.length && !items.length ? `<li class="card"><b>El catálogo está vacío.</b><small>${demo ? "Conecta Supabase para poder importar." : "Pulsa el botón de arriba para importar tus prendas, o pega supabase/import-catalogo.sql en el SQL Editor."}</small></li>` : "") + v.map((p) => {
      const sold = p.disponibilidad === "vendido";
      return `<li class="row ${sold ? "sold" : ""}" data-id="${esc(p.id)}">
        <img src="${esc(listSrc(p.imagen))}" loading="lazy" alt="">
        <div class="info"><b>${esc(p.tipo)}</b><span>${esc(p.id)} · Talla ${esc(p.talla)}</span><strong>$${esc(p.precio)}</strong></div>
        <div class="acts">
          <button data-a="sold">${ic(sold ? "undo-2" : "tag")}${sold ? "Disponible" : "Vendida"}</button>
          <button data-a="l" aria-label="Girar izquierda">${ic("rotate-ccw")}</button>
          <button data-a="r" aria-label="Girar derecha">${ic("rotate-cw")}</button>
          <button data-a="view">${ic("eye")}Ver</button>
          <button data-a="edit">${ic("pencil")}Editar</button>
          <button data-a="share">${ic("share-2")}Compartir</button>
          <button data-a="del" aria-label="Borrar">${ic("trash-2")}</button>
        </div></li>`;
    }).join("");
  }
  $("#q").oninput = renderList;
  $("#list").onclick = async (e) => {
    const b = e.target.closest("button[data-a]");
    if (!b) return;
    const p = items.find((x) => x.id === b.closest("li").dataset.id);
    const a = b.dataset.a;
    if (a === "l") return rotateStored(p, 270);
    if (a === "r") return rotateStored(p, 90);
    if (a === "share") return share(p);
    if (a === "view") return window.open(`../#${encodeURIComponent(p.id)}`, "_blank");
    if (a === "edit") {
      editing = p; cur = null; queue = [];
      fill({ tipo: p.tipo, talla: p.talla, precio: p.precio, modo: p.precio_modo, piezas: p.piezas, condicion: p.condicion, desc: p.descripcion });
      setPhoto(src(p.imagen));
      $("#progress").textContent = `Editando ${p.id}`;
      $("#saveTxt").textContent = "Guardar cambios";
      return tab("new");
    }
    if (noSave()) return;
    if (a === "sold") {
      const { error } = await sb.from("productos").update({ disponibilidad: p.disponibilidad === "vendido" ? "disponible" : "vendido" }).eq("id", p.id);
      if (error) return toast("No se pudo actualizar");
      return loadItems();
    }
    if (a === "del") {
      if (!confirm(`¿Borrar ${p.id} (${p.tipo})? No se puede deshacer.`)) return;
      const { error } = await sb.from("productos").delete().eq("id", p.id);
      if (error) return toast("No se pudo borrar");
      return loadItems();
    }
  };

  async function share(p) {
    const link = `${location.origin}/#${p.id}`;
    const text = `${p.tipo} · talla ${p.talla} · $${p.precio}${p.precio_modo === "conjunto" ? " (todo el conjunto)" : ""}\nLunaRosa Closet · Zitácuaro\nPregunta por WhatsApp: 56 6796 7875\nVer la prenda: ${link}`;
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    try {
      const b = await (await fetch(src(p.imagen))).blob();
      const f = new File([b], `${p.id}.${b.type.includes("webp") ? "webp" : "jpg"}`, { type: b.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], text });
    } catch (e) { if (e.name === "AbortError") return; }
    toast(copied ? "Texto copiado. Pégalo en tu publicación" : "No se pudo copiar el texto");
  }

  $("#import").onclick = async () => {
    if (noSave()) return;
    toast("Importando…");
    try { if (!window.PRODUCTS) await loadScript("../data/products.js"); } catch { return toast("No se encontró data/products.js"); }
    const rows = fromLocal();
    for (let i = 0; i < rows.length; i += 50) {
      const { error } = await sb.from("productos").upsert(rows.slice(i, i + 50));
      if (error) { console.error(error); return toast("Falló la importación"); }
    }
    toast(`${rows.length} piezas importadas`);
    loadItems();
  };

  /* ---------- Pestañas ---------- */
  function tab(w) {
    $("#paneNew").hidden = w !== "new";
    $("#paneList").hidden = w !== "list";
    $("#tabNew").classList.toggle("on", w === "new");
    $("#tabList").classList.toggle("on", w === "list");
    if (w === "list") loadItems();
    scrollTo(0, 0);
  }
  $("#tabNew").onclick = () => { if (editing) reset(); tab("new"); };
  $("#tabList").onclick = () => tab("list");

  function boot() {
    if (demo) {
      const d = $("#demo");
      d.hidden = false;
      d.innerHTML = !configured
        ? "<b>Modo demostración.</b> Aún no está configurado Supabase, así que nada se guarda. Puedes probar el formulario y girar fotos. Para publicar de verdad, configura las variables <code>SUPABASE_URL</code> y <code>SUPABASE_ANON_KEY</code> (ver README) y vuelve a desplegar."
        : "<b>Modo demostración.</b> No cargó la librería de Supabase. Recarga la página.";
      $("#logout").hidden = true;
      show(true);
    } else {
      $("#loginForm").onsubmit = async (e) => {
        e.preventDefault();
        const btn = $("#loginBtn"), err = $("#loginErr");
        btn.disabled = true; btn.textContent = "Entrando…"; err.textContent = "";
        const { error } = await sb.auth.signInWithPassword({ email: $("#email").value.trim(), password: $("#pass").value });
        btn.disabled = false; btn.textContent = "Entrar";
        if (error) err.textContent = error.status === 429 ? "Demasiados intentos. Espera unos minutos." : "Correo o contraseña incorrectos.";
      };
      $("#togglePw").onclick = () => {
        const p = $("#pass"), show = p.type === "password";
        p.type = show ? "text" : "password";
        $("#togglePw").innerHTML = ic(show ? "eye-off" : "eye");
      };
      $("#logout").onclick = () => sb.auth.signOut();
      sb.auth.getSession().then(({ data }) => show(!!data.session));
      sb.auth.onAuthStateChange((_e, s) => show(!!s));
    }
  }
  reset();
  boot();
})();
