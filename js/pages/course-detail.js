/* ==========================================================================
   Course detail page (course.html?id=ccna)
   ========================================================================== */
(function () {
  "use strict";

  var CS = window.CS;
  var mount = document.querySelector("[data-course]");
  var heroMount = document.querySelector("[data-course-hero]");
  var id = new URLSearchParams(window.location.search).get("id");

  function notFound(msg) {
    heroMount.innerHTML =
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="courses.html">Courses</a></nav>' +
      '<h1 class="page-hero__title">Course not found</h1>';
    mount.innerHTML = CS.stateBlock("empty", "We couldn't find that course",
      msg || "The link may be out of date or the course may have been renamed. Browse all courses to find what you're looking for.",
      '<a class="btn btn--primary" href="courses.html">Browse all courses</a>', "i-search");
    document.title = "Course not found | CS Technologies";
  }

  var course;
  try { course = id ? CS.courseById(id) : null; }
  catch (err) {
    notFound("The course list file didn't load. Refresh the page; if it keeps happening, call us on 051 2348287.");
    return;
  }
  if (!course) { notFound(); return; }

  var data = CS.data();
  var inst = data.institute;
  var t = CS.track(course.track);
  var batches = CS.batchesFor(course.id);
  var status = CS.effectiveStatus(course);
  var isFree = !course.fee.amount;
  var trainer = data.trainers.filter(function (tr) { return tr.name === course.trainer; })[0];

  document.title = course.title + " | CS Technologies";
  var desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute("content", course.short);

  /* ---------- Hero ---------- */
  heroMount.innerHTML =
    '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="courses.html">Courses</a><span>/</span><span aria-current="page">' + CS.esc(course.title) + "</span></nav>" +
    '<div class="page-hero__badges">' + CS.trackPill(course) +
      '<span class="pill pill--glass">' + CS.esc(course.level) + "</span>" +
      (course.type !== "paid" ? '<span class="pill pill--glass">' + CS.TYPE_LABEL[course.type] + "</span>" : "") +
      CS.statusBadge(status) + "</div>" +
    '<h1 class="page-hero__title">' + CS.esc(course.title) + "</h1>" +
    '<p class="page-hero__lead">' + CS.esc(course.short) + "</p>";

  /* ---------- Key facts ---------- */
  var nextBatch = batches[0];
  var facts = [
    ["i-clock", "Duration", course.duration],
    ["i-award", "Fee", CS.money(course.fee.amount, course.fee.currency)],
    ["i-play", "Mode", course.mode],
    ["i-user", "Trainer", course.trainer || "CS Technologies team"],
    ["i-calendar", "Next batch", nextBatch ? CS.date(nextBatch.start) : "To be announced"],
    ["i-badge", "Exam", course.exam || "CS Technologies certificate"]
  ];
  var factsHtml = facts.map(function (f) {
    return '<div class="fact"><span class="fact__icon">' + CS.icon(f[0]) + '</span><span><small>' + f[1] + "</small><strong>" + CS.esc(f[2]) + "</strong></span></div>";
  }).join("");

  var learn = (course.highlights || []).map(function (h) {
    return "<li>" + CS.icon("i-check", "tick") + CS.esc(h) + "</li>";
  }).join("");

  var outlineHtml = course.outline && course.outline.length
    ? '<section class="detail-block"><h2>Course outline</h2><ol class="outline">' + course.outline.map(function (m, i) {
        return '<li><span class="outline__num" aria-hidden="true">' + (i + 1) + '</span><div><strong>' + CS.esc(m.module) + "</strong>" + (m.topics ? "<p>" + CS.esc(m.topics) + "</p>" : "") + "</div></li>";
      }).join("") + "</ol></section>"
    : "";

  var batchHtml = batches.length ? batches.map(function (b) {
    return '<li class="batch-row"><span><strong>' + CS.date(b.start) + "</strong><small>" + CS.esc(b.days) + ", " + CS.esc(b.time) + "</small></span>" + CS.statusBadge(b.status) + "</li>";
  }).join("") : '<li class="batch-row batch-row--empty">No batch scheduled yet. Register your interest and we\'ll tell you first when dates are set.</li>';

  /* ---------- Fee box ---------- */
  var feeRows = isFree
    ? '<div class="fee-row fee-row--total"><span>Course fee</span><strong>Free</strong></div>'
    : '<div class="fee-row"><span>Course fee</span><strong>' + CS.money(course.fee.amount) + "</strong></div>" +
      '<div class="fee-row"><span>Registration (one-time)</span><strong>' + CS.money(inst.registrationFee) + "</strong></div>" +
      '<div class="fee-row fee-row--total"><span>Total to start</span><strong>' + CS.money(course.fee.amount + inst.registrationFee) + "</strong></div>";
  var feeNote = course.fee.note ? '<p class="fee-note">' + CS.esc(course.fee.note) + ". We guide you through buying and booking the exam.</p>" : "";

  var trainerHtml = trainer ?
    '<section class="detail-block"><h2>Your trainer</h2><div class="trainer-row"><div class="trainer__avatar trainer__avatar--sm"><span>' + trainer.initials + "</span></div><div><h3>" + CS.esc(trainer.name) + "</h3><p class=\"muted\">" + CS.esc(trainer.role) + '</p><div class="trainer__certs trainer__certs--left">' +
    trainer.certs.map(function (c) { return '<span class="pill pill--track pill--' + t.css + '">' + CS.esc(c) + "</span>"; }).join("") + "</div></div></div></section>" : "";

  /* ---------- Related ---------- */
  var related = CS.courses().filter(function (c) { return c.id !== course.id && c.track === course.track; })
    .sort(function (a, b) { return a.popular - b.popular; }).slice(0, 3);
  if (related.length < 3) {
    related = related.concat(CS.courses().filter(function (c) { return c.id !== course.id && related.indexOf(c) === -1 && c.type === "paid"; })
      .sort(function (a, b) { return a.popular - b.popular; }).slice(0, 3 - related.length));
  }

  mount.innerHTML =
    '<div class="detail-grid">' +
      '<div class="detail-main">' +
        '<div class="facts">' + factsHtml + "</div>" +
        '<section class="detail-block"><h2>Overview</h2><p>' + CS.esc(course.description) + "</p></section>" +
        '<section class="detail-block"><h2>What you\'ll learn</h2><ul class="learn-list">' + learn + "</ul></section>" +
        outlineHtml +
        '<section class="detail-block"><h2>Who can join</h2><p>' + CS.esc(course.eligibility) + "</p></section>" +
        '<section class="detail-block"><h2>Upcoming batches</h2><ul class="batch-list">' + batchHtml + "</ul></section>" +
        trainerHtml +
      "</div>" +
      '<aside class="detail-aside">' +
        '<div class="fee-box">' +
          "<h2>Fees</h2>" + feeRows + feeNote +
          '<a class="btn btn--primary btn--block" href="' + CS.esc(course.registration.url) + '">' + (isFree ? "Register free" : "Apply now") + "</a>" +
          '<button class="btn btn--ghost btn--block" type="button" data-chat-open data-chat-course="' + CS.esc(course.id) + '">' + CS.icon("i-sparkles") + " Ask AI about this course</button>" +
          '<p class="fee-help">' + CS.esc(course.registration.details) + "</p>" +
          '<a class="fee-wa" href="' + inst.whatsapp + '?text=' + encodeURIComponent("Hi, I'd like to know more about " + course.title) + '" target="_blank" rel="noopener">' + CS.icon("i-whatsapp") + " Questions? WhatsApp " + inst.whatsappDisplay + "</a>" +
        "</div>" +
      "</aside>" +
    "</div>" +
    '<section class="related"><div class="section-head"><h2 class="section-title">Related courses</h2></div><div class="course-grid">' + related.map(CS.courseCard).join("") + "</div></section>";

  /* ---------- JSON-LD Course schema for search engines ---------- */
  var ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Course",
    "name": course.title,
    "description": course.description,
    "provider": { "@type": "EducationalOrganization", "name": "CS Technologies" },
    "offers": { "@type": "Offer", "price": course.fee.amount, "priceCurrency": course.fee.currency, "category": isFree ? "Free" : "Paid" }
  });
  document.head.appendChild(ld);
})();
