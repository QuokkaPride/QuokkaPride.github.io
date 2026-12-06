// Magnets on the freezer door: they start in a mess, tidy themselves,
// and can be dragged around by mouse or finger. The sparkle magnet puts
// them back.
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

  // A mouse picks a magnet up at once. A finger picks it up by dragging
  // sideways or by resting on it briefly; a quick swipe up or down still
  // scrolls the page, so the letters never trap someone trying to scroll.
  const HOLD_MS = 180;
  let z = 1;
  for (const el of items) {
    let held = false;
    // Once a magnet is held, stop the finger's movement from scrolling the page.
    el.addEventListener("touchmove", (ev) => { if (held && ev.cancelable) ev.preventDefault(); }, { passive: false });

    el.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      const touch = down.pointerType === "touch";
      if (!touch) down.preventDefault();
      el.setPointerCapture(down.pointerId);

      const p = pos.get(el);
      const start = { x: p.x, y: p.y, px: down.clientX, py: down.clientY };
      let timer = 0;

      const lift = () => {
        clearTimeout(timer);
        held = true;
        el.classList.add("dragging");
        el.style.transitionDelay = "0ms";
        el.style.zIndex = String(++z);
      };

      const move = (ev) => {
        const dx = ev.clientX - start.px;
        const dy = ev.clientY - start.py;
        if (!held) {
          if (Math.hypot(dx, dy) < 8) return;
          if (Math.abs(dy) > Math.abs(dx)) return drop(); // a swipe: let the page scroll
          lift();
        }
        const next = clamp(el, start.x + dx, start.y + dy);
        p.x = next.x;
        p.y = next.y;
        apply(el);
        updateButton();
      };

      const drop = () => {
        clearTimeout(timer);
        held = false;
        el.classList.remove("dragging");
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", drop);
        el.removeEventListener("pointercancel", drop);
      };

      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", drop);
      el.addEventListener("pointercancel", drop);
      if (touch) timer = setTimeout(lift, HOLD_MS);
      else lift();
    });
  }

  // Keep moved magnets on the door when the phone rotates or the window resizes.
  addEventListener("resize", () => {
    for (const el of items) {
      const p = pos.get(el);
      if (p.x || p.y) {
        Object.assign(p, clamp(el, p.x, p.y));
        apply(el);
      }
    }
  });

  // iOS Safari shows :active press states only when the page listens for touches.
  document.addEventListener("touchstart", () => {}, { passive: true });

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
