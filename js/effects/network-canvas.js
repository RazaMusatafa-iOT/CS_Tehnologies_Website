/* ==========================================================================
   Hero network canvas
   Drifting nodes link up when close (like a network topology) and small
   "packets" travel along the links. Nodes gently move away from the cursor.
   Pauses when off-screen or when the tab is hidden; static if reduced motion.
   ========================================================================== */
(function () {
  "use strict";

  var canvas = document.querySelector(".hero__canvas");
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  var W = 0, H = 0;
  var nodes = [];
  var packets = [];
  var mouse = { x: -9999, y: -9999 };
  var running = false;
  var visible = true;
  var rafId = null;
  var colors = {};

  var LINK_DIST = 150;       // px: nodes closer than this get connected
  var MOUSE_RADIUS = 140;    // px: cursor influence radius

  /* Read theme colours from CSS so the canvas follows light/dark mode */
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    colors.teal = cs.getPropertyValue("--aurora-1").trim() || "#2dd4bf";
    colors.sky = cs.getPropertyValue("--aurora-3").trim() || "#38bdf8";
    colors.violet = cs.getPropertyValue("--aurora-2").trim() || "#8b5cf6";
    colors.isLight = document.documentElement.getAttribute("data-theme") === "light";
  }

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildNodes();
  }

  function buildNodes() {
    // Fewer nodes on small screens to keep phones smooth
    var count = Math.round(Math.min(90, Math.max(28, (W * H) / 16000)));
    var palette = [colors.teal, colors.sky, colors.violet];
    nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() < 0.12 ? 3.2 : 1.6 + Math.random() * 1.2, // a few bigger "router" nodes
        color: palette[i % 3]
      });
    }
    packets = [];
  }

  /* Spawn a packet travelling between two currently linked nodes */
  function spawnPacket() {
    if (packets.length > 14) return;
    var a = nodes[(Math.random() * nodes.length) | 0];
    var best = null, bestD = LINK_DIST;
    for (var i = 0; i < nodes.length; i++) {
      var b = nodes[i];
      if (b === a) continue;
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < bestD && d > 40) { best = b; bestD = d; }
    }
    if (best) packets.push({ from: a, to: best, t: 0, speed: 0.012 + Math.random() * 0.01, color: a.color });
  }

  function step() {
    // Move nodes, bounce on edges, gently repel from cursor
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var dx = n.x - mouse.x, dy = n.y - mouse.y;
      var dist = Math.hypot(dx, dy);
      if (dist < MOUSE_RADIUS && dist > 0.1) {
        var force = (1 - dist / MOUSE_RADIUS) * 0.6;
        n.x += (dx / dist) * force;
        n.y += (dy / dist) * force;
      }
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
      n.x = Math.max(0, Math.min(W, n.x));
      n.y = Math.max(0, Math.min(H, n.y));
    }

    // Advance packets
    for (var p = packets.length - 1; p >= 0; p--) {
      packets[p].t += packets[p].speed;
      if (packets[p].t >= 1) packets.splice(p, 1);
    }
    if (Math.random() < 0.06) spawnPacket();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var lineAlpha = colors.isLight ? 0.22 : 0.16;

    // Links
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      for (var j = i + 1; j < nodes.length; j++) {
        var b = nodes[j];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK_DIST) {
          ctx.strokeStyle = rgba(a.color, (1 - d / LINK_DIST) * lineAlpha);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Nodes
    for (var k = 0; k < nodes.length; k++) {
      var n = nodes[k];
      ctx.fillStyle = rgba(n.color, n.r > 3 ? 0.9 : 0.55);
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
      if (n.r > 3) {
        ctx.strokeStyle = rgba(n.color, 0.25);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Packets with a soft glow
    for (var p = 0; p < packets.length; p++) {
      var pk = packets[p];
      var x = pk.from.x + (pk.to.x - pk.from.x) * pk.t;
      var y = pk.from.y + (pk.to.y - pk.from.y) * pk.t;
      var g = ctx.createRadialGradient(x, y, 0, x, y, 9);
      g.addColorStop(0, rgba(pk.color, 0.95));
      g.addColorStop(1, rgba(pk.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    step();
    draw();
    rafId = window.requestAnimationFrame(loop);
  }

  function start() {
    if (running || reduceMotion || !visible || document.hidden) return;
    running = true;
    rafId = window.requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    if (rafId) window.cancelAnimationFrame(rafId);
  }

  /* ---- Events ---- */
  var hero = canvas.parentElement;
  hero.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });
  hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { resize(); if (!running) draw(); }, 150);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }).observe(canvas);
  }

  // Re-read colours when the theme changes
  new MutationObserver(function () { readColors(); buildNodes(); if (!running) draw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  readColors();
  resize();
  draw();   // first frame (also the static frame for reduced motion)
  start();
})();
