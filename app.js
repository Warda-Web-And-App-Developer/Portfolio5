/* =========================================================
   MIRA · Portfolio interactions
   Theme toggle, mobile menu, typing text, scroll reveal,
   counters, skill bars, collection filter, form validation
   ========================================================= */
(function () {
  "use strict";

  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Dark / light theme ---------- */
  var root = document.documentElement;
  var themeBtn = $("#themeToggle");
  var metaTheme = $('meta[name="theme-color"]');

  function applyTheme(t, save) {
    root.setAttribute("data-theme", t);
    if (metaTheme) metaTheme.setAttribute("content", t === "light" ? "#fbfdf3" : "#061214");
    themeBtn.setAttribute("aria-label", t === "light" ? "Switch to dark mode" : "Switch to light mode");
    if (save) { try { localStorage.setItem("mira_theme", t); } catch (e) {} }
  }
  applyTheme(root.getAttribute("data-theme") || "dark", false);
  themeBtn.addEventListener("click", function () {
    applyTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light", true);
  });

  /* ---------- 2. Mobile menu ---------- */
  var nav = $("#nav"), burger = $("#burger");
  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    $("use", burger).setAttribute("href", open ? "#i-close" : "#i-menu");
  }
  burger.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  $$("#navLinks a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) setMenu(false); });

  /* ---------- 3. Typing effect ---------- */
  var roles = ["Fashion Designer", "Pattern Maker", "Textile Artist", "Couture Stylist"];
  var typed = $("#typed"), ri = 0, ci = 0, del = false;
  function type() {
    var word = roles[ri];
    ci += del ? -1 : 1;
    typed.textContent = word.slice(0, ci);
    var wait = del ? 45 : 95;
    if (!del && ci === word.length) { del = true; wait = 1400; }
    else if (del && ci === 0) { del = false; ri = (ri + 1) % roles.length; wait = 350; }
    setTimeout(type, wait);
  }
  if (reduce) typed.textContent = roles[0]; else type();

  /* ---------- 4. Reveal, counters, bars ---------- */
  function countUp(el) {
    var target = +el.dataset.count, suffix = el.dataset.suffix || "", start = null, dur = 1400;
    if (reduce) { el.textContent = target + suffix; return; }
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  $$(".bar").forEach(function (b) { b.style.setProperty("--w", b.dataset.level); });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      $$("[data-count]", en.target).forEach(countUp);
      io.unobserve(en.target);
    });
  }, { threshold: 0.15 });
  $$(".reveal").forEach(function (el) { io.observe(el); });

  /* ---------- 5. Active nav link while scrolling ---------- */
  var links = $$("#navLinks a");
  var sections = links.map(function (a) { return $(a.getAttribute("href")); });
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      links.forEach(function (a) {
        a.classList.toggle("is-current", a.getAttribute("href") === "#" + en.target.id);
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach(function (s) { if (s) spy.observe(s); });

  /* ---------- 6. Collection filter ---------- */
  var chips = $$(".chip"), cards = $$(".card");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.dataset.filter;
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", String(on));
      });
      cards.forEach(function (card) {
        var show = f === "all" || card.dataset.cat === f;
        card.hidden = !show;
        if (show) card.classList.add("in");
      });
    });
  });

  /* ---------- 7. Contact form ---------- */
  var form = $("#form"), ok = $("#formOk");
  var rules = {
    name:    function (v) { return v.trim().length >= 2 ? "" : "Please enter your name."; },
    email:   function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email."; },
    message: function (v) { return v.trim().length >= 10 ? "" : "Write at least 10 characters."; }
  };
  function check(name) {
    var input = form.elements[name], msg = rules[name](input.value);
    $('.err[data-for="' + name + '"]').textContent = msg;
    input.closest(".field").classList.toggle("has-error", !!msg);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    return !msg;
  }
  Object.keys(rules).forEach(function (n) {
    form.elements[n].addEventListener("input", function () { if (form.elements[n].closest(".field").classList.contains("has-error")) check(n); });
    form.elements[n].addEventListener("blur", function () { check(n); });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var good = Object.keys(rules).map(check).every(Boolean);
    if (!good) { var bad = $(".has-error input, .has-error textarea", form); if (bad) bad.focus(); return; }
    form.reset();
    ok.hidden = false;
    toast("Message sent. Thank you!");
    setTimeout(function () { ok.hidden = true; }, 6000);
  });

  /* ---------- 8. Toast, back to top, footer year ---------- */
  var toastEl = $("#toast"), tt;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }
  var topBtn = $("#toTop");
  window.addEventListener("scroll", function () { topBtn.classList.toggle("show", window.scrollY > 700); }, { passive: true });
  topBtn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
  $("#year").textContent = new Date().getFullYear();
})();
