/* ==========================================================================
   Magnetic buttons: .magnetic elements lean slightly toward the cursor.
   Only on precise pointers, and never when reduced motion is requested.
   ========================================================================== */
(function () {
  "use strict";

  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduce) return;

  var STRENGTH = 0.22; // how far the button follows the cursor (0–1)

  Array.prototype.forEach.call(document.querySelectorAll(".magnetic"), function (btn) {
    btn.addEventListener("pointermove", function (e) {
      var r = btn.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) * STRENGTH;
      var y = (e.clientY - (r.top + r.height / 2)) * STRENGTH;
      btn.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    });
    btn.addEventListener("pointerleave", function () {
      btn.style.transform = "";
    });
  });
})();
