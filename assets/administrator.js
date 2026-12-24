/* Wstawia dane administratora z assets/config.js do polityki prywatności i regulaminu.
   Elementy: data-adm="dane" (nazwa, adres, NIP) i data-adm="email". Bez kompletu danych zostaje tekst z HTML. */
(function () {
  var cfg = window.EC_CONFIG || {}, a = cfg.administrator || {};
  if (a.nazwa && a.adres && a.nip && a.email) {
    document.querySelectorAll('[data-adm="dane"]').forEach(function (el) {
      el.textContent = a.nazwa + ", " + a.adres + ", NIP " + a.nip;
    });
    document.querySelectorAll('[data-adm="email"]').forEach(function (el) {
      var l = document.createElement("a"); l.href = "mailto:" + a.email; l.textContent = a.email;
      el.textContent = ""; el.appendChild(l);
    });
  }
  var dostawca = (cfg.newsletter || {}).provider;
  document.querySelectorAll("[data-dostawca]").forEach(function (el) {
    el.hidden = el.getAttribute("data-dostawca") !== (dostawca || "brak");
  });
})();
