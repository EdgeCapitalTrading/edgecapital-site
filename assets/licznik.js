/*
  Licznik kliknięć bez cookies: przyciski do firm, kopiowanie kodów i wysłane zapisy na alerty.
  Wysyła tylko rodzaj zdarzenia, nazwę firmy i ścieżkę podstrony, bez identyfikatora osoby. Linków nie zmienia i ich nie opóźnia.
  ADRES: adres Workera z tools/licznik-worker.js. Dopóki jest pusty, nic nie jest wysyłane.
*/
(function () {
  "use strict";
  var ADRES = "https://licznik.edgecapital.workers.dev/";
  var ostatnie = {};
  window.EC_licz = function (typ, firma) {
    if (!ADRES || !navigator.sendBeacon || !/(^|\.)edgecapital\.pl$/.test(location.hostname)) return;
    try { if (localStorage.getItem("skipgc") === "t") return; } catch (e) { /* patrz odwiedziny.js */ }
    var k = typ + "|" + (firma || ""), teraz = Date.now();
    if (teraz - (ostatnie[k] || 0) < 2000) return; // podwójne kliknięcie liczymy raz
    ostatnie[k] = teraz;
    try { navigator.sendBeacon(ADRES, JSON.stringify({ typ: typ, firma: firma || "", strona: location.pathname })); } catch (e) { /* licznik nie może zepsuć strony */ }
  };
  function klik(e) {
    if (e.type === "auxclick" && e.button !== 1) return; // z auxclick tylko środkowy przycisk (nowa karta)
    var el = e.target.closest && e.target.closest('a.buy, a[rel~="sponsored"], button[data-code]');
    var f = el && el.closest("[data-firm]");
    if (f) window.EC_licz(el.tagName === "A" ? "klik" : "kod", f.getAttribute("data-firm"));
  }
  document.addEventListener("click", klik, true);
  document.addEventListener("auxclick", klik, true);
})();
