/*
  „Najlepsza promocja teraz” na górze strony głównej: jedna działająca promocja z ceną po rabacie.
  Kryterium (to samo dla wszystkich, bez względu na to, czy mamy umowę partnerską):
  najniższy koszt za każde 1 000 USD drawdownu na koncie 50K z ewaluacją, liczony z ceny po rabacie i opłaty aktywacyjnej.
  Jedna pozycja na firmę. Zakończone promocje usuwa już assets/firms.js (promoDo), więc panel zmienia się sam.
*/
(function () {
  "use strict";
  var box = document.getElementById("najlepsze");
  if (!box || !window.EC_FIRMS) return;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var kw = function (f, n) {
    return (f.waluta === "EUR" ? "€" : "$") + Number(n).toFixed(n % 1 ? 2 : 0).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  };
  var usd = function (f, n) { return f.waluta === "EUR" ? n * (window.EC_EURUSD || 1) : n; };
  var dd = function (p, a) { return p.celPct ? a.r * (a.ddPct != null ? a.ddPct : p.ddPct) / 100 : typeof a.dd === "number" ? a.dd : null; };

  var naj = {};
  window.EC_FIRMS.forEach(function (f) {
    if (!f.link) return;
    f.plany.forEach(function (p) {
      if (p.abonament || (p.celPct && !p.celPct.length)) return;
      p.konta.forEach(function (a) {
        if (a.r !== 50000 || a.promo == null || /bez ewaluacji/.test(a.cel)) return;
        var d = dd(p, a); if (!d) return;
        var akt = window.EC_aktywacja(p, a), koszt = usd(f, a.promo) + akt, k = koszt / d * 1000;
        if (!naj[f.nazwa] || k < naj[f.nazwa].k) naj[f.nazwa] = { f: f, p: p, a: a, akt: akt, k: k };
      });
    });
  });
  var x = Object.keys(naj).map(function (n) { return naj[n]; }).sort(function (q, w) { return q.k - w.k; })[0];
  if (!x) { box.hidden = true; return; }
  var f = x.f, p = x.p, a = x.a, kod = p.promoKod || f.kod, pct = Math.round((1 - a.promo / a.cena) * 100);
  var logo = f.logo ? '<img class="nlogo" src="' + esc(f.logo) + '" alt="" width="36" height="36">' : '<span class="nlogo mono">' + esc(f.nazwa.charAt(0)) + "</span>";
  var kon = p.promoDo ? new Date(p.promoDo).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long" }) : "";
  box.querySelector(".npasek").innerHTML = '<div class="ncard" data-firm="' + esc(f.nazwa) + '">' +
    '<span class="ntag">Najlepsza promocja teraz</span>' +
    '<div class="nfirma">' + logo + "<div><b>" + esc(f.nazwa) + "</b><span>" + esc(p.nazwa) + ", 50K</span></div></div>" +
    '<p class="ncena"><b>' + kw(f, a.promo) + "</b> <s>" + kw(f, a.cena) + "</s> <span>−" + pct + "%</span></p>" +
    (kod ? '<p class="nkod">Kod <code>' + esc(kod) + '</code><button type="button" class="copy" data-code="' + esc(kod) + '" aria-label="Kopiuj kod ' + esc(kod) + '">Kopiuj</button>' + (kon ? '<span class="ndo">do ' + esc(kon) + "</span>" : "") + "</p>" : "") +
    '<a class="btn buy" href="' + esc(f.link) + '" target="_blank" rel="' + (f.partner ? "sponsored " : "") + 'noopener"' + (kod ? ' data-schowek="' + esc(kod) + '"' : "") + ">Sprawdź</a>" +
    "</div>";
  box.querySelector(".nrekl").textContent = "Reklama: link może być partnerski, za zakup Edge Capital może dostać prowizję. Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.";
  box.hidden = false;
  box.addEventListener("click", function (e) {
    var c = e.target.closest("button[data-code]"); if (!c) return;
    var done = function () { c.textContent = "Skopiowano ✓"; setTimeout(function () { c.textContent = "Kopiuj"; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(c.getAttribute("data-code")).then(done, done); else done();
  });
})();
