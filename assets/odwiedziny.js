/*
  Unikalne wejścia w GoatCounter (goatcounter.com), bez cookies. Własny skrypt zamiast count.js, żeby nie ładować obcego kodu
  i nie wysyłać parametrów z adresu (np. kodów logowania). Z parametrów idą tylko ref i utm_*, czyli źródło z linków w postach.
  KOD: nazwa konta, czyli „edgecapital” z edgecapital.goatcounter.com. Dopóki jest pusty, nic nie jest wysyłane.
  Własne wejścia: otwórz https://edgecapital.pl/#toggle-goatcounter, żeby ta przeglądarka przestała być liczona (tu i w licznik.js). Drugi raz włącza z powrotem.
*/
(function () {
  "use strict";
  var KOD = "";
  try {
    if (location.hash === "#toggle-goatcounter") {
      var wyl = localStorage.getItem("skipgc") === "t";
      if (wyl) localStorage.removeItem("skipgc"); else localStorage.setItem("skipgc", "t");
      alert(wyl ? "Ta przeglądarka jest znowu liczona w statystykach." : "Ta przeglądarka nie jest już liczona w statystykach.");
    }
    if (localStorage.getItem("skipgc") === "t") return;
  } catch (e) { /* pamięć przeglądarki zablokowana: liczymy normalnie */ }
  if (!KOD || !navigator.sendBeacon || !/(^|\.)edgecapital\.pl$/.test(location.hostname) || window !== window.parent) return;
  var zrodlo = "";
  try { var u = new URL(document.referrer); if (u.hostname !== location.hostname) zrodlo = u.origin + u.pathname; } catch (e) { /* brak źródła */ }
  var q = new URLSearchParams();
  new URLSearchParams(location.search).forEach(function (v, k) { if (/^(ref|utm_\w+)$/.test(k)) q.append(k, v); });
  var d = new URLSearchParams({ p: location.pathname, t: document.title, r: zrodlo, s: screen.width, b: navigator.webdriver ? 153 : 0, q: q.toString() ? "?" + q : "", rnd: Math.random().toString(36).slice(2, 7) });
  navigator.sendBeacon("https://" + KOD + ".goatcounter.com/count?" + d);
})();
