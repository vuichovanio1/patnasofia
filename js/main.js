/* 1. Мобилното меню.
   2. Точките върху снимките (.spot): докосване отваря процедурата за зоната (.bloom), снимката се приближава към нея.
      На телефон процедурата излиза отдолу като лист. Затваряне: ×, Escape, докосване извън нея, повторно докосване на точката.
      Без JS всички описания се виждат под снимките.
   3. Точките се появяват една по една, когато редът влезе в екрана.
   4. Бутонът „Запазете час“ в лентата се показва едва при скрол (на началната: когато лентата стане кремава).
   5. Плъзгачът със снимките, видеото на първия екран (само кадър при намалено движение или „пестене на данни“). */
(function () {
  var root = document.documentElement;
  root.classList.add("js");

  var head = document.querySelector(".site-head");
  var btn = head && head.querySelector(".menu-btn");
  if (!btn) return;
  function setOpen(open) {
    head.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Затвори менюто" : "Меню");
  }
  btn.addEventListener("click", function () { setOpen(!head.classList.contains("menu-open")); });
  head.querySelectorAll(".nav a").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && head.classList.contains("menu-open")) { setOpen(false); btn.focus(); }
  });
  document.addEventListener("click", function (ev) {
    if (head.classList.contains("menu-open") && !head.contains(ev.target)) setOpen(false);
  });
})();

(function () {
  var spots = Array.prototype.slice.call(document.querySelectorAll(".spot"));
  if (!spots.length) return;
  var phone = window.matchMedia ? matchMedia("(max-width: 767px)") : { matches: false };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".bloom").forEach(function (b) { b.hidden = true; });

  var openSpot = null;
  function close() {
    if (!openSpot) return;
    var bloom = document.getElementById(openSpot.getAttribute("aria-controls"));
    var touch = openSpot.closest(".touch");
    bloom.hidden = true;
    openSpot.setAttribute("aria-expanded", "false");
    zoneFor(openSpot).forEach(function (z) { z.setAttribute("aria-expanded", "false"); });
    touch.classList.remove("has-open", "zoom");
    openSpot = null;
  }
  function open(spot) {
    close();
    var bloom = document.getElementById(spot.getAttribute("aria-controls"));
    var touch = spot.closest(".touch");
    var st = spot.style;
    // the photo leans in towards the touched zone
    touch.style.setProperty("--ox", st.getPropertyValue(phone.matches ? "--mx" : "--x"));
    touch.style.setProperty("--oy", st.getPropertyValue(phone.matches ? "--my" : "--y"));
    touch.classList.add("has-open");
    if (!reduce) touch.classList.add("zoom");
    bloom.hidden = false;
    spot.setAttribute("aria-expanded", "true");
    zoneFor(spot).forEach(function (z) { z.setAttribute("aria-expanded", "true"); });
    openSpot = spot;
    if (phone.matches) {
      var x = bloom.querySelector(".bloom-close");
      if (x) x.focus({ preventScroll: true });
    } else {
      var r = bloom.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 16) bloom.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    }
  }
  // the list beside the text and the points on the photo are the same zones
  function zoneFor(spot) {
    return Array.prototype.slice.call(document.querySelectorAll('.zone[aria-controls="' + spot.getAttribute("aria-controls") + '"]'));
  }
  function spotFor(zone) { return document.querySelector('.spot[aria-controls="' + zone.getAttribute("aria-controls") + '"]'); }
  document.querySelectorAll(".zone").forEach(function (zone) {
    var spot = spotFor(zone);
    if (!spot) return;
    zone.addEventListener("click", function (ev) { ev.stopPropagation(); spot.click(); });
    ["mouseenter", "focus"].forEach(function (t) { zone.addEventListener(t, function () { spot.classList.add("hl"); }); });
    ["mouseleave", "blur"].forEach(function (t) { zone.addEventListener(t, function () { spot.classList.remove("hl"); }); });
    spot.addEventListener("mouseenter", function () { zone.classList.add("hl"); });
    spot.addEventListener("mouseleave", function () { zone.classList.remove("hl"); });
  });
  spots.forEach(function (spot) {
    spot.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (openSpot === spot) { close(); return; }
      open(spot);
    });
  });
  document.querySelectorAll(".bloom").forEach(function (b) {
    b.addEventListener("click", function (ev) { ev.stopPropagation(); });
    var x = b.querySelector(".bloom-close");
    if (x) x.addEventListener("click", function () {
      var s = openSpot; close(); if (s) s.focus({ preventScroll: true });
    });
  });
  document.addEventListener("click", close);
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && openSpot) { var s = openSpot; close(); s.focus({ preventScroll: true }); }
  });

  // points appear when their scene comes into view
  var scenes = document.querySelectorAll(".row");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("seen"); io.unobserve(en.target); } });
    }, { threshold: 0.25 });
    scenes.forEach(function (s) { io.observe(s); });
  } else {
    scenes.forEach(function (s) { s.classList.add("seen"); });
  }
})();

/* Photo slider: dots, swipe (native scroll-snap), moves on by itself every 5 s until the visitor touches it. */
(function () {
  var box = document.querySelector(".slider");
  if (!box) return;
  var track = box.querySelector(".slides"), dots = box.querySelectorAll(".dot"), n = dots.length, cur = 0, timer = null;
  function go(i) { track.scrollTo({ left: track.clientWidth * i, behavior: "smooth" }); }
  function mark() {
    cur = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    dots.forEach(function (d, i) { d.classList.toggle("on", i === cur); d.setAttribute("aria-current", i === cur ? "true" : "false"); });
  }
  dots.forEach(function (d, i) { d.addEventListener("click", function () { stop(); go(i); }); });
  track.addEventListener("scroll", function () { window.requestAnimationFrame(mark); }, { passive: true });
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  ["pointerdown", "touchstart", "wheel", "keydown"].forEach(function (t) { track.addEventListener(t, stop, { passive: true }); });
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && n > 1) timer = setInterval(function () { go((cur + 1) % n); }, 5000);
  mark();
})();

/* The bar is transparent over the first-screen video and turns cream once the video has scrolled under it (or the menu is open). */
(function () {
  var head = document.querySelector(".home .site-head"), hero = document.querySelector(".hero");
  if (!head || !hero) return;
  function update() {
    var solid = hero.getBoundingClientRect().bottom <= head.offsetHeight + 1 || head.classList.contains("menu-open");
    head.classList.toggle("solid", solid);
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  head.addEventListener("click", function () { setTimeout(update, 0); });
  update();
})();

/* The first-screen video: still frame only with reduced motion or "data saver". */
(function () {
  var v = document.querySelector("video.hero-video");
  if (!v || !window.matchMedia) return;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || saveData) {
    // still frame only: with "data saver" the video is not even downloaded
    v.removeAttribute("autoplay"); v.pause();
    if (saveData) { v.preload = "none"; Array.prototype.forEach.call(v.querySelectorAll("source"), function (s) { s.remove(); }); v.load(); }
  }
})();

/* The bar's "Запазете час" appears only on scroll: on the home page once the bar turns cream (the video is passed),
   on other pages after the first 200 px. Until then only the page's own button is there. */
(function () {
  var bar = document.querySelector(".head-cta"), head = document.querySelector(".site-head");
  if (!bar || !head) return;
  var home = document.body.classList.contains("home");
  function update() {
    var show = home ? head.classList.contains("solid") : window.scrollY > 200;
    bar.classList.toggle("is-hidden", !show);
    bar.setAttribute("aria-hidden", show ? "false" : "true");
    bar.tabIndex = show ? 0 : -1;
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
