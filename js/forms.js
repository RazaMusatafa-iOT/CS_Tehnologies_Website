/* ==========================================================================
   CS Technologies — forms.js
   Shared behaviour for every <form data-cs-form>:
   - inline validation with clear messages (aria-invalid + aria-describedby)
   - Pakistani phone format check (03XX XXXXXXX or +92 3XX XXXXXXX)
   - submit to Netlify Forms (no backend needed), spam honeypot
   - loading, success and error states
   - "preview mode" when opened from disk, where Netlify isn't available
   ========================================================================== */
(function () {
  "use strict";

  var PHONE_RE = /^(?:\+92|0092|0)3\d{2}[\s-]?\d{7}$/;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var isPreview = location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  function messageFor(field) {
    var v = field.value.trim();
    var label = field.getAttribute("data-label") || "This field";
    if (field.required && !v) return label + " is required.";
    if (!v) return "";
    if (field.type === "email" && !EMAIL_RE.test(v)) return "Enter a valid email, like name@example.com.";
    if (field.getAttribute("data-type") === "phone" && !PHONE_RE.test(v.replace(/\s+/g, " "))) {
      return "Enter a Pakistani mobile number, like 0312 3456789.";
    }
    var min = parseInt(field.getAttribute("minlength") || "0", 10);
    if (min && v.length < min) return label + " needs at least " + min + " characters.";
    return "";
  }

  function showError(field, msg) {
    var wrap = field.closest(".field");
    var err = wrap && wrap.querySelector(".field__error");
    if (!err) return;
    err.textContent = msg;
    field.setAttribute("aria-invalid", msg ? "true" : "false");
    wrap.classList.toggle("has-error", !!msg);
  }

  function validate(form) {
    var firstBad = null;
    Array.prototype.forEach.call(form.querySelectorAll("[data-validate]"), function (f) {
      var msg = messageFor(f);
      showError(f, msg);
      if (msg && !firstBad) firstBad = f;
    });
    return firstBad;
  }

  function encode(form) {
    return new URLSearchParams(new FormData(form)).toString();
  }

  function setState(form, state) {
    var card = form.closest("[data-form-card]");
    card.setAttribute("data-state", state);
    var btn = form.querySelector("[type=submit]");
    btn.disabled = state === "loading";
    btn.setAttribute("aria-busy", String(state === "loading"));
  }

  function init(form) {
    var card = form.closest("[data-form-card]");
    var success = card.querySelector("[data-form-success]");
    var errorBox = card.querySelector("[data-form-error]");

    // Validate a field once the user leaves it, then live while they fix it
    Array.prototype.forEach.call(form.querySelectorAll("[data-validate]"), function (f) {
      f.addEventListener("blur", function () { showError(f, messageFor(f)); });
      f.addEventListener("input", function () {
        if (f.getAttribute("aria-invalid") === "true") showError(f, messageFor(f));
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (errorBox) errorBox.hidden = true;
      var bad = validate(form);
      if (bad) { bad.focus(); return; }
      if (form.querySelector("[name=bot-field]") && form.querySelector("[name=bot-field]").value) return; // spam

      setState(form, "loading");

      var done = function () {
        setState(form, "success");
        if (success) {
          var name = (form.querySelector("[name=name]") || {}).value || "";
          var slot = success.querySelector("[data-success-name]");
          if (slot) slot.textContent = name.split(" ")[0] || "there";
          var note = success.querySelector("[data-preview-note]");
          if (note) note.hidden = !isPreview;
          success.focus();
        }
      };

      if (isPreview) { setTimeout(done, 700); return; }

      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: encode(form)
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        done();
      }).catch(function () {
        setState(form, "idle");
        if (errorBox) { errorBox.hidden = false; errorBox.focus(); }
      });
    });

    var again = card.querySelector("[data-form-again]");
    if (again) again.addEventListener("click", function () {
      form.reset();
      setState(form, "idle");
      var first = form.querySelector("input:not([type=hidden]):not([name=bot-field])");
      if (first) first.focus();
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("form[data-cs-form]"), init);
})();
