/* ==========================================================================
   Schedule page: full batch timetable, filter by course and weekday/weekend
   ========================================================================== */
(function () {
  "use strict";

  var CS = window.CS;
  var body = document.querySelector("[data-schedule]");
  var courseSel = document.querySelector("#sched-course");
  var kindBtns = Array.prototype.slice.call(document.querySelectorAll("[data-kind]"));
  var state = { course: "", kind: "all" };
  var data;

  try { data = CS.data(); }
  catch (err) {
    body.innerHTML = '<tr><td colspan="4">' + CS.stateBlock("error", "The timetable couldn't load",
      "Refresh the page; if it keeps happening, call us on 051 2348287.",
      '<button class="btn btn--primary" type="button" onclick="location.reload()">Try again</button>') + "</td></tr>";
    return;
  }

  // Course options: only courses that have batches
  var ids = [];
  data.batches.forEach(function (b) { if (ids.indexOf(b.courseId) === -1) ids.push(b.courseId); });
  courseSel.innerHTML = '<option value="">All courses</option>' + ids.map(function (id) {
    var c = CS.courseById(id);
    return '<option value="' + id + '">' + CS.esc(c ? c.title : id) + "</option>";
  }).join("");

  function render() {
    var rows = data.batches.filter(function (b) {
      return (!state.course || b.courseId === state.course) && (state.kind === "all" || b.kind === state.kind);
    }).sort(function (a, b) { return a.start.localeCompare(b.start); });

    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="4">' + CS.stateBlock("empty", "No batches match",
        "Try another course or switch between weekday and weekend. New batches are added every month.",
        '<button class="btn btn--primary" type="button" data-reset>Show all batches</button>') + "</td></tr>";
      return;
    }

    body.innerHTML = rows.map(function (b) {
      var c = CS.courseById(b.courseId);
      return "<tr>" +
        '<td class="batches__course"><a href="course.html?id=' + b.courseId + '">' + CS.esc(b.label) + '</a><span class="batches__time">' + CS.esc(b.days) + ", " + CS.esc(b.time) + "</span></td>" +
        '<td class="batches__date">' + CS.date(b.start) + '<span class="batches__time">' + (b.kind === "weekend" ? "Weekend" : "Weekday evening") + "</span></td>" +
        "<td>" + CS.statusBadge(b.status) + (c ? '<span class="batches__time">' + CS.money(c.fee.amount) + "</span>" : "") + "</td>" +
        '<td><a class="btn btn--ghost btn--sm" href="admissions.html?course=' + b.courseId + '">Reserve a seat</a></td>' +
      "</tr>";
    }).join("");
    body.classList.remove("is-swapping");
    void body.offsetWidth;
    body.classList.add("is-swapping");
  }

  courseSel.addEventListener("change", function () { state.course = courseSel.value; render(); });
  kindBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.kind = btn.getAttribute("data-kind");
      kindBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      render();
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-reset]")) return;
    state = { course: "", kind: "all" };
    courseSel.value = "";
    kindBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-kind") === "all")); });
    render();
  });

  render();
})();
