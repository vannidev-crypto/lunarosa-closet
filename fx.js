// Efectos: corazones flotantes, aparición al hacer scroll y chispas de corazones al tocar.
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
  const PINKS = ["#f72585", "#ff6caf", "#ffb4d6"];
  const WHITES = ["#ffffff", "#ffb4d6", "#fff0f7"];
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---- Corazones flotantes que giran ---- */
  function heartField(host, n, palette) {
    if (!host || reduce) return;
    const field = document.createElement("div");
    field.className = "hearts";
    field.setAttribute("aria-hidden", "true");
    for (let i = 0; i < n; i++) {
      const el = document.createElement("span");
      el.className = "heart";
      el.style.cssText =
        `--x:${rand(2, 96)}%;--s:${rand(14, 38).toFixed(0)}px;--t:${rand(9, 17).toFixed(1)}s;` +
        `--dl:${(-rand(0, 16)).toFixed(1)}s;--sw:${rand(-40, 40).toFixed(0)}px;--r:${rand(-25, 25).toFixed(0)}deg;` +
        `--sp:${rand(2.2, 5).toFixed(1)}s;--o:${rand(0.25, 0.6).toFixed(2)};color:${palette[i % palette.length]}`;
      el.innerHTML = HEART;
      field.append(el);
    }
    host.prepend(field);
    const size = () => field.style.setProperty("--h", host.offsetHeight + "px");
    size();
    addEventListener("resize", size);
    new IntersectionObserver(([e]) => field.classList.toggle("off", !e.isIntersecting)).observe(host);
  }
  const small = innerWidth < 640;
  heartField(document.querySelector(".hero"), small ? 8 : 16, PINKS);
  heartField(document.querySelector(".cta"), small ? 5 : 10, WHITES);

  /* ---- Aparición al hacer scroll ---- */
  const io = reduce
    ? null
    : new IntersectionObserver(
        (es) => es.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        }),
        { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
      );
  function reveal(list) {
    list.forEach((el, i) => {
      if (!io) return;
      el.classList.add("rv");
      el.style.setProperty("--d", (i % 4) * 70 + "ms");
      io.observe(el);
    });
  }
  reveal(document.querySelectorAll(".benefits > div, .section-heading, .filters, .steps article, .about-art, .cta > *"));
  window.LRfx = { cards: (grid) => reveal(grid.querySelectorAll(".product")) };

  /* ---- Chispas de corazones al tocar ---- */
  if (!reduce) {
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".product, .btn, .chip")) return;
      for (let i = 0; i < 7; i++) {
        const h = document.createElement("span");
        h.className = "burst";
        h.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;width:${rand(12, 22)}px;color:${PINKS[i % 3]}`;
        h.innerHTML = HEART;
        document.body.append(h);
        const ang = rand(-Math.PI, 0), d = rand(40, 95);
        h.animate(
          [
            { transform: "translate(-50%,-50%) scale(.3) rotate(0)", opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px),calc(-50% + ${Math.sin(ang) * d - 20}px)) scale(1) rotate(${rand(-60, 60)}deg)`, opacity: 0 },
          ],
          { duration: rand(650, 950), easing: "cubic-bezier(.2,.7,.3,1)" },
        ).onfinish = () => h.remove();
      }
    });
  }
})();
