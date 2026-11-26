/* ==========================================================================
   CS Technologies — main.js
   Site-wide behaviour: theme, header, drawer, reveal, counters, roadmap,
   accordion, terminal typewriter, search hints, newsletter, toast.
   Plain script (no modules) so the page also works when opened from disk.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- Theme toggle (remembered in localStorage) ---------- */
  function initTheme() {
    var btn = $(".theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("cs-theme", next); } catch (e) { /* storage blocked: theme still switches */ }
      var meta = $('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", next === "light" ? "#f6f8fc" : "#070b14");
    });
  }

  /* ---------- Header glass + scroll progress (one rAF-throttled listener) ---------- */
  function initScroll() {
    var header = $(".site-header");
    var bar = $(".scroll-progress");
    var ticking = false;

    function update() {
      var y = window.scrollY;
      if (header) header.classList.toggle("is-scrolled", y > 12);
      if (bar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
      }
      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  /* ---------- Mobile drawer with focus trap ---------- */
  function initDrawer() {
    var drawer = $("#drawer");
    var openBtn = $(".menu-toggle");
    if (!drawer || !openBtn) return;
    var lastFocus = null;

    function focusables() {
      return $$('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])', drawer);
    }

    function open() {
      lastFocus = document.activeElement;
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      openBtn.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      var f = focusables();
      if (f.length) setTimeout(function () { f[0].focus(); }, 50);
    }

    function close() {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      openBtn.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }

    openBtn.addEventListener("click", open);
    $$("[data-drawer-close]", drawer).forEach(function (el) { el.addEventListener("click", close); });
    $$(".drawer__nav a", drawer).forEach(function (a) { a.addEventListener("click", close); });

    document.addEventListener("keydown", function (e) {
      if (!drawer.classList.contains("is-open")) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;
      var f = focusables();
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- Scroll reveal + counters + roadmap (one observer) ---------- */
  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (!target || reduceMotion) return;
    var start = null;
    var duration = 1600;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      el.textContent = Math.round(target * eased).toLocaleString("en-US");
      if (p < 1) window.requestAnimationFrame(step);
    }
    el.textContent = "0";
    window.requestAnimationFrame(step);
  }

  function initReveal() {
    var items = $$("[data-reveal], [data-road]");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add("is-visible");
        $$("[data-count]", el).forEach(animateCount);
        io.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- FAQ accordion ---------- */
  function initAccordion() {
    $$(".acc-trigger").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var item = btn.closest(".acc-item");
        var isOpen = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });
    });
  }

  /* ---------- Hero terminal typewriter ---------- */
  var TERMINAL_SCRIPT = [
    { type: "cmd", text: "cs-lab --list-tracks" },
    { type: "out", html: '<span class="t-comment"># 3 career tracks, 10 certification courses</span>' },
    { type: "out", html: '<span class="t-net">networking</span> <span class="t-dim">→</span> CCNA <span class="t-dim">→</span> CCNP <span class="t-dim">→</span> Automation' },
    { type: "out", html: '<span class="t-sec">security  </span> <span class="t-dim">→</span> Security+ <span class="t-dim">→</span> CEH <span class="t-dim">→</span> SOC' },
    { type: "out", html: '<span class="t-cloud">cloud     </span> <span class="t-dim">→</span> Linux <span class="t-dim">→</span> AZ-104 / AWS' },
    { type: "pause", ms: 700 },
    { type: "cmd", text: "ping lab-router-01" },
    { type: "out", html: '<span class="t-dim">64 bytes from 10.0.0.1: time=0.8 ms</span>' },
    { type: "pause", ms: 500 },
    { type: "cmd", text: "enroll --course ccna --batch weekend" },
    { type: "out", html: '<span class="t-ok">✔ Seat reserved.</span> Next batch starts 12 Dec 2026' }
  ];

  function initTerminal() {
    var body = $("[data-terminal]");
    if (!body) return;

    function line(html) {
      var div = document.createElement("div");
      div.className = "t-line";
      div.innerHTML = html;
      body.appendChild(div);
      return div;
    }

    function caretLine() {
      line('<span class="t-prompt">$</span> <span class="t-caret"></span>');
    }

    // Reduced motion: render the final state at once
    if (reduceMotion) {
      TERMINAL_SCRIPT.forEach(function (s) {
        if (s.type === "cmd") line('<span class="t-prompt">$</span> <span class="t-cmd">' + s.text + "</span>");
        if (s.type === "out") line(s.html);
      });
      caretLine();
      return;
    }

    var i = 0;
    function next() {
      if (i >= TERMINAL_SCRIPT.length) { caretLine(); return; }
      var step = TERMINAL_SCRIPT[i++];

      if (step.type === "pause") { setTimeout(next, step.ms); return; }

      if (step.type === "out") {
        line(step.html);
        setTimeout(next, 180);
        return;
      }

      // Type a command character by character
      var el = line('<span class="t-prompt">$</span> <span class="t-cmd"></span><span class="t-caret"></span>');
      var cmd = el.querySelector(".t-cmd");
      var caret = el.querySelector(".t-caret");
      var c = 0;
      (function type() {
        if (c < step.text.length) {
          cmd.textContent += step.text.charAt(c++);
          setTimeout(type, 38 + Math.random() * 45);
        } else {
          caret.remove();
          setTimeout(next, 320);
        }
      })();
    }

    // Start typing only when the terminal is on screen
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { io.disconnect(); setTimeout(next, 900); }
      });
      io.observe(body);
    } else {
      next();
    }
  }

  /* ---------- Hero search hints fill the search box ---------- */
  function initSearchHints() {
    var input = $("#hero-q");
    if (!input) return;
    $$("[data-search-hint]").forEach(function (b) {
      b.addEventListener("click", function () {
        input.value = b.getAttribute("data-search-hint");
        input.focus();
      });
    });
  }

  /* ---------- Toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $(".toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-visible"); }, 3200);
  }
  window.csToast = toast;

  /* ---------- AI advisor buttons (chat widget is added in Phase 6) ---------- */
  function initChatButtons() {
    $$("[data-chat-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof window.csOpenChat === "function") window.csOpenChat({ course: btn.getAttribute("data-chat-course") || "" });
        else toast("The AI advisor is being set up. For now, WhatsApp us on 0301 5468049.");
      });
    });
  }

  /* ---------- Newsletter → Netlify Forms (form "newsletter", declared in index.html) ---------- */
  function initNewsletter() {
    var form = $("[data-newsletter]");
    if (!form) return;
    var msg = form.parentElement.querySelector(".newsletter__msg");
    var preview = location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    function say(text, ok) { msg.textContent = text; msg.style.color = ok ? "var(--status-open)" : "var(--status-hot)"; }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = form.querySelector("input");
      var email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say("Enter a valid email address, like name@example.com.", false); input.focus(); return; }
      var btn = form.querySelector("button");
      btn.disabled = true;
      if (preview) {
        say("Preview mode: subscriptions are saved once the site is live on Netlify.", true);
        btn.disabled = false;
        return;
      }
      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ "form-name": "newsletter", email: email }).toString()
      }).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        say("Subscribed. We'll email you when new batches open.", true);
        form.reset();
      }).catch(function () {
        say("That didn't go through. Check your connection and try again.", false);
      }).then(function () { btn.disabled = false; });
    });
  }

  /* ---------- Page loader ----------
     Shown on the first page of a visit, kept for at least 3 s so the progress
     ring can fill, then fades out once the page has loaded. A 5 s cap means a
     slow image or script can never leave visitors stuck on it. Returns true
     while the loader is showing, so the hero intro waits for it. */
  function initLoader() {
    var loader = document.getElementById("loader");
    if (!loader || root.classList.contains("no-loader")) return false;
    var started = Date.now();
    var MIN_MS = reduceMotion ? 0 : 3000;
    var done = false;

    function hide() {
      if (done) return;
      done = true;
      var wait = Math.max(0, MIN_MS - (Date.now() - started));
      setTimeout(function () {
        loader.classList.add("is-done"); // plays loader-leave / loader-box-leave
        try { sessionStorage.setItem("cs-loaded", "1"); } catch (e) {}
        // start the hero intro while the loader fades, so there is no blink
        setTimeout(function () { root.classList.add("is-loaded"); }, 200);
        setTimeout(function () { loader.remove(); }, 750);
      }, wait);
    }

    if (document.readyState === "complete") hide();
    else window.addEventListener("load", hide);
    setTimeout(hide, 5000);
    return true;
  }

  /* ---------- Page transition fallback ----------
     Browsers with cross-document View Transitions animate by CSS alone.
     Others get a short fade-out here before the next page loads. */
  function initPageTransitions() {
    if (!root.classList.contains("fx-fallback") || reduceMotion) return;
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin && location.protocol !== "file:") return;
      if (url.pathname === location.pathname && url.search === location.search && url.hash) return; // same-page anchor
      if (!/\.html$|\/$/.test(url.pathname)) return;
      e.preventDefault();
      root.classList.add("is-leaving");
      setTimeout(function () { location.href = a.href; }, 220);
    });
    // Coming back with the Back button (page restored from cache): show it again
    window.addEventListener("pageshow", function (e) { if (e.persisted) root.classList.remove("is-leaving"); });
  }

  /* ---------- Boot ---------- */
  function init() {
    var loaderShowing = initLoader();
    initTheme();
    initScroll();
    initDrawer();
    initReveal();
    initAccordion();
    initTerminal();
    initSearchHints();
    initChatButtons();
    initNewsletter();
    initPageTransitions();
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
    // Hero intro: right away on repeat visits; after the loader on the first visit
    if (!loaderShowing) window.requestAnimationFrame(function () { root.classList.add("is-loaded"); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
