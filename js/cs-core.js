/* ==========================================================================
   CS Technologies — cs-core.js
   Shared helpers used by the courses, course detail and schedule pages:
   data access, formatting, the ONE reusable course card renderer and the
   loading / empty / error state renderers.
   Exposes window.CS.
   ========================================================================== */
(function () {
  "use strict";

  var TRACKS = {
    "Networking": { key: "networking", css: "network", icon: "i-network" },
    "Cyber Security": { key: "security", css: "security", icon: "i-shield" },
    "Cloud Computing": { key: "cloud", css: "cloud", icon: "i-cloud" },
    "General": { key: "general", css: "general", icon: "i-sparkles" }
  };

  var TYPE_LABEL = { paid: "Certification", free: "Free", government: "Government-sponsored" };
  var STATUS_LABEL = { open: "Open", upcoming: "Upcoming", closed: "Closed", filling: "Filling fast" };
  var STATUS_CSS = { open: "open", upcoming: "upcoming", closed: "closed", filling: "hot" };

  /* ---------- Data ---------- */
  function data() {
    if (!window.CS_DATA || !Array.isArray(window.CS_DATA.courses)) {
      throw new Error("Course data did not load (data/site-data.js).");
    }
    return window.CS_DATA;
  }

  function courses() { return data().courses.slice(); }
  function courseById(id) { return data().courses.filter(function (c) { return c.id === id; })[0] || null; }
  function batchesFor(id) {
    return data().batches.filter(function (b) { return b.courseId === id; })
      .sort(function (a, b) { return a.start.localeCompare(b.start); });
  }

  /* ---------- Formatting ---------- */
  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function money(amount, currency) {
    if (!amount) return "Free";
    return (currency || "PKR") + " " + Number(amount).toLocaleString("en-US");
  }

  function date(iso) {
    var d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function track(name) { return TRACKS[name] || TRACKS.General; }
  function icon(id, cls) { return '<svg class="' + (cls || "") + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; }

  /* A course shows "Filling fast" when one of its batches is filling */
  function effectiveStatus(course) {
    var filling = batchesFor(course.id).some(function (b) { return b.status === "filling"; });
    return filling ? "filling" : course.status;
  }

  function statusBadge(status) {
    return '<span class="status status--' + STATUS_CSS[status] + '">' + STATUS_LABEL[status] + "</span>";
  }

  function trackPill(course) {
    var t = track(course.track);
    return '<span class="pill pill--track pill--' + t.css + '">' + esc(course.track) + "</span>";
  }

  /* ---------- The reusable course card ---------- */
  function courseCard(course, i) {
    var t = track(course.track);
    var meta = '<span>' + icon("i-clock") + esc(course.duration) + "</span>";
    if (course.trainer) meta += '<span>' + icon("i-user") + esc(course.trainer) + "</span>";
    else meta += '<span>' + icon("i-play") + esc(course.mode) + "</span>";

    var typeTag = course.type !== "government" ? "" :
      '<span class="pill pill--type pill--' + course.type + '">' + TYPE_LABEL[course.type] + "</span>";

    return (
      '<article class="course-card course-card--' + t.css + ' spotlight" style="--i:' + (i || 0) + '">' +
        '<div class="course-card__top">' + trackPill(course) + statusBadge(effectiveStatus(course)) + "</div>" +
        "<h3>" + esc(course.title) + "</h3>" +
        '<div class="course-card__meta">' + meta + "</div>" +
        '<p class="course-card__desc">' + esc(course.short) + "</p>" +
        '<div class="course-card__foot">' +
          '<span class="course-card__fee">' + money(course.fee.amount, course.fee.currency) + "</span>" +
          typeTag +
          '<a class="link-arrow stretched" href="course.html?id=' + encodeURIComponent(course.id) + '" aria-label="Details: ' + esc(course.title) + '">Details ' + icon("i-arrow") + "</a>" +
        "</div>" +
      "</article>"
    );
  }

  /* ---------- States ---------- */
  function skeletonCards(n) {
    var out = "";
    for (var i = 0; i < (n || 6); i++) {
      out += '<div class="course-card skeleton-card" aria-hidden="true"><span class="sk sk--pill"></span><span class="sk sk--title"></span><span class="sk sk--line"></span><span class="sk sk--line sk--short"></span><span class="sk sk--foot"></span></div>';
    }
    return out;
  }

  function stateBlock(kind, title, text, actionsHtml, iconId) {
    return (
      '<div class="state state--' + kind + '" role="' + (kind === "error" ? "alert" : "status") + '">' +
        '<span class="state__icon">' + icon(iconId || (kind === "error" ? "i-x" : "i-search")) + "</span>" +
        "<h3>" + esc(title) + "</h3>" +
        "<p>" + esc(text) + "</p>" +
        (actionsHtml ? '<div class="state__actions">' + actionsHtml + "</div>" : "") +
      "</div>"
    );
  }

  window.CS = {
    data: data,
    courses: courses,
    courseById: courseById,
    batchesFor: batchesFor,
    esc: esc,
    money: money,
    date: date,
    track: track,
    icon: icon,
    TRACKS: TRACKS,
    TYPE_LABEL: TYPE_LABEL,
    STATUS_LABEL: STATUS_LABEL,
    effectiveStatus: effectiveStatus,
    statusBadge: statusBadge,
    trackPill: trackPill,
    courseCard: courseCard,
    skeletonCards: skeletonCards,
    stateBlock: stateBlock
  };
})();
