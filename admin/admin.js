(() => {
  "use strict";
  const C = window.LR_CONFIG;
  const $ = (s) => document.querySelector(s);
  if (!C || C.url.includes("TU-PROYECTO")) {
    document.body.innerHTML = '<p style="padding:24px">Falta configurar <b>config.js</b> con los datos de Supabase (ver LEEME).</p>';
    return;
  }
  const sb = window.supabase.createClient(C.url, C.anonKey);
  const TIPOS = ["Blusa", "Falda", "Top", "Vestido", "Pantalón", "Conjunto", "Sudadera", "Suéter", "Body", "Short", "Leggins", "Chamarra"];
  const TALLAS = ["XS", "S", "M", "L", "XL", "Única"];
  const PRECIOS = [30, 40, 50, 60, 70, 80, 100, 120, 150];
  const mem = JSON.parse(localStorage.getItem("lr_last") || "{}");
  let items = [], queue = [], total = 0, cur = null, editing = null;

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
  const src = (p) => (/^(https?:|blob:)/.test(p) ? p : "../" + p);
  const icons = () => window.lucide && lucide.createIcons();
  function toast(m) {
    const t = $("#toast");
    t.textContent = m;
    t.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------- Sesión ---------- */
  function show(ok) {
    $("#login").hidden = ok;
    $("#app").hidden = !ok;
    if (ok) { loadItems(); icons(); }
  }
  $("#loginForm").onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({ email: $("#email").value, password: $("#pass").value });
    $("#loginErr").textContent = error ? "Correo o contraseña incorrectos." : "";
  };
  $("#logout").onclick = () => sb.auth.signOut();
  sb.auth.getSession().then(({ data }) => show(!!data.session));
  sb.auth.onAuthStateChange((_e, s) => show(!!s));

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
  }
  $("#rotL").onclick = () => rotate(270);
  $("#rotR").onclick = () => rotate(90);

  /* ---------- Formulario ---------- */
  function chipGroup(el, opts, input, suffix = "") {
    el.innerHTML = opts.map((o) => `<button type="button" data-v="${esc(o)}">${esc(o)}${suffix}</button>`).join("");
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
  function showPicker() {
    cur = null; editing = null;
    $("#picker").hidden = false; $("#editor").hidden = true;
    $("#saveTxt").textContent = "Guardar y siguiente";
    $("#fCam").value = ""; $("#fGal").value = "";
  }
  async function next() {
    if (!queue.length) return showPicker();
    const file = queue.shift();
    try {
      const blob = await render(file, 0, 1600);
      cur = { blob, url: URL.createObjectURL(blob) };
    } catch (e) { toast("No se pudo leer esa foto"); return next(); }
    editing = null;
    $("#preview").src = cur.url;
    $("#progress").textContent = total > 1 ? `Foto ${total - queue.length} de ${total}` : "Nueva prenda";
    fill(mem);
    $("#picker").hidden = true; $("#editor").hidden = false;
    icons();
  }
  const pick = (e) => { queue = [...e.target.files]; total = queue.length; if (total) next(); };
  $("#fCam").onchange = pick;
  $("#fGal").onchange = pick;
  $("#cancel").onclick = () => { queue = []; showPicker(); };

  const nextId = () => "LR-" + String(items.reduce((m, p) => Math.max(m, parseInt(String(p.id).replace(/\D/g, ""), 10) || 0), 0) + 1).padStart(3, "0");

  $("#save").onclick = async () => {
    const tipo = $("#tipo").value.trim(), talla = $("#talla").value.trim(), precio = Number($("#precio").value);
    if (!tipo || !precio) return toast("Falta el tipo y el precio");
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
        showPicker(); tab("list");
      } else {
        row.id = nextId();
        row.imagen = await upload(cur.blob, `${row.id}-${stamp()}`);
        const { error } = await sb.from("productos").insert(row);
        if (error) throw error;
        items.unshift({ ...row, disponibilidad: "disponible" });
        localStorage.setItem("lr_last", JSON.stringify({ tipo, talla, precio, modo, piezas: row.piezas, condicion: row.condicion }));
        Object.assign(mem, { tipo, talla, precio, modo, piezas: row.piezas, condicion: row.condicion });
        toast(`${row.id} publicada`);
        await next();
      }
    } catch (e) { console.error(e); toast("No se pudo guardar. Revisa tu conexión."); }
    btn.disabled = false;
  };

  /* ---------- Catálogo ---------- */
  async function loadItems() {
    const { data, error } = await sb.from("productos").select("*").order("fecha", { ascending: false });
    if (error) return toast("No se pudo cargar el catálogo");
    items = data;
    renderList();
  }
  const ic = (n) => `<i data-lucide="${n}"></i>`;
  function renderList() {
    const q = $("#q").value.toLowerCase();
    const v = items.filter((p) => `${p.id} ${p.tipo} ${p.talla}`.toLowerCase().includes(q));
    $("#import").hidden = items.length > 0;
    $("#count").textContent = `${items.length} piezas · ${items.filter((p) => p.disponibilidad !== "vendido").length} disponibles`;
    $("#list").innerHTML = v.map((p) => {
      const sold = p.disponibilidad === "vendido";
      return `<li class="row ${sold ? "sold" : ""}" data-id="${esc(p.id)}">
        <img src="${esc(src(p.imagen))}" loading="lazy" alt="">
        <div class="info"><b>${esc(p.tipo)}</b><span>${esc(p.id)} · Talla ${esc(p.talla)}</span><strong>$${esc(p.precio)}</strong></div>
        <div class="acts">
          <button data-a="sold">${ic(sold ? "undo-2" : "tag")}${sold ? "Disponible" : "Vendida"}</button>
          <button data-a="l" aria-label="Girar izquierda">${ic("rotate-ccw")}</button>
          <button data-a="r" aria-label="Girar derecha">${ic("rotate-cw")}</button>
          <button data-a="edit">${ic("pencil")}Editar</button>
          <button data-a="share">${ic("share-2")}Compartir</button>
          <button data-a="del" aria-label="Borrar">${ic("trash-2")}</button>
        </div></li>`;
    }).join("");
    icons();
  }
  $("#q").oninput = renderList;
  $("#list").onclick = async (e) => {
    const b = e.target.closest("button[data-a]");
    if (!b) return;
    const p = items.find((x) => x.id === b.closest("li").dataset.id);
    const a = b.dataset.a;
    if (a === "l") return rotateStored(p, 270);
    if (a === "r") return rotateStored(p, 90);
    if (a === "sold") {
      const { error } = await sb.from("productos").update({ disponibilidad: p.disponibilidad === "vendido" ? "disponible" : "vendido" }).eq("id", p.id);
      if (error) return toast("No se pudo actualizar");
      return loadItems();
    }
    if (a === "edit") {
      editing = p; cur = null; queue = [];
      fill({ tipo: p.tipo, talla: p.talla, precio: p.precio, modo: p.precio_modo, piezas: p.piezas, condicion: p.condicion, desc: p.descripcion });
      $("#preview").src = src(p.imagen);
      $("#progress").textContent = `Editando ${p.id}`;
      $("#saveTxt").textContent = "Guardar cambios";
      $("#picker").hidden = true; $("#editor").hidden = false;
      tab("new"); icons();
      return;
    }
    if (a === "del") {
      if (!confirm(`¿Borrar ${p.id} (${p.tipo})? No se puede deshacer.`)) return;
      const { error } = await sb.from("productos").delete().eq("id", p.id);
      if (error) return toast("No se pudo borrar");
      return loadItems();
    }
    if (a === "share") return share(p);
  };

  async function share(p) {
    const text = `${p.tipo} · talla ${p.talla} · $${p.precio}${p.precio_modo === "conjunto" ? " (todo el conjunto)" : ""}\nLunaRosa Closet · Zitácuaro\nWhatsApp: 56 6796 7875\n${location.origin}`;
    try {
      const b = await (await fetch(src(p.imagen))).blob();
      const f = new File([b], `${p.id}.${b.type.includes("webp") ? "webp" : "jpg"}`, { type: b.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], text });
    } catch (e) { if (e.name === "AbortError") return; }
    await navigator.clipboard.writeText(text);
    toast("Texto copiado para pegar en Facebook");
  }

  $("#import").onclick = async () => {
    toast("Importando…");
    await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "../data/products.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    const base = Date.now() - 60 * 864e5, n = window.PRODUCTS.length;
    const rows = window.PRODUCTS.map((p, i) => ({
      id: p.id, imagen: p.imagen, tipo: p.tipo, talla: p.talla, precio: p.precio,
      precio_modo: p.precioModo || "prenda", piezas: p.piezas || 1,
      disponibilidad: p.disponibilidad || "disponible", condicion: p.condicion,
      descripcion: p.descripcion, fecha: new Date(base + i * 36e5).toISOString(),
    }));
    for (let i = 0; i < rows.length; i += 50) {
      const { error } = await sb.from("productos").upsert(rows.slice(i, i + 50));
      if (error) { console.error(error); return toast("Falló la importación"); }
    }
    toast(`${n} piezas importadas`);
    loadItems();
  };

  /* ---------- Pestañas ---------- */
  function tab(w) {
    $("#paneNew").hidden = w !== "new";
    $("#paneList").hidden = w !== "list";
    $("#tabNew").classList.toggle("on", w === "new");
    $("#tabList").classList.toggle("on", w === "list");
    if (w === "list") loadItems();
  }
  $("#tabNew").onclick = () => { if (editing) showPicker(); tab("new"); };
  $("#tabList").onclick = () => tab("list");
})();
