/* ==========================================================================
   Admissions / About / Contact page helpers
   - fills the course <select> from site data, pre-selects ?course=ccna
   - shows a live summary (fee, next batch) of the chosen course
   - renders the trainers grid and stats from site data
   ========================================================================== */
(function () {
  "use strict";

  var CS = window.CS;
  var data;
  try { data = CS.data(); } catch (e) { return; } // static fallback content stays visible

  /* ---------- Course select (admissions + contact) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll("select[data-course-select]"), function (sel) {
    var groups = [["paid", "Certification courses"], ["free", "Free courses"], ["government", "Government-sponsored"]];
    var html = '<option value="">' + (sel.getAttribute("data-placeholder") || "Choose a course") + "</option>";
    groups.forEach(function (g) {
      var list = data.courses.filter(function (c) { return c.type === g[0]; })
        .sort(function (a, b) { return a.popular - b.popular; });
      if (!list.length) return;
      html += '<optgroup label="' + g[1] + '">' + list.map(function (c) {
        return '<option value="' + c.id + '">' + CS.esc(c.title) + (c.fee.amount ? "" : " (free)") + "</option>";
      }).join("") + "</optgroup>";
    });
    if (sel.hasAttribute("data-allow-other")) html += '<option value="not-sure">Not sure yet, please advise me</option>';
    sel.innerHTML = html;

    var pre = new URLSearchParams(location.search).get("course");
    if (pre && CS.courseById(pre)) sel.value = pre;
  });

  /* ---------- Live summary of the chosen course ---------- */
  var summary = document.querySelector("[data-course-summary]");
  var courseSel = document.querySelector("#adm-course");
  function renderSummary() {
    if (!summary || !courseSel) return;
    var c = CS.courseById(courseSel.value);
    if (!c) {
      summary.innerHTML = '<p class="summary__empty">' + CS.icon("i-sparkles") + "Pick a course to see its fee and next batch here. Not sure which one? Choose “Not sure yet” and we'll call you.</p>";
      return;
    }
    var b = CS.batchesFor(c.id)[0];
    var total = c.fee.amount ? CS.money(c.fee.amount + data.institute.registrationFee) : "Free";
    summary.innerHTML =
      '<div class="summary__top">' + CS.trackPill(c) + CS.statusBadge(CS.effectiveStatus(c)) + "</div>" +
      "<h3>" + CS.esc(c.title) + "</h3>" +
      '<dl class="summary__list">' +
        "<div><dt>Duration</dt><dd>" + CS.esc(c.duration) + "</dd></div>" +
        "<div><dt>Next batch</dt><dd>" + (b ? CS.date(b.start) + " (" + CS.esc(b.days) + ")" : "To be announced") + "</dd></div>" +
        "<div><dt>Course fee</dt><dd>" + CS.money(c.fee.amount) + "</dd></div>" +
        (c.fee.amount ? "<div><dt>Registration</dt><dd>" + CS.money(data.institute.registrationFee) + "</dd></div>" : "") +
        '<div class="summary__total"><dt>Total to start</dt><dd>' + total + "</dd></div>" +
      "</dl>" +
      '<a class="link-arrow" href="course.html?id=' + c.id + '">Course details ' + CS.icon("i-arrow") + "</a>";
  }
  if (courseSel) { courseSel.addEventListener("change", renderSummary); renderSummary(); }

  /* ---------- Trainers grid (about) ---------- */
  var tMount = document.querySelector("[data-trainers]");
  if (tMount) {
    tMount.innerHTML = data.trainers.map(function (t, i) {
      var css = CS.track(t.track).css;
      return '<article class="trainer spotlight" style="--i:' + i + '" data-reveal>' +
        '<div class="trainer__avatar"><span>' + t.initials + "</span></div>" +
        "<h3>" + CS.esc(t.name) + '</h3><p class="trainer__role">' + CS.esc(t.role) + "</p>" +
        '<div class="trainer__certs">' + t.certs.map(function (c) { return '<span class="pill pill--track pill--' + css + '">' + CS.esc(c) + "</span>"; }).join("") + "</div></article>";
    }).join("");
  }
})();
