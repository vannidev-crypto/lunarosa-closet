(() => {
  "use strict";

  const CONFIG = {
    // WhatsApp de LunaRosa Closet: 56 6796 7875
    // Formato internacional para wa.me: México (52) + número.
    whatsapp: "525667967875",
    currency: "MXN",
  };

  const state = {
    query: "",
    category: "Todos",
    sort: "recent",
  };

  const $ = (selector) => document.querySelector(selector);
  const grid = $("#productGrid");
  const count = $("#catalogCount");
  const empty = $("#emptyState");
  const search = $("#searchInput");
  const sort = $("#sortSelect");
  const chips = $("#categoryChips");
  const modal = $("#productModal");

  const getCategories = () => ["Todos", ...new Set(window.PRODUCTS.map((p) => p.tipo))];

  // Miniaturas WebP ligeras para tarjetas (480px) y vista media para detalle (1000px).
  // Si no existen (p. ej. fotos subidas desde el panel), se usa la imagen original.
  function thumb(src, dir) {
    const m = /^assets\/products\/([^/]+)\.[a-z0-9]+$/i.exec(src || "");
    return m ? `assets/products/${dir}/${m[1]}.webp` : src;
  }
  const fallback = (orig) =>
    `onerror="this.onerror=null;this.src='${escapeAttr(orig)}'"`;

  function isNew(p) {
    return p.fecha && Date.now() - new Date(p.fecha).getTime() < 10 * 864e5;
  }

  function money(value) {
    if (typeof value !== "number" || Number.isNaN(value))
      return "Precio por agregar";
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: CONFIG.currency,
      maximumFractionDigits: 0,
    }).format(value);
  }

  function isAvailable(product) {
    return (
      String(product.disponibilidad || "disponible").toLowerCase() !== "vendido"
    );
  }

  function priceLabel(product) {
    if (typeof product.precio !== "number" || Number.isNaN(product.precio)) {
      return "Precio por agregar";
    }

    const mode = product.precioModo || "prenda";
    if (mode === "conjunto") {
      const pieces = Number(product.piezas) || 1;
      return `${money(product.precio)} · conjunto${pieces > 1 ? ` de ${pieces} piezas` : ""}`;
    }
    return `${money(product.precio)} · por prenda`;
  }

  function shortPrice(product) {
    if (typeof product.precio !== "number" || Number.isNaN(product.precio)) {
      return "Consultar precio";
    }
    return money(product.precio);
  }

  function availabilityLabel(product) {
    return isAvailable(product) ? "Disponible" : "Vendido";
  }

  function priceScope(p) {
    const mode = String(p.precioModo || "prenda").toLowerCase();
    const pieces = Number(p.piezas || 1);
    if (mode === "conjunto" || mode === "combo" || mode === "set") {
      return pieces > 1
        ? `PRECIO POR EL CONJUNTO COMPLETO · ${pieces} PIEZAS`
        : "PRECIO POR EL CONJUNTO COMPLETO";
    }
    return pieces > 1
      ? `PRECIO POR PRENDA · ${pieces} PRENDAS EN LA FOTO`
      : "PRECIO POR PRENDA";
  }

  function renderChips() {
    chips.innerHTML = getCategories()
      .map(
        (category) =>
          `<button class="chip ${state.category === category ? "active" : ""}" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>`,
      )
      .join("");
  }

  function getVisibleProducts() {
    const q = state.query.trim().toLowerCase();

    let items = window.PRODUCTS.filter((p) => {
      const text =
        `${p.tipo} ${p.talla} ${p.descripcion} ${p.condicion || ""} ${p.disponibilidad || ""}`.toLowerCase();
      const categoryOk =
        state.category === "Todos" || p.tipo === state.category;
      return categoryOk && (!q || text.includes(q));
    });

    if (state.sort === "priceAsc") {
      items.sort((a, b) => (a.precio ?? Infinity) - (b.precio ?? Infinity));
    } else if (state.sort === "priceDesc") {
      items.sort((a, b) => (b.precio ?? -Infinity) - (a.precio ?? -Infinity));
    } else if (state.sort === "name") {
      items.sort((a, b) => a.tipo.localeCompare(b.tipo, "es"));
    }
    return items;
  }

  function renderProducts() {
    const items = getVisibleProducts();
    const availableCount = items.filter(isAvailable).length;

    count.textContent = `${items.length} ${items.length === 1 ? "pieza" : "piezas"} · ${availableCount} disponibles`;
    empty.hidden = items.length !== 0;

    grid.innerHTML = items
      .map((p, i) => {
        const available = isAvailable(p);
        const badgeClass = available ? "available" : "sold";
        const modeText =
          p.precioModo === "conjunto" ? "Conjunto" : "Por prenda";

        return `
        <article class="product ${available ? "" : "is-sold"}" tabindex="0" role="button"
          data-id="${escapeAttr(p.id)}" aria-label="Ver ${escapeHtml(p.tipo)}">
          <div class="product-image">
            <img src="${escapeAttr(thumb(p.imagen, "thumbs"))}" alt="${escapeAttr(p.tipo)}" width="480" height="600" decoding="async" ${i < 6 ? 'fetchpriority="high"' : 'loading="lazy"'} ${fallback(p.imagen)} onload="this.classList.add('ld')">
            <span class="badge condition">${escapeHtml(p.condicion || "De uso")}</span>
            <span class="availability ${badgeClass}">${availabilityLabel(p)}</span>
            ${isNew(p) && available ? '<span class="new-badge">NUEVO</span>' : ""}
            ${p.precioModo === "conjunto" ? `<span class="set-badge">CONJUNTO${p.piezas > 1 ? ` · ${escapeHtml(p.piezas)} PZAS` : ""}</span>` : ""}
          </div>
          <div class="product-body">
            <div class="product-type">${escapeHtml(p.tipo)}</div>
            <div class="product-title">${escapeHtml((p.descripcion || p.tipo).split(".")[0])}</div>
            <div class="product-meta">
              <span>Talla: ${escapeHtml(p.talla || "Consultar")}</span>
              <span class="price ${p.precio == null ? "pending" : ""}">${shortPrice(p)}</span>
            </div>
            <div class="product-footer">
              <span class="price-scope">${escapeHtml(priceScope(p))}</span>
              <span>${available ? "Ver detalles →" : "No disponible"}</span>
            </div>
          </div>
        </article>
      `;
      })
      .join("");
    if (window.LRfx) window.LRfx.cards(grid);
  }

  function openProduct(id) {
    const p = window.PRODUCTS.find((x) => x.id === id);
    if (!p) return;

    const available = isAvailable(p);

    const mi = $("#modalImage");
    mi.onerror = () => { mi.onerror = null; mi.src = p.imagen; };
    mi.src = thumb(p.imagen, "mid");
    $("#modalImage").alt = p.tipo;
    $("#modalType").textContent = `${p.tipo} · ${availabilityLabel(p)}`;
    $("#modalType").className =
      `modal-tag ${available ? "tag-available" : "tag-sold"}`;
    $("#modalTitle").textContent = `${p.tipo} · ${p.id}`;
    $("#modalDescription").textContent = p.descripcion || p.tipo;
    $("#modalSize").textContent = p.talla || "Consultar";
    $("#modalState").textContent = p.condicion || "Usado";
    $("#modalMode").textContent = priceScope(p);
    $("#modalPrice").textContent = shortPrice(p);

    const button = $("#modalWhatsapp");
    if (available) {
      const message = encodeURIComponent(
        `Hola, me interesa la pieza ${p.id} (${p.tipo}). ¿Me compartes precio, talla/medidas y disponibilidad?`,
      );
      button.href = `https://wa.me/${CONFIG.whatsapp}?text=${message}`;
      button.textContent = "💬 Preguntar / apartar";
      button.classList.remove("disabled");
      button.removeAttribute("aria-disabled");
    } else {
      button.removeAttribute("href");
      button.textContent = "Pieza vendida";
      button.classList.add("disabled");
      button.setAttribute("aria-disabled", "true");
    }

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[c],
    );
  }

  const escapeAttr = escapeHtml;

  chips.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    state.category = btn.dataset.category;
    renderChips();
    renderProducts();
  });

  search.addEventListener("input", (e) => {
    state.query = e.target.value;
    renderProducts();
  });

  sort.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderProducts();
  });

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".product[data-id]");
    if (card) openProduct(card.dataset.id);
  });

  grid.addEventListener("keydown", (e) => {
    const card = e.target.closest("[data-id]");
    if (card && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openProduct(card.dataset.id);
    }
  });

  document
    .querySelectorAll("[data-close-modal]")
    .forEach((el) => el.addEventListener("click", closeModal));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  $("#clearFilters").addEventListener("click", () => {
    state.query = "";
    state.category = "Todos";
    search.value = "";
    renderChips();
    renderProducts();
  });

  $("#menuBtn").addEventListener("click", () =>
    $(".nav").classList.toggle("open"),
  );
  document
    .querySelectorAll(".nav a")
    .forEach((a) =>
      a.addEventListener("click", () => $(".nav").classList.remove("open")),
    );

  $("#year").textContent = new Date().getFullYear();

  const generalMessage = encodeURIComponent(
    "Hola, vi LunaRosa Closet y quiero conocer las prendas disponibles.",
  );
  $("#whatsappBtn").href =
    `https://wa.me/${CONFIG.whatsapp}?text=${generalMessage}`;

  function renderCollage() {
    const box = $("#heroCollage");
    if (!box) return;
    const list = window.PRODUCTS.filter(isAvailable);
    if (!list.length) return;
    const pick = list[0].fecha ? list.slice(0, 3) : list.slice(-3).reverse();
    box.innerHTML = pick
      .map((p) => `<img src="${escapeAttr(thumb(p.imagen, "mid"))}" alt="${escapeAttr(p.tipo)}" decoding="async" ${fallback(p.imagen)}>`)
      .join("");
  }

  // Enlace directo a una prenda: tu-sitio/#LR-104 abre su detalle.
  let hashDone = false;
  function openFromHash() {
    if (hashDone) return;
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) { hashDone = true; return; }
    if (window.PRODUCTS.some((x) => x.id === id)) { hashDone = true; openProduct(id); }
  }

  // Lo usa cloud.js cuando el catálogo cambia en tiempo real.
  window.LR = {
    refresh() {
      if (!getCategories().includes(state.category)) state.category = "Todos";
      renderChips();
      renderProducts();
      renderCollage();
      openFromHash();
    },
  };

  renderChips();
  renderProducts();
  renderCollage();
  openFromHash();
})();
