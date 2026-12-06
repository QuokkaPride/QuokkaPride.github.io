// Magnet letters: drag them around, or tidy them up with the button.
(() => {
  const hero = document.querySelector(".hero");
  const name = document.querySelector(".name");
  const button = document.getElementById("tidy");
  const magnets = [...document.querySelectorAll(".magnet")];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!hero || !button || magnets.length === 0) return;

  const pos = new Map();
  for (const el of magnets) {
    const read = (prop) => parseFloat(el.style.getPropertyValue(prop)) || 0;
    pos.set(el, { x: read("--x"), y: read("--y"), r: read("--r") });
  }

  const apply = (el) => {
    const p = pos.get(el);
    el.style.setProperty("--x", `${p.x}px`);
    el.style.setProperty("--y", `${p.y}px`);
    el.style.setProperty("--r", `${p.r}deg`);
  };

  const isTidy = () => [...pos.values()].every((p) => p.x === 0 && p.y === 0 && p.r === 0);
  const updateButton = () => {
    button.textContent = isTidy() ? "Make a mess" : "Tidy up";
  };

  // Keep a letter's top-left corner inside the hero, measured from its spot in the name.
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

  const stagger = (el, i) => {
    el.style.transitionDelay = reduceMotion.matches ? "0ms" : `${i * 35}ms`;
  };

  const tidy = () => {
    magnets.forEach((el, i) => {
      pos.set(el, { x: 0, y: 0, r: 0 });
      stagger(el, i);
      apply(el);
    });
  };

  // Scatter letters across the name's area, a little above and below it.
  const mess = () => {
    const top = name.offsetTop - name.offsetHeight * 0.25;
    const height = name.offsetHeight * 1.4;
    magnets.forEach((el, i) => {
      const targetX = Math.random() * (hero.clientWidth - el.offsetWidth);
      const targetY = top + Math.random() * (height - el.offsetHeight);
      const { x, y } = clamp(el, targetX - el.offsetLeft, targetY - el.offsetTop);
      pos.set(el, { x, y, r: Math.round(Math.random() * 70 - 35) });
      stagger(el, i);
      apply(el);
    });
  };

  button.addEventListener("click", () => {
    if (isTidy()) mess();
    else tidy();
    updateButton();
  });

  let z = 1;
  for (const el of magnets) {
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
      };
      const drop = () => {
        el.classList.remove("dragging");
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", drop);
        el.removeEventListener("pointercancel", drop);
        updateButton();
      };

      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", drop);
      el.addEventListener("pointercancel", drop);
    });
  }

  updateButton();
})();
