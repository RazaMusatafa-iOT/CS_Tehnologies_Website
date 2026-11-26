/* ==========================================================================
   Home page: fills the course counts, track lists, featured courses,
   upcoming batches and free courses from data/site-data.js, so a change in
   the data file shows here too. The HTML already holds a copy of this
   content, which stays visible if the data file fails to load.
   ========================================================================== */
(function () {
  "use strict";

  var CS = window.CS;
  var data;
  try { data = CS.data(); } catch (e) { return; } // keep the static HTML

  var courses = data.courses;
  var byType = function (t) { return courses.filter(function (c) { return c.type === t; }); };
  var byPopular = function (a, b) { return a.popular - b.popular; };
  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  /* ---------- Next batch in the hero label ---------- */
  var batches = data.batches.slice().sort(function (a, b) { return a.start.localeCompare(b.start); });
  var nextEl = $('[data-home="next-batch"]');
  if (nextEl) {
    nextEl.textContent = batches.length
      ? "Next " + batches[0].label + " batch starts " + CS.date(batches[0].start)
      : "New batches every month";
  }

  /* ---------- Category counts ---------- */
  $$("[data-count-type]").forEach(function (el) {
    el.textContent = byType(el.getAttribute("data-count-type")).length;
  });
  var allLink = $('[data-home="all-link"]');
  if (allLink) allLink.firstChild.textContent = "See all " + courses.length + " courses ";

  /* ---------- Training track lists (paid courses per track) ---------- */
  $$("[data-track-list]").forEach(function (ul) {
    var track = ul.getAttribute("data-track-list");
    var list = byType("paid").filter(function (c) { return c.track === track; }).sort(byPopular);
    ul.innerHTML = list.map(function (c) {
      var weeks = c.weeks ? c.weeks + " wks" : CS.esc(c.duration);
      return '<li><a href="course.html?id=' + encodeURIComponent(c.id) + '">' + CS.esc(c.title) + "</a><span>" + weeks + "</span></li>";
    }).join("");
    var pill = $('[data-track-count="' + track + '"]');
    if (pill) pill.textContent = list.length + (list.length === 1 ? " course" : " courses");
  });

  /* ---------- Featured: the three most popular paid courses ---------- */
  var featured = $('[data-home="featured"]');
  if (featured) featured.innerHTML = byType("paid").sort(byPopular).slice(0, 3).map(CS.courseCard).join("");

  /* ---------- Upcoming batches ---------- */
  var tbody = $('[data-home="batches"]');
  if (tbody) {
    tbody.innerHTML = batches.length ? batches.slice(0, 5).map(function (b) {
      return "<tr>" +
        '<td class="batches__course">' + CS.esc(b.label) + '<span class="batches__time">' + CS.esc(b.days) + ", " + CS.esc(b.time) + "</span></td>" +
        '<td class="batches__date">' + CS.date(b.start) + "</td>" +
        "<td>" + CS.statusBadge(b.status) + "</td>" +
        '<td><a class="btn btn--ghost btn--sm" href="admissions.html?course=' + encodeURIComponent(b.courseId) + '">Reserve a seat</a></td>' +
      "</tr>";
    }).join("") : '<tr><td colspan="4">New batches are announced every month. <a class="link-arrow" href="contact.html">Ask us about dates</a></td></tr>';
  }

  /* ---------- Free courses ---------- */
  var free = $('[data-home="free"]');
  if (free) {
    free.innerHTML = byType("free").sort(byPopular).map(function (c, i) {
      return '<a class="free-card" href="course.html?id=' + encodeURIComponent(c.id) + '" style="--i:' + i + '">' +
        '<span class="free-card__tag">Free</span>' +
        "<h3>" + CS.esc(c.title) + "</h3>" +
        "<p>" + CS.esc(c.duration) + ", " + CS.esc(c.mode.toLowerCase()) + "</p></a>";
    }).join("");
  }
})();
