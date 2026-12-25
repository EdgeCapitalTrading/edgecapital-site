/*
  „Najlepsze promocje teraz” na górze strony głównej: 3 działające promocje z ceną po rabacie.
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
  var top = Object.keys(naj).map(function (n) { return naj[n]; }).sort(function (x, y) { return x.k - y.k; }).slice(0, 3);
  if (!top.length) { box.hidden = true; return; }

  var logo = function (f) {
    return f.logo ? '<img class="nlogo" src="' + esc(f.logo) + '" alt="" width="40" height="40" loading="lazy">' : '<span class="nlogo mono">' + esc(f.nazwa.charAt(0)) + "</span>";
  };
  var partnerzy = [];
  box.querySelector(".nlista").innerHTML = top.map(function (x) {
    var f = x.f, p = x.p, a = x.a, kod = p.promoKod || f.kod;
    if (f.partner && partnerzy.indexOf(f.nazwa) < 0) partnerzy.push(f.nazwa);
    var pct = Math.round((1 - a.promo / a.cena) * 100);
    return '<article class="ncard" data-firm="' + esc(f.nazwa) + '">' +
      '<div class="ntop">' + logo(f) + "<div><h3>" + esc(f.nazwa) + "</h3><p>" + esc(p.nazwa) + ", konto 50K</p></div></div>" +
      '<p class="ncena"><b>' + kw(f, a.promo) + "</b> <s>" + kw(f, a.cena) + "</s> <span>−" + pct + "%</span></p>" +
      '<p class="nopis">' + (x.akt ? "+ $" + x.akt + " aktywacji po zaliczeniu. " : "Bez opłaty aktywacyjnej. ") + "$" + Math.round(x.k) + " za każde 1\u00a0000 USD drawdownu.</p>" +
      (kod ? '<p class="nkod">Kod <code>' + esc(kod) + '</code><button type="button" class="copy" data-code="' + esc(kod) + '" aria-label="Kopiuj kod ' + esc(kod) + '">Kopiuj</button></p>' : "") +
      '<p class="ndo">' + esc(p.promoDo ? window.EC_promoDo(p.promoDo) : "Firma nie podaje daty końca.") + "</p>" +
      window.EC_kup(f, p, a).replace(/<span class="reklama">[^<]*<\/span>/, "") +
      "</article>";
  }).join("");
  var lista = partnerzy.length < 2 ? partnerzy.join("") : partnerzy.slice(0, -1).join(", ") + " i " + partnerzy[partnerzy.length - 1];
  box.querySelector(".ndisc").textContent = (partnerzy.length
    ? "Reklama: " + (partnerzy.length > 1 ? "linki do " + lista + " są partnerskie" : "link do " + lista + " jest partnerski") + ". Za zakup przez " + (partnerzy.length > 1 ? "nie" : "niego") + " Edge Capital może dostać prowizję, ale nie wpływa to na wybór promocji. "
    : "") + "Handel futures i CFD wiąże się z wysokim ryzykiem utraty środków.";
  box.hidden = false;
  box.addEventListener("click", function (e) {
    var c = e.target.closest("button[data-code]"); if (!c) return;
    var done = function () { c.textContent = "Skopiowano ✓"; setTimeout(function () { c.textContent = "Kopiuj"; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(c.getAttribute("data-code")).then(done, done); else done();
  });
})();
