/* ==========================================================================
   Courses page: tabs + filters + search + sort, all synced to the URL
   so a filtered view can be shared (courses.html?type=free&track=cloud).
   ========================================================================== */
(function () {
  "use strict";

  var CS = window.CS;
  var grid = document.querySelector("[data-grid]");
  var countEl = document.querySelector("[data-count]");
  var chipsEl = document.querySelector("[data-chips]");
  var searchEl = document.querySelector("#course-q");
  var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-tab]"));
  var selects = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var filterToggle = document.querySelector("[data-filter-toggle]");
  var filterPanel = document.querySelector("[data-filter-panel]");

  var DEFAULTS = { type: "all", track: "", level: "", status: "", mode: "", fee: "", sort: "popular", q: "" };
  var state = {};
  var LABELS = {
    track: { networking: "Networking", security: "Cyber Security", cloud: "Cloud Computing", general: "General" },
    level: { Beginner: "Beginner", Intermediate: "Intermediate", Advanced: "Advanced" },
    status: { open: "Open", upcoming: "Upcoming", closed: "Closed" },
    mode: { online: "Online", campus: "On-campus" },
    fee: { free: "Free", lt40: "Under PKR 40,000", "40to55": "PKR 40,000 to 55,000", gt55: "Over PKR 55,000" }
  };

  /* ---------- URL <-> state ---------- */
  function readUrl() {
    var p = new URLSearchParams(window.location.search);
    state = {};
    Object.keys(DEFAULTS).forEach(function (k) { state[k] = p.get(k) || DEFAULTS[k]; });
    if (["all", "paid", "free", "government"].indexOf(state.type) === -1) state.type = "all";
  }

  function writeUrl() {
    var p = new URLSearchParams();
    Object.keys(DEFAULTS).forEach(function (k) { if (state[k] && state[k] !== DEFAULTS[k]) p.set(k, state[k]); });
    var qs = p.toString();
    history.replaceState(null, "", qs ? "?" + qs : window.location.pathname);
  }

  /* ---------- Filtering ---------- */
  function nextStart(course) {
    var b = CS.batchesFor(course.id)[0];
    return b ? b.start : "9999-12-31";
  }

  function matches(c) {
    if (state.type !== "all" && c.type !== state.type) return false;
    if (state.track && CS.track(c.track).key !== state.track) return false;
    if (state.level && c.level !== state.level) return false;
    if (state.status && c.status !== state.status) return false;
    if (state.mode === "online" && c.mode.indexOf("Online") === -1) return false;
    if (state.mode === "campus" && c.mode.indexOf("On-campus") === -1) return false;
    var fee = c.fee.amount;
    if (state.fee === "free" && fee !== 0) return false;
    if (state.fee === "lt40" && !(fee > 0 && fee < 40000)) return false;
    if (state.fee === "40to55" && !(fee >= 40000 && fee <= 55000)) return false;
    if (state.fee === "gt55" && !(fee > 55000)) return false;
    if (state.q) {
      var hay = [c.title, c.short, c.description, c.track, c.trainer, c.exam, c.level, (c.highlights || []).join(" ")].join(" ").toLowerCase();
      var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.every(function (w) { return hay.indexOf(w) !== -1 || hay.replace(/-/g, "").indexOf(w.replace(/-/g, "")) !== -1; })) return false;
    }
    return true;
  }

  function sorted(list) {
    var by = {
      popular: function (a, b) { return a.popular - b.popular; },
      "fee-asc": function (a, b) { return a.fee.amount - b.fee.amount; },
      "fee-desc": function (a, b) { return b.fee.amount - a.fee.amount; },
      duration: function (a, b) { return a.weeks - b.weeks; },
      soon: function (a, b) { return nextStart(a).localeCompare(nextStart(b)) || a.popular - b.popular; }
    };
    return list.sort(by[state.sort] || by.popular);
  }

  /* ---------- Rendering ---------- */
  function renderTabs(all) {
    tabs.forEach(function (t) {
      var type = t.getAttribute("data-tab");
      var n = type === "all" ? all.length : all.filter(function (c) { return c.type === type; }).length;
      t.querySelector("[data-tab-count]").textContent = n;
      var on = type === state.type;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
  }

  function renderChips() {
    var keys = ["track", "level", "status", "mode", "fee"];
    var html = "";
    keys.forEach(function (k) {
      if (state[k]) {
        html += '<button class="chip" type="button" data-clear="' + k + '">' + CS.esc(LABELS[k][state[k]] || state[k]) +
          ' <span aria-hidden="true">×</span><span class="sr-only">Remove filter</span></button>';
      }
    });
    if (state.q) {
      html += '<button class="chip" type="button" data-clear="q">“' + CS.esc(state.q) + '” <span aria-hidden="true">×</span><span class="sr-only">Clear search</span></button>';
    }
    if (html) html += '<button class="chip chip--clear" type="button" data-clear="all">Clear all</button>';
    chipsEl.innerHTML = html;
  }

  function render() {
    var all;
    try { all = CS.courses(); }
    catch (err) {
      grid.innerHTML = CS.stateBlock("error", "Courses couldn't load",
        "The course list file didn't load. Refresh the page; if it keeps happening, call us on 051 2348287.",
        '<button class="btn btn--primary" type="button" onclick="location.reload()">Try again</button>');
      countEl.textContent = "";
      return;
    }

    renderTabs(all);
    renderChips();
    selects.forEach(function (s) { s.value = state[s.getAttribute("data-filter")]; });
    if (searchEl && document.activeElement !== searchEl) searchEl.value = state.q;

    var list = sorted(all.filter(matches));
    countEl.textContent = list.length === 1 ? "1 course" : list.length + " courses";

    if (list.length) {
      grid.innerHTML = list.map(CS.courseCard).join("");
      replay(grid);
      return;
    }

    var onlyType = !state.track && !state.level && !state.status && !state.mode && !state.fee && !state.q;
    if (state.type === "government" && onlyType) {
      grid.innerHTML = CS.stateBlock("empty", "No government-sponsored programmes right now",
        "When a sponsored programme opens, it will be listed here with eligibility and how to apply. Want a WhatsApp message when it does?",
        '<a class="btn btn--primary" href="https://wa.me/923015468049?text=Please%20notify%20me%20about%20government-sponsored%20courses" target="_blank" rel="noopener">' + CS.icon("i-bell") + ' Notify me on WhatsApp</a>' +
        '<button class="btn btn--ghost" type="button" data-set-type="free">See free courses</button>', "i-landmark");
    } else {
      grid.innerHTML = CS.stateBlock("empty", "No courses match these filters",
        "Try removing a filter or searching for a different word, like CCNA, Azure or hacking.",
        '<button class="btn btn--primary" type="button" data-clear="all">Clear filters</button>');
    }
    replay(grid);
  }

  /* Restart the card entry animation after the list changes */
  function replay(el) {
    el.classList.remove("is-swapping");
    void el.offsetWidth; // reflow so the animation runs again
    el.classList.add("is-swapping");
  }

  function update(patch) {
    Object.keys(patch).forEach(function (k) { state[k] = patch[k]; });
    writeUrl();
    render();
  }

  /* ---------- Events ---------- */
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { update({ type: t.getAttribute("data-tab") }); });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
      next.focus();
      next.click();
    });
  });

  selects.forEach(function (s) {
    s.addEventListener("change", function () {
      var patch = {};
      patch[s.getAttribute("data-filter")] = s.value;
      update(patch);
    });
  });

  var debounce;
  if (searchEl) {
    searchEl.addEventListener("input", function () {
      clearTimeout(debounce);
      debounce = setTimeout(function () { update({ q: searchEl.value.trim() }); }, 250);
    });
    searchEl.form.addEventListener("submit", function (e) { e.preventDefault(); update({ q: searchEl.value.trim() }); });
  }

  document.addEventListener("click", function (e) {
    var clear = e.target.closest("[data-clear]");
    if (clear) {
      var k = clear.getAttribute("data-clear");
      if (k === "all") update({ track: "", level: "", status: "", mode: "", fee: "", q: "" });
      else { var p = {}; p[k] = ""; update(p); }
      return;
    }
    var setType = e.target.closest("[data-set-type]");
    if (setType) update({ type: setType.getAttribute("data-set-type") });
  });

  if (filterToggle && filterPanel) {
    filterToggle.addEventListener("click", function () {
      var open = filterPanel.classList.toggle("is-open");
      filterToggle.setAttribute("aria-expanded", String(open));
    });
  }

  /* ---------- Boot: skeletons first, then real cards on the next frame ---------- */
  readUrl();
  grid.innerHTML = CS.skeletonCards(6);
  window.requestAnimationFrame(function () { setTimeout(render, 120); });
})();
