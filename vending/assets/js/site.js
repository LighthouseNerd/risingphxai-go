/* Home Beverage Vending Services — small progressive-enhancement script. No tracking. */
(function () {
  "use strict";

  // Accessible mobile navigation
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") && !nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) setOpen(false);
    });
  }

  // Affiliate / campaign attribution (kept in sessionStorage for this visit only; no cookies)
  var params = new URLSearchParams(window.location.search);
  var keys = ["utm_source", "utm_medium", "utm_campaign"];
  try {
    keys.forEach(function (k) {
      var v = params.get(k);
      if (v) sessionStorage.setItem("hbv_" + k, v.slice(0, 120));
    });
    if (!sessionStorage.getItem("hbv_landing")) {
      sessionStorage.setItem("hbv_landing", window.location.pathname.slice(0, 200));
    }
  } catch (err) { /* storage unavailable: ignore */ }

  var form = document.querySelector("[data-placement-form]");
  if (!form) return;

  try {
    keys.forEach(function (k) {
      var input = form.querySelector('[data-utm="' + k + '"]');
      var v = sessionStorage.getItem("hbv_" + k);
      if (input && v) input.value = v;
    });
    var landing = form.querySelector("[data-landing]");
    if (landing) landing.value = sessionStorage.getItem("hbv_landing") || window.location.pathname;
  } catch (err) { /* ignore */ }

  var status = form.querySelector("[data-form-status]");
  var showStatus = function (msg, kind) {
    if (!status) return;
    status.hidden = false;
    status.textContent = msg;
    status.className = "form__status form__status--" + kind;
  };

  form.addEventListener("submit", function (e) {
    var invalid = [];
    form.querySelectorAll("[required]").forEach(function (el) {
      var ok = el.type === "checkbox" ? el.checked : el.checkValidity() && String(el.value).trim() !== "";
      if (ok) { el.removeAttribute("aria-invalid"); } else { el.setAttribute("aria-invalid", "true"); invalid.push(el); }
    });
    if (invalid.length) {
      e.preventDefault();
      showStatus("Please complete the required fields and check the contact agreement box before sending.", "error");
      invalid[0].focus();
      return;
    }
    // Preview safety: do not submit while the form destination is still unconfirmed.
    if ((form.getAttribute("action") || "").indexOf("VERIFY") !== -1) {
      e.preventDefault();
      showStatus("Preview mode: this form is not connected yet. The destination email must be confirmed with Rick before launch.", "info");
    }
  });

  form.addEventListener("input", function (e) {
    if (e.target && e.target.hasAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid");
  });
})();
