/* ==========================================================================
   Spotlight cards: a soft glow follows the cursor inside .spotlight elements.
   Uses one delegated listener and CSS custom properties (--mx, --my).
   Skipped on touch devices, where there is no hover.
   ========================================================================== */
(function () {
  "use strict";

  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  var current = null;
  var frame = null;
  var lastEvent = null;

  function update() {
    frame = null;
    if (!current || !lastEvent) return;
    var rect = current.getBoundingClientRect();
    current.style.setProperty("--mx", (lastEvent.clientX - rect.left) + "px");
    current.style.setProperty("--my", (lastEvent.clientY - rect.top) + "px");
  }

  document.addEventListener("pointermove", function (e) {
    var el = e.target.closest ? e.target.closest(".spotlight") : null;
    current = el;
    lastEvent = e;
    if (el && !frame) frame = window.requestAnimationFrame(update);
  }, { passive: true });
})();
