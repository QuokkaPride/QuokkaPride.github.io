// Magnets on the freezer door: they start in a mess, tidy themselves,
// and can be dragged around. The sparkle magnet puts them back.
(() => {
  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  const button = document.getElementById("tidy");
  const items = [...document.querySelectorAll(".magnet, .tile")];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!hero || !button || items.length === 0) {
    root.classList.add("ready");
    return;
  }

  const pos = new Map(items.map((el) => [el, { x: 0, y: 0, r: 0 }]));

  const apply = (el) => {
    const p = pos.get(el);
    el.style.setProperty("--x", `${p.x}px`);
    el.style.setProperty("--y", `${p.y}px`);
    el.style.setProperty("--r", `${p.r}deg`);
  };

  const isTidy = () => [...pos.values()].every((p) => p.x === 0 && p.y === 0 && p.r === 0);
  const updateButton = () => button.classList.toggle("show", !isTidy());

  // Keep an item inside the freezer door, measured from its tidy spot.
  const clamp = (el, x, y) => {
    const minX = -el.offsetLeft;
    const maxX = hero.clientWidth - el.offsetLeft - el.offsetWidth;
    const minY = -el.offsetTop;
    const maxY = hero.clientHeight - el.offsetTop - el.offsetHeight;
    return {
      x: Math.min(Math.max(x, minX), maxX),
      y: Math.min(Math.max(y, minY), maxY),
    };
  };

  const tidy = () => {
    items.forEach((el, i) => {
      pos.set(el, { x: 0, y: 0, r: 0 });
      el.style.transitionDelay = reduceMotion ? "0ms" : `${i * 55}ms`;
      apply(el);
    });
    updateButton();
  };

  const scatter = () => {
    for (const el of items) {
      const targetX = Math.random() * (hero.clientWidth - el.offsetWidth);
      const targetY = Math.random() * (hero.clientHeight - el.offsetHeight);
      const { x, y } = clamp(el, targetX - el.offsetLeft, targetY - el.offsetTop);
      pos.set(el, { x, y, r: Math.round(Math.random() * 90 - 45) });
      el.style.transitionDelay = "0ms";
      apply(el);
    }
  };

  button.addEventListener("click", tidy);

  let z = 1;
  for (const el of items) {
    el.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      down.preventDefault();
      el.setPointerCapture(down.pointerId);
      el.classList.add("dragging");
      el.style.transitionDelay = "0ms";
      el.style.zIndex = String(++z);

      const p = pos.get(el);
      const start = { x: p.x, y: p.y, px: down.clientX, py: down.clientY };

      const move = (ev) => {
        const next = clamp(el, start.x + ev.clientX - start.px, start.y + ev.clientY - start.py);
        p.x = next.x;
        p.y = next.y;
        apply(el);
        updateButton();
      };
      const drop = () => {
        el.classList.remove("dragging");
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", drop);
        el.removeEventListener("pointercancel", drop);
      };

      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", drop);
      el.addEventListener("pointercancel", drop);
    });
  }

  // The opening: everything appears in a mess, then tidies itself up.
  const open = () => {
    if (reduceMotion) {
      root.classList.add("ready");
      return;
    }
    hero.classList.add("still");
    scatter();
    void hero.offsetWidth;
    root.classList.add("ready");
    hero.classList.remove("still");
    setTimeout(tidy, 650);
  };

  // Wait for the fonts so the letters are measured at their real size.
  const fontsLoaded = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsLoaded, new Promise((r) => setTimeout(r, 1200))]).then(open);
})();
