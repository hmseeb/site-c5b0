/* Amayesing Floors — estimate form handling */
(function () {
  "use strict";

  var ENDPOINT = "https://vision.leadrai.com/api/forms/3e2c3b48f06494086c88a1557c08489c";

  var form = document.getElementById("estimate-form");
  var pageField = document.getElementById("page-field");
  var successBox = document.getElementById("form-success");
  var errorBox = document.getElementById("form-error");
  var submitBtn = document.getElementById("submit-btn");
  var yearEl = document.getElementById("year");

  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  if (pageField) pageField.value = window.location.href;

  function showSuccess(scroll) {
    if (!successBox) return;
    successBox.hidden = false;
    if (form) form.hidden = true;
    if (scroll && successBox.scrollIntoView) {
      successBox.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  /* Confirmation after a plain (no-JS) submission */
  try {
    if (new URLSearchParams(window.location.search).get("submitted") === "1") {
      showSuccess(true);
    }
  } catch (e) { /* older browsers: form still works natively */ }

  if (!form) return;

  var submitting = false;
  var done = false;

  function setError(message) {
    if (!errorBox) return;
    if (message) {
      errorBox.textContent = message;
      errorBox.hidden = false;
    } else {
      errorBox.textContent = "";
      errorBox.hidden = true;
    }
  }

  function markInvalid(el, invalid) {
    if (!el) return;
    if (invalid) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  }

  function validate() {
    var name = form.elements["name"];
    var phone = form.elements["phone"];
    var email = form.elements["email"];

    markInvalid(name, false);
    markInvalid(phone, false);
    markInvalid(email, false);

    if (!name.value.trim()) {
      markInvalid(name, true);
      name.focus();
      return "Please add your name so I know who the estimate is for.";
    }

    var hasPhone = phone.value.trim().length >= 7;
    var hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());

    if (!hasPhone && !hasEmail) {
      markInvalid(phone, true);
      markInvalid(email, true);
      phone.focus();
      return "Please add a phone number or an email address — one is enough.";
    }
    return null;
  }

  form.addEventListener("submit", function (event) {
    if (done) { event.preventDefault(); return; }

    var problem = validate();
    if (problem) {
      event.preventDefault();
      setError(problem);
      return;
    }
    setError(null);

    /* Guard against duplicate submission */
    if (submitting) { event.preventDefault(); return; }

    if (!window.fetch) {
      /* No fetch: let the browser post normally. */
      submitting = true;
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";
      return;
    }

    event.preventDefault();
    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";

    var payload = {};
    var data = new FormData(form);
    data.forEach(function (value, key) { payload[key] = value; });
    payload._page = window.location.href;

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        if (!response.ok) throw new Error("Request failed: " + response.status);
        return response.json().catch(function () { return {}; });
      })
      .then(function (result) {
        if (result && result.ok === false) throw new Error("Not accepted");
        /* Confirmed receipt only */
        done = true;
        form.reset();
        showSuccess(true);
      })
      .catch(function () {
        /* Not confirmed: fall back to a normal browser post so the message still gets through. */
        submitBtn.textContent = "Sending…";
        HTMLFormElement.prototype.submit.call(form);
      });
  });
})();
