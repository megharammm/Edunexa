function initGlass() {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)");
  if (reduceMotion.matches || !finePointer.matches) return;

  document.querySelectorAll("[data-glass]").forEach((surface) => {
    let frame = 0;
    let next = null;

    const paint = () => {
      frame = 0;
      if (!next) return;
      surface.style.setProperty("--glass-x", next.x + "px");
      surface.style.setProperty("--glass-y", next.y + "px");
      next = null;
    };

    const move = (event) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const rect = surface.getBoundingClientRect();
      next = {
        x: Math.round(event.clientX - rect.left),
        y: Math.round(event.clientY - rect.top)
      };
      surface.style.setProperty("--glass-light", "1");
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const leave = () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      next = null;
      surface.style.setProperty("--glass-light", "0");
    };

    surface.addEventListener("pointermove", move, { passive: true });
    surface.addEventListener("pointerleave", leave, { passive: true });
    surface.addEventListener("pointercancel", leave, { passive: true });
  });
}
if (window.__edunexaHydrated) { initGlass(); } else { window.addEventListener('edunexa:hydrated', function () { initGlass(); }, { once: true }); setTimeout(function () { if (!window.__edunexaHydrated) initGlass(); }, 3000); }
