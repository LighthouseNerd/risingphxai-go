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
    var phone = "(602) 399-1060";
    var at = msg.indexOf(phone);
    if (at !== -1) {
      status.textContent = msg.slice(0, at);
      var phoneSpan = document.createElement("span");
      phoneSpan.style.whiteSpace = "nowrap";
      phoneSpan.textContent = phone;
      status.appendChild(phoneSpan);
      status.appendChild(document.createTextNode(msg.slice(at + phone.length)));
    }
    status.className = "form__status form__status--" + kind;
  };

  var submitBtn = form.querySelector('button[type="submit"]');
  var originalText = submitBtn.textContent;
  var sending = false;

  // Keep the captcha widget inside the form on narrow screens.
  var holder = form.querySelector(".captcha-holder");
  var widget = form.querySelector(".h-captcha");
  if (holder && widget) {
    var fit = function () {
      var available = holder.clientWidth;
      if (!available) return;
      var target = widget.querySelector("iframe") || widget.firstElementChild;
      var width = target ? target.offsetWidth : 0;
      var height = target ? target.offsetHeight : 0;
      if (!width || !height) { width = 302; height = 78; }
      var scale = Math.min(1, available / width);
      widget.style.transform = scale < 1 ? "scale(" + scale + ")" : "";
      holder.style.height = Math.ceil(height * scale) + "px";
    };
    fit();
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(fit);
      ro.observe(holder);
      ro.observe(widget);
      new MutationObserver(function () {
        var frame = widget.querySelector("iframe");
        if (frame) ro.observe(frame);
        fit();
      }).observe(widget, { childList: true, subtree: true });
    }
    window.addEventListener("resize", fit);
  }

  var resetCaptcha = function () {
    try {
      if (window.hcaptcha && widget) {
        var id = widget.getAttribute("data-hcaptcha-widget-id");
        if (id !== null && id !== "") window.hcaptcha.reset(id);
        else window.hcaptcha.reset();
      }
    } catch (err) { /* ignore */ }
    form.querySelectorAll("[name=h-captcha-response]").forEach(function (field) { field.value = ""; });
  };

  var setSending = function (value) {
    sending = value;
    submitBtn.disabled = value;
    submitBtn.textContent = value ? "Sending..." : originalText;
  };

  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      setSending(false);
      resetCaptcha();
    }
  });

  // Tell visitors what to do if the spam check cannot load.
  var captchaNotice = null;
  var captchaLoaded = function () {
    return !!(widget && widget.querySelector("iframe"));
  };
  var showCaptchaFailure = function () {
    if (captchaLoaded()) return;
    if (!captchaNotice) {
      captchaNotice = document.createElement("p");
      captchaNotice.className = "form__status form__status--info";
      captchaNotice.style.marginTop = ".75rem";
      captchaNotice.setAttribute("role", "alert");
      captchaNotice.setAttribute("data-captcha-fallback", "");
      captchaNotice.textContent = "The spam check didn't load. Please refresh the page or call us.";
      form.querySelector(".captcha-box").appendChild(captchaNotice);
    }
    captchaNotice.hidden = false;
  };
  if (widget) {
    window.addEventListener("error", function (e) {
      var target = e.target;
      if (target && target.tagName === "SCRIPT" && target.src &&
          (target.src.indexOf("web3forms.com/client/script.js") !== -1 ||
           /(^|\/)([a-z0-9-]+\.)*hcaptcha\.com\//.test(target.src))) {
        showCaptchaFailure();
      }
    }, true);
    window.addEventListener("hbv-captcha-error", showCaptchaFailure);
    if (window.hbvCaptchaFailed) showCaptchaFailure();
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (captchaNotice && captchaLoaded()) captchaNotice.hidden = true;
      }).observe(widget, { childList: true, subtree: true });
    }
    window.setTimeout(function () {
      if (!captchaLoaded()) showCaptchaFailure();
    }, 15000);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var invalid = [];
    form.querySelectorAll("[required]").forEach(function (el) {
      var ok = el.type === "checkbox" ? el.checked : el.checkValidity() && String(el.value).trim() !== "";
      if (ok) { el.removeAttribute("aria-invalid"); } else { el.setAttribute("aria-invalid", "true"); invalid.push(el); }
    });
    if (invalid.length) {
      showStatus("Please complete the required fields and check the contact agreement box before sending.", "error");
      invalid[0].focus();
      return;
    }

    var honey = form.querySelector("[name=_honey]");
    var botcheck = form.querySelector("[name=botcheck]");
    if ((honey && honey.value) || (botcheck && botcheck.checked)) return;

    var captcha = form.querySelector("textarea[name=h-captcha-response]") || form.querySelector("[name=h-captcha-response]");
    var token = captcha ? String(captcha.value || "").trim() : "";
    if (!token) {
      if (!captchaLoaded()) {
        showCaptchaFailure();
        if (status) status.hidden = true;
      } else {
        showStatus("Please check the box to show you're a person.", "error");
      }
      form.querySelector(".captcha-box").scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }

    var data = {};
    new FormData(form).forEach(function (value, name) {
      if (name === "_honey" || name === "botcheck" || name === "g-recaptcha-response" || name === "redirect") return;
      data[name] = value;
    });
    data.replyto = form.querySelector("#email").value.trim();
    data.botcheck = false;
    data["h-captcha-response"] = token;
    var destination = form.querySelector("[name=redirect]").value;

    if (status) status.hidden = true;
    setSending(true);
    var controller = new AbortController();
    var finished = false;
    var failSend = function () {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      resetCaptcha();
      setSending(false);
      showStatus("Sorry, your request could not be sent. Please try again, or call (602) 399-1060.", "error");
    };
    var timer = window.setTimeout(function () {
      failSend();
      controller.abort();
    }, 15000);

    fetch(form.getAttribute("action"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data),
      signal: controller.signal
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        if (finished) return;
        if (res.ok && body && String(body.success) === "true") {
          finished = true;
          window.clearTimeout(timer);
          window.location.assign(destination);
        } else {
          throw new Error("send failed");
        }
      });
    }).catch(failSend);
  });

  form.addEventListener("input", function (e) {
    if (e.target && e.target.hasAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid");
  });
})();
