/* ==========================================================================
   CS Assistant — chat widget
   Floating launcher + panel that streams answers from POST /api/chat (SSE).
   Features: suggestion chips, live markdown, source chips, copy/regenerate,
   page context ("this course"), session history, RTL/Urdu, error + retry,
   rate-limit message, keyboard and screen-reader support.
   Public: window.csOpenChat({ course, prompt })
   ========================================================================== */
(function () {
  "use strict";

  var API = "/api/chat";
  var STORE = "cs-chat-v1";
  var MAX = 1000;
  var PHONE = "0301 5468049";
  var WA = "https://wa.me/923015468049";

  var SUGGESTIONS = [
    "What courses do you offer?",
    "CCNA ki fee kitni hai?",
    "Free courses",
    "Upcoming batches",
    "Government courses?",
    "How do I apply?",
    "Which course for beginners?"
  ];

  var WELCOME = "Assalam-o-Alaikum! 👋 I'm **CS Assistant**. Ask me about courses, fees, batches or admissions.";

  /* ---------- State ---------- */
  var state = { messages: [], busy: false, course: "", open: false };
  var lastFocus = null;
  var abortCtrl = null;

  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ messages: state.messages.slice(-30) })); } catch (e) {}
  }
  function restore() {
    try { var d = JSON.parse(sessionStorage.getItem(STORE) || "null"); if (d && Array.isArray(d.messages)) state.messages = d.messages; } catch (e) {}
  }

  // Course page context comes from the URL on course.html
  if (document.body.getAttribute("data-page") === "course") {
    state.course = new URLSearchParams(location.search).get("id") || "";
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function icon(id) { return '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function time(ts) { return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
  function isRtl(s) { return /[؀-ۿ]/.test(s); }
  function courseTitle(id) {
    try { var c = window.CS && window.CS.courseById(id); return c ? c.title : ""; } catch (e) { return ""; }
  }

  /* ---------- DOM ---------- */
  var root = document.createElement("div");
  root.className = "chat";
  root.innerHTML =
    '<div class="chat-teaser" hidden>' +
      '<button class="chat-teaser__text" type="button" data-open>Need help choosing a course? Ask me 💬</button>' +
      '<button class="chat-teaser__close" type="button" aria-label="Dismiss" data-teaser-close>' + icon("i-x") + "</button>" +
    "</div>" +
    '<button class="chat-launcher" type="button" aria-label="Open CS Assistant chat" aria-expanded="false" aria-controls="chat-panel" data-open>' +
      '<span class="chat-launcher__ring" aria-hidden="true"></span>' + icon("i-sparkles") +
    "</button>" +
    '<section class="chat-panel" id="chat-panel" role="dialog" aria-modal="false" aria-labelledby="chat-title" hidden>' +
      '<header class="chat-head">' +
        '<span class="chat-head__avatar" aria-hidden="true"><svg><use href="#i-logo"/></svg></span>' +
        '<div class="chat-head__text"><h2 id="chat-title">CS Assistant</h2><p><span class="chat-dot"></span>AI course advisor</p></div>' +
        '<button class="chat-icon" type="button" aria-label="Start a new chat" data-clear title="New chat">' + icon("i-refresh") + "</button>" +
        '<button class="chat-icon" type="button" aria-label="Close chat" data-close>' + icon("i-x") + "</button>" +
      "</header>" +
      '<div class="chat-context" hidden></div>' +
      '<div class="chat-log" role="log" aria-live="polite" aria-relevant="additions" tabindex="0"></div>' +
      '<form class="chat-form" novalidate>' +
        '<label class="sr-only" for="chat-input">Type your question</label>' +
        '<textarea id="chat-input" rows="1" maxlength="' + MAX + '" placeholder="Type your question…" dir="auto"></textarea>' +
        '<button class="chat-send" type="submit" aria-label="Send" disabled>' + icon("i-send") + "</button>" +
      "</form>" +
      '<p class="chat-foot"><span>AI assistant, answers may be imperfect. Confirm at ' + PHONE + '.</span><span class="chat-count" aria-hidden="true"></span></p>' +
    "</section>";
  document.body.appendChild(root);

  var panel = root.querySelector(".chat-panel");
  var log = root.querySelector(".chat-log");
  var form = root.querySelector(".chat-form");
  var input = root.querySelector("#chat-input");
  var sendBtn = root.querySelector(".chat-send");
  var launcher = root.querySelector(".chat-launcher");
  var teaser = root.querySelector(".chat-teaser");
  var contextBar = root.querySelector(".chat-context");
  var counter = root.querySelector(".chat-count");

  /* ---------- Rendering ---------- */
  function bubble(role, html, opts) {
    opts = opts || {};
    var el = document.createElement("div");
    el.className = "msg msg--" + role + (opts.cls ? " " + opts.cls : "");
    var text = opts.raw || "";
    el.innerHTML =
      (role === "bot" ? '<span class="msg__avatar" aria-hidden="true"><svg><use href="#i-logo"/></svg></span>' : "") +
      '<div class="msg__body"><div class="msg__bubble" dir="auto">' + html + "</div>" +
      (opts.meta ? '<div class="msg__meta">' + opts.meta + "</div>" : "") + "</div>";
    var b = el.querySelector(".msg__bubble");
    if (isRtl(text)) b.classList.add("is-rtl");
    var follow = role === "user" || nearBottom();
    log.appendChild(el);
    if (follow) scroll();
    return el;
  }

  /* Jump to the newest message without animating through the whole history */
  function scroll() {
    log.style.scrollBehavior = "auto";
    log.scrollTop = log.scrollHeight;
  }
  /* While streaming, follow the answer only if the reader hasn't scrolled up to read */
  function nearBottom() { return log.scrollHeight - log.scrollTop - log.clientHeight < 80; }

  function sourcesHtml(sources) {
    if (!sources || !sources.length) return "";
    return '<div class="msg__sources">' + sources.map(function (s) {
      return '<a class="src-chip" href="' + esc(s.url) + '">' + icon("i-arrow") + esc(s.title) + "</a>";
    }).join("") + "</div>";
  }

  function botMeta(i) {
    var m = state.messages[i];
    return '<span>' + time(m.ts) + "</span>" +
      '<button type="button" class="msg__act" data-copy="' + i + '">' + icon("i-copy") + "Copy</button>" +
      (i === state.messages.length - 1 ? '<button type="button" class="msg__act" data-regen>' + icon("i-refresh") + "Regenerate</button>" : "");
  }

  function renderAll() {
    log.classList.add("no-anim");          // rebuilding: don't replay every message's entry animation
    log.innerHTML = "";
    bubble("bot", window.csMarkdown.render(WELCOME), { raw: WELCOME, cls: "msg--welcome" });
    if (!state.messages.length) renderChips();
    state.messages.forEach(function (m, i) {
      if (m.role === "user") bubble("user", esc(m.content).replace(/\n/g, "<br>"), { raw: m.content, meta: "<span>" + time(m.ts) + "</span>" });
      else bubble("bot", window.csMarkdown.render(m.content) + sourcesHtml(m.sources), { raw: m.content, meta: botMeta(i), cls: m.error ? "msg--error" : "" });
    });
    if (location.protocol === "file:") {
      bubble("bot", "<p><strong>Preview mode:</strong> the assistant answers once the site runs on Netlify or with <code>npm run dev</code>. For now, WhatsApp us on <a href=\"" + WA + "\" target=\"_blank\" rel=\"noopener\">" + PHONE + "</a>.</p>", { cls: "msg--note" });
    }
    settle();
  }

  function settle() {
    scroll();
    requestAnimationFrame(function () { log.classList.remove("no-anim"); });
  }

  function renderChips() {
    var wrap = document.createElement("div");
    wrap.className = "chat-chips";
    var list = SUGGESTIONS.slice();
    if (state.course) {
      var t = courseTitle(state.course);
      if (t) list.unshift("Tell me about " + t);
    }
    wrap.innerHTML = list.map(function (s) { return '<button type="button" class="chat-chip">' + esc(s) + "</button>"; }).join("");
    log.appendChild(wrap);
  }

  function updateContext() {
    var t = state.course && courseTitle(state.course);
    contextBar.hidden = !t;
    if (t) contextBar.innerHTML = icon("i-award") + "<span>Asking about <strong>" + esc(t) + "</strong></span>" +
      '<button type="button" aria-label="Stop asking about this course" data-ctx-clear>' + icon("i-x") + "</button>";
  }

  /* ---------- Sending + streaming ---------- */
  function history() {
    return state.messages.filter(function (m) { return !m.error; }).slice(-6).map(function (m) { return { role: m.role === "bot" ? "assistant" : "user", content: m.content }; });
  }

  function typing() {
    var el = bubble("bot", '<span class="typing" aria-label="CS Assistant is typing"><i></i><i></i><i></i></span>', { cls: "msg--typing" });
    return el;
  }

  function send(text) {
    text = (text || "").trim();
    if (!text || state.busy) return;
    if (text.length > MAX) text = text.slice(0, MAX);

    var chips = log.querySelector(".chat-chips");
    if (chips) chips.remove();
    var hist = history();
    state.messages.push({ role: "user", content: text, ts: Date.now() });
    bubble("user", esc(text).replace(/\n/g, "<br>"), { raw: text, meta: "<span>" + time(Date.now()) + "</span>" });
    save();
    input.value = "";
    autosize();
    stream(text, hist);
  }

  function stream(text, hist) {
    state.busy = true;
    setSendState();
    var tip = typing();
    var botEl = null, bodyEl = null, full = "", sources = [], frame = null;

    function ensureBubble() {
      if (botEl) return;
      tip.remove();
      botEl = bubble("bot", "", { raw: "" });
      bodyEl = botEl.querySelector(".msg__bubble");
      bodyEl.classList.add("is-streaming");
    }

    function paint() {
      frame = null;
      var follow = nearBottom();
      bodyEl.innerHTML = window.csMarkdown.render(full) + '<span class="caret" aria-hidden="true"></span>';
      if (isRtl(full)) bodyEl.classList.add("is-rtl");
      if (follow) scroll();
    }

    function finish(errorText, retryable) {
      state.busy = false;
      setSendState();
      if (frame) cancelAnimationFrame(frame);
      tip.remove();
      if (errorText) {
        if (botEl) botEl.remove();
        var err = { role: "bot", content: errorText, ts: Date.now(), error: true, retry: retryable ? text : "" };
        state.messages.push(err);
        var i = state.messages.length - 1;
        bubble("bot", window.csMarkdown.render(errorText) +
          (retryable ? '<div class="msg__retry"><button type="button" class="btn btn--primary btn--sm" data-retry="' + i + '">' + icon("i-refresh") + "Try again</button></div>" : ""),
          { raw: errorText, cls: "msg--error" });
      } else {
        state.messages.push({ role: "bot", content: full, sources: sources, ts: Date.now() });
        var idx = state.messages.length - 1;
        var follow = nearBottom();
        // Only the newest answer offers "Regenerate"
        Array.prototype.forEach.call(log.querySelectorAll("[data-regen]"), function (b) { b.remove(); });
        bodyEl.classList.remove("is-streaming");
        bodyEl.innerHTML = window.csMarkdown.render(full) + sourcesHtml(sources);
        if (isRtl(full)) bodyEl.classList.add("is-rtl");
        var meta = document.createElement("div");
        meta.className = "msg__meta";
        meta.innerHTML = botMeta(idx);
        bodyEl.parentNode.appendChild(meta);
        if (follow) scroll();
      }
      save();
    }

    abortCtrl = new AbortController();
    fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history: hist, pageContext: state.course || undefined }),
      signal: abortCtrl.signal
    }).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          var msg = j.error || "The assistant couldn't answer right now.";
          finish(msg + (res.status === 429 ? "" : " You can also WhatsApp us on [" + PHONE + "](" + WA + ")."), res.status !== 400 && res.status !== 429);
        });
      }
      var reader = res.body.getReader();
      var dec = new TextDecoder();
      var buf = "";
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) { if (!full) finish("I didn't get an answer. Please try again, or WhatsApp us on [" + PHONE + "](" + WA + ").", true); else finish(); return; }
          buf += dec.decode(r.value, { stream: true });
          var events = buf.split("\n\n");
          buf = events.pop();
          events.forEach(function (raw) {
            var ev = (raw.match(/^event: (.+)$/m) || [])[1];
            var data = (raw.match(/^data: (.+)$/m) || [])[1];
            if (!ev || !data) return;
            var d; try { d = JSON.parse(data); } catch (e) { return; }
            if (ev === "sources") sources = d.sources || [];
            else if (ev === "token") { ensureBubble(); full += d.t; if (!frame) frame = requestAnimationFrame(paint); }
            else if (ev === "error") { full = ""; reader.cancel(); finish(d.error, true); throw "stop"; }
          });
          return pump();
        });
      }
      return pump();
    }).catch(function (err) {
      if (err === "stop") return;
      if (err && err.name === "AbortError") { finish("Stopped.", false); return; }
      var offline = !navigator.onLine;
      finish(offline
        ? "You seem to be offline. Check your connection and try again."
        : "I couldn't reach the assistant. Please try again, or WhatsApp us on [" + PHONE + "](" + WA + ").", true);
    });
  }

  /* ---------- Input ---------- */
  function autosize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 140) + "px";
    var n = input.value.length;
    counter.textContent = n > MAX * 0.8 ? n + "/" + MAX : "";
    setSendState();
    input.classList.toggle("is-rtl", isRtl(input.value));
  }

  function setSendState() {
    sendBtn.disabled = state.busy || !input.value.trim();
    input.setAttribute("aria-busy", String(state.busy));
  }

  input.addEventListener("input", autosize);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); }
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });

  /* ---------- Open / close ---------- */
  function open(opts) {
    opts = opts || {};
    if (opts.course !== undefined && opts.course) state.course = opts.course;
    updateContext();
    if (!state.open) {
      lastFocus = document.activeElement;
      state.open = true;
      panel.hidden = false;
      requestAnimationFrame(function () { root.classList.add("is-open"); });
      launcher.setAttribute("aria-expanded", "true");
      teaser.hidden = true;
      try { sessionStorage.setItem("cs-teaser", "1"); } catch (e) {}
      if (window.matchMedia("(max-width: 640px)").matches) document.body.classList.add("chat-lock");
      renderAll();
    }
    if (opts.prompt) { input.value = opts.prompt; autosize(); }
    setTimeout(function () { input.focus(); scroll(); }, 60);
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    root.classList.remove("is-open");
    launcher.setAttribute("aria-expanded", "false");
    document.body.classList.remove("chat-lock");
    setTimeout(function () { if (!state.open) panel.hidden = true; }, 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus(); else launcher.focus();
  }

  window.csOpenChat = open;

  root.addEventListener("click", function (e) {
    var t = e.target;
    if (t.closest("[data-open]")) { state.open ? close() : open(); return; }
    if (t.closest("[data-close]")) { close(); return; }
    if (t.closest("[data-teaser-close]")) { teaser.hidden = true; try { sessionStorage.setItem("cs-teaser", "1"); } catch (er) {} return; }
    if (t.closest("[data-clear]")) {
      if (abortCtrl && state.busy) abortCtrl.abort();
      state.messages = []; save(); renderAll(); input.focus(); return;
    }
    if (t.closest("[data-ctx-clear]")) { state.course = ""; updateContext(); return; }
    var chip = t.closest(".chat-chip");
    if (chip) { send(chip.textContent); return; }
    var copy = t.closest("[data-copy]");
    if (copy) {
      var m = state.messages[+copy.getAttribute("data-copy")];
      if (m && navigator.clipboard) navigator.clipboard.writeText(m.content).then(function () {
        copy.innerHTML = icon("i-check") + "Copied";
        setTimeout(function () { copy.innerHTML = icon("i-copy") + "Copy"; }, 1500);
      }).catch(function () {});
      return;
    }
    if (t.closest("[data-regen]")) {
      if (state.busy) return;
      var last = state.messages[state.messages.length - 1];
      if (last && last.role === "bot") state.messages.pop();
      var u = state.messages[state.messages.length - 1];
      if (!u || u.role !== "user") return;
      state.messages.pop();
      var hist = history();
      state.messages.push(u);
      renderAll();
      stream(u.content, hist);
      return;
    }
    var retry = t.closest("[data-retry]");
    if (retry) {
      var idx = +retry.getAttribute("data-retry");
      var em = state.messages[idx];
      if (!em || !em.retry) return;
      state.messages.splice(idx, 1);
      var userMsg = state.messages[state.messages.length - 1];
      if (userMsg && userMsg.role === "user") state.messages.pop();
      var h2 = history();
      state.messages.push({ role: "user", content: em.retry, ts: Date.now() });
      renderAll();
      stream(em.retry, h2);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && state.open) close();
  });

  /* ---------- Teaser once per session ---------- */
  var teaserSeen = false;
  try { teaserSeen = !!sessionStorage.getItem("cs-teaser"); } catch (e) {}
  if (!teaserSeen) setTimeout(function () { if (!state.open) teaser.hidden = false; }, 4500);

  restore();
})();
