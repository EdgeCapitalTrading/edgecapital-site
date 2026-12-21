/* Menu na telefonie: przycisk z trzema kreskami rozwija i zwija nawigację. */
(function () {
  "use strict";
  var top = document.querySelector(".top"), btn = document.querySelector(".menu-btn");
  if (!top || !btn) return;
  function set(open) {
    top.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
  }
  btn.addEventListener("click", function () { set(!top.classList.contains("open")); });
  top.querySelector("nav").addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && top.classList.contains("open")) { set(false); btn.focus(); }
  });
  document.addEventListener("click", function (e) { if (!top.contains(e.target)) set(false); });
})();
