/*
  Konto użytkownika na edgecapital.pl (Supabase): przycisk w nagłówku, sesja i synchronizacja danych.

  Bez ustawień w assets/config.js (EC_CONFIG.konta) skrypt nic nie robi: nie ma przycisku ani formularza.
  Biblioteka Supabase (assets/vendor/supabase.js) ładuje się tylko na stronie /konto/ albo gdy ktoś jest zalogowany.

  Synchronizacja: dziennik (localStorage "ec_journal_v1") i menedżer kont ("ec.konta.v1") trafiają do jednego
  wiersza tabeli public.user_data (schemat w supabase/schema.sql):
    data = { v: 1, journal: <ec_journal_v1>, konta: <ec.konta.v1>, savedAt }, updated_at = czas ostatniego zapisu.
  Bez logowania wszystko zostaje w przeglądarce.
  "ec.sync" zapamiętuje, z jaką wersją z konta ta przeglądarka była ostatnio zgodna:
    { user, at: updated_at z bazy, h: { dziennik: skrót, konta: skrót } }

  window.ECAuth: gotowe (Promise), wlaczone(), stan(), sluchaj(f), klient(), rozwiaz(wybor), syncTeraz(), czysc(), sciezka(p)
*/
(function () {
  "use strict";

  var CFG = (window.EC_CONFIG && window.EC_CONFIG.konta) || {};
  var WLACZONE = !!(CFG.supabaseUrl && CFG.supabaseKey);
  /* domyślny klucz sesji supabase-js: osoby zalogowane wcześniej w dzienniku zostają zalogowane */
  var KLUCZ_SESJI = "sb-" + String(CFG.supabaseUrl || "").replace(/^https?:\/\//, "").split(".")[0] + "-auth-token";
  var KLUCZ_SYNC = "ec.sync";
  var DANE = { dziennik: "ec_journal_v1", konta: "ec.konta.v1" };
  var TABELA = "user_data";

  var me = document.currentScript && document.currentScript.src;
  var BAZA = me ? me.replace(/assets\/auth\.js.*$/, "") : "/";
  function sciezka(p) { return BAZA + p; }
  var NA_STRONIE_KONTA = /\/konto\/?(index\.html)?$/.test(location.pathname);

  var st = { user: null, sync: "brak", blad: "", ostatnio: null, konflikt: null };
  var sluchacze = [];
  function zmien(z) { for (var k in z) st[k] = z[k]; sluchacze.forEach(function (f) { try { f(st); } catch (e) {} }); }

  /* ---------- pomocnicze ---------- */
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { localStorage.setItem(k, v); }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function skrot(s) { /* FNV-1a, wystarczy do wykrycia zmiany */
    if (s == null) return "0";
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
    return h.toString(36) + "." + s.length;
  }
  function json(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function meta() { return json(ls(KLUCZ_SYNC)) || {}; }
  function zapiszMeta(m) { try { lsSet(KLUCZ_SYNC, JSON.stringify(m)); } catch (e) {} }
  function lokalne() { return { dziennik: ls(DANE.dziennik), konta: ls(DANE.konta) }; }
  function skroty(d) { return { dziennik: skrot(d.dziennik), konta: skrot(d.konta) }; }
  /* porównanie treści bez względu na kolejność kluczy (baza jsonb zmienia kolejność) */
  function kanon(v) {
    if (Array.isArray(v)) return "[" + v.map(kanon).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + kanon(v[k]); }).join(",") + "}";
    return JSON.stringify(v === undefined ? null : v);
  }
  function rowneTekst(x, y) { return x === y || kanon(json(x)) === kanon(json(y)); }
  function rowne(a, b) { return a && b && rowneTekst(a.dziennik, b.dziennik) && rowneTekst(a.konta, b.konta); }

  /* "puste" = brak danych albo tylko przykładowe transakcje dziennika */
  function pusteDane(d) {
    var j = json(d.dziennik), k = json(d.konta);
    var tr = j && j.trades ? j.trades.filter(function (t) { return t.kontoId !== "demo-apex50"; }) : [];
    return !tr.length && !(k && k.konta && k.konta.length);
  }

  /* łączy dwie wersje: elementy z obu stron po id; przy tym samym id wygrywa nowsze konto albo wersja z tej przeglądarki */
  function polaczListy(a, b, nowsze) {
    var mapa = {}, wynik = [];
    (b || []).forEach(function (x) { if (x && x.id != null) { mapa[x.id] = wynik.length; wynik.push(x); } });
    (a || []).forEach(function (x) {
      if (!x || x.id == null) return;
      if (mapa[x.id] == null) { mapa[x.id] = wynik.length; wynik.push(x); }
      else if (!nowsze || nowsze(x, wynik[mapa[x.id]])) wynik[mapa[x.id]] = x;
    });
    return wynik;
  }
  function polacz(lok, chm) {
    var jl = json(lok.dziennik), jc = json(chm.dziennik), kl = json(lok.konta), kc = json(chm.konta), out = {};
    if (jl && jc) {
      var j = JSON.parse(lok.dziennik);
      j.trades = polaczListy(jl.trades, jc.trades);
      j.accounts = polaczListy(jl.accounts, jc.accounts);
      out.dziennik = JSON.stringify(j);
    } else out.dziennik = lok.dziennik || chm.dziennik;
    if (kl && kc) {
      var nowszeKonto = function (x, y) { return (Date.parse(x.zmieniono) || 0) >= (Date.parse(y.zmieniono) || 0); };
      out.konta = JSON.stringify({ v: Math.max(kl.v || 1, kc.v || 1), konta: polaczListy(kl.konta, kc.konta, nowszeKonto) });
    } else out.konta = lok.konta || chm.konta;
    return out;
  }

  /* zapis do przeglądarki + powiadomienie otwartego dziennika i menedżera kont */
  function wpiszLokalnie(d) {
    ["dziennik", "konta"].forEach(function (k) {
      var nowe = d[k] == null ? null : d[k];
      if (nowe === ls(DANE[k])) return;
      if (nowe == null) lsDel(DANE[k]); else lsSet(DANE[k], nowe);
      try { window.dispatchEvent(new StorageEvent("storage", { key: DANE[k], newValue: nowe })); } catch (e) {}
    });
  }

  /* ---------- Supabase ---------- */
  var klientP = null;
  function laduj() {
    if (klientP) return klientP;
    klientP = new Promise(function (ok, nie) {
      if (window.supabase && window.supabase.createClient) return ok();
      var s = document.createElement("script");
      s.src = sciezka("assets/vendor/supabase.js?v=2.121.0");
      s.onload = ok; s.onerror = function () { nie(new Error("Nie udało się wczytać logowania. Sprawdź połączenie.")); };
      document.head.appendChild(s);
    }).then(function () {
      return window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" }
      });
    });
    klientP.catch(function (e) { zmien({ sync: "blad", blad: e.message }); });
    return klientP;
  }

  function pobierzZKonta(sb) {
    return sb.from(TABELA).select("data,updated_at").eq("user_id", st.user.id).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      var d = r.data && r.data.data;
      return r.data ? { dziennik: tekst(d && d.journal), konta: tekst(d && d.konta), at: r.data.updated_at } : null;
    });
  }
  function tekst(v) { return v == null ? null : typeof v === "string" ? v : JSON.stringify(v); }

  /* wysyła dane; gdy inne urządzenie zapisało w międzyczasie (inne updated_at), zwraca null */
  function wyslij(sb, d, poprzednie) {
    var teraz = new Date().toISOString();
    var wiersz = { data: { v: 1, journal: json(d.dziennik), konta: json(d.konta), savedAt: teraz }, updated_at: teraz };
    var q = poprzednie
      ? sb.from(TABELA).update(wiersz).eq("user_id", st.user.id).eq("updated_at", poprzednie)
      : sb.from(TABELA).insert(Object.assign({ user_id: st.user.id }, wiersz));
    return q.select("updated_at").then(function (r) {
      if (r.error) { if (r.error.code === "23505") return null; throw r.error; }
      return r.data && r.data.length ? r.data[0].updated_at : null;
    });
  }
  function zgodne(d, at) {
    zapiszMeta({ user: st.user.id, at: at, h: skroty(d) });
    zmien({ sync: "ok", blad: "", ostatnio: new Date(), konflikt: null });
  }

  var trwa = null;
  function synchronizuj() {
    if (!st.user) return Promise.resolve();
    if (trwa) return trwa;
    trwa = laduj().then(function (sb) {
      zmien({ sync: "trwa" });
      return krok(sb, 0);
    }).catch(function (e) {
      zmien({ sync: "blad", blad: (e && e.message) || "Nie udało się zsynchronizować." });
    }).then(function () { trwa = null; });
    return trwa;
  }
  function krok(sb, proba) {
    if (proba > 2) throw new Error("Dane zmieniają się na innym urządzeniu. Spróbuj za chwilę.");
    return pobierzZKonta(sb).then(function (chm) {
      var m = meta(), lok = lokalne(), h = skroty(lok);
      var tenUser = m.user === st.user.id;
      var zmianyTu = !tenUser || h.dziennik !== (m.h || {}).dziennik || h.konta !== (m.h || {}).konta;

      if (!chm) { /* pierwsze logowanie: konto jest puste */
        return wyslij(sb, lok, null).then(function (at) { return at ? zgodne(lok, at) : krok(sb, proba + 1); });
      }
      var zmianyTam = !tenUser || chm.at !== m.at;
      if (rowne(lok, chm)) return zgodne(lok, chm.at);
      if (!zmianyTu) { wpiszLokalnie(chm); return zgodne(chm, chm.at); }
      if (!zmianyTam) return wyslij(sb, lok, chm.at).then(function (at) { return at ? zgodne(lok, at) : krok(sb, proba + 1); });

      /* zmiany po obu stronach */
      if (!tenUser) { /* pierwsza synchronizacja w tej przeglądarce */
        if (pusteDane(lok)) { wpiszLokalnie(chm); return zgodne(chm, chm.at); }
        if (pusteDane(chm)) return wyslij(sb, lok, chm.at).then(function (at) { return at ? zgodne(lok, at) : krok(sb, proba + 1); });
        zmien({ sync: "konflikt", konflikt: { lokalnie: opis(lok), naKoncie: opis(chm), chm: chm } });
        return;
      }
      /* ta sama osoba zmieniała na dwóch urządzeniach: łączymy bez pytania */
      var razem = polacz(lok, chm);
      return wyslij(sb, razem, chm.at).then(function (at) {
        if (!at) return krok(sb, proba + 1);
        wpiszLokalnie(razem); return zgodne(razem, at);
      });
    });
  }
  function opis(d) {
    var j = json(d.dziennik), k = json(d.konta);
    return {
      transakcje: j && j.trades ? j.trades.filter(function (t) { return t.kontoId !== "demo-apex50"; }).length : 0,
      konta: k && k.konta ? k.konta.length : 0
    };
  }

  /* wybór przy pierwszej synchronizacji: "polacz" | "konto" | "przegladarka" */
  function rozwiaz(wybor) {
    var k = st.konflikt;
    if (!k) return Promise.resolve();
    return laduj().then(function (sb) {
      zmien({ sync: "trwa", konflikt: null });
      var lok = lokalne(), chm = k.chm;
      if (wybor === "konto") { wpiszLokalnie(chm); zgodne(chm, chm.at); return; }
      var d = wybor === "polacz" ? polacz(lok, chm) : lok;
      return wyslij(sb, d, chm.at).then(function (at) {
        if (!at) { zapiszMeta({}); return synchronizuj(); }
        wpiszLokalnie(d); zgodne(d, at);
      });
    }).catch(function (e) { zmien({ sync: "blad", blad: e.message }); });
  }

  /* zmiany w tej przeglądarce wysyłamy kilka sekund po ostatniej edycji */
  var odliczanie = null, obserwator = null;
  function sprawdzZmiany() {
    if (!st.user || st.konflikt || trwa) return;
    var m = meta(), h = skroty(lokalne());
    if (m.user !== st.user.id || h.dziennik !== (m.h || {}).dziennik || h.konta !== (m.h || {}).konta) {
      clearTimeout(odliczanie);
      odliczanie = setTimeout(synchronizuj, 2500);
    }
  }
  function startObserwacji() {
    if (obserwator) return;
    obserwator = setInterval(sprawdzZmiany, 3000);
    document.addEventListener("visibilitychange", function () {
      if (!st.user) return;
      if (document.visibilityState === "hidden") sprawdzZmiany();
      else synchronizuj(); /* powrót do karty: może coś zmieniło się na telefonie */
    });
  }

  /* wylogowanie; usunDane = wyczyść też dziennik i konta z tej przeglądarki (komputer współdzielony) */
  function czysc(usunDane) {
    zapiszMeta({});
    if (usunDane) wpiszLokalnie({ dziennik: null, konta: null });
  }

  /* ---------- przycisk w nagłówku ---------- */
  function przycisk() {
    var nav = document.querySelector(".top .nav");
    if (!nav || nav.querySelector(".konto-btn")) return;
    var a = document.createElement("a");
    a.className = "konto-btn";
    a.href = sciezka("konto/");
    if (NA_STRONIE_KONTA) a.setAttribute("aria-current", "page");
    nav.appendChild(a);
    function rysuj() {
      if (st.user) {
        var e = st.user.email || "", lit = (e.charAt(0) || "?").toUpperCase();
        a.innerHTML = '<span class="konto-av" aria-hidden="true"></span><span class="konto-tx">Moje konto</span>';
        a.firstChild.textContent = lit;
        a.title = e + (st.sync === "blad" ? " · synchronizacja nie działa" : "");
        a.classList.add("zalogowany");
        a.classList.toggle("blad", st.sync === "blad" || st.sync === "konflikt");
      } else {
        a.textContent = "Zaloguj się";
        a.title = "";
        a.classList.remove("zalogowany", "blad");
      }
    }
    sluchacze.push(rysuj);
    rysuj();
    /* teksty "dane zostają w tej przeglądarce" zmieniają się po zalogowaniu */
    var bez = [].slice.call(document.querySelectorAll("[data-bez-konta]"));
    bez.forEach(function (el) { el.setAttribute("data-tekst", el.textContent); });
    function teksty() {
      bez.forEach(function (el) {
        el.textContent = st.user ? "Jesteś zalogowany, więc dziennik zapisuje się też na Twoim koncie i zobaczysz go na innych urządzeniach." : el.getAttribute("data-tekst");
      });
    }
    if (bez.length) { sluchacze.push(teksty); teksty(); }
  }

  /* ---------- start ---------- */
  var gotowe = Promise.resolve();
  if (WLACZONE) {
    var sesjaZapisana = !!ls(KLUCZ_SESJI);
    var wUrl = /access_token=|error_description=|type=recovery/.test(location.hash);
    if (sesjaZapisana) { /* pokaż od razu, że ktoś jest zalogowany, zanim biblioteka się wczyta */
      var zap = json(ls(KLUCZ_SESJI));
      if (zap && zap.user) st.user = zap.user;
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", przycisk); else przycisk();

    if (sesjaZapisana || wUrl || NA_STRONIE_KONTA) {
      gotowe = laduj().then(function (sb) {
        sb.auth.onAuthStateChange(function (zd, sesja) {
          var u = sesja ? sesja.user : null, byl = st.user && st.user.id;
          zmien({ user: u, zdarzenie: zd });
          if (u && (!byl || byl !== u.id || zd === "SIGNED_IN")) { synchronizuj(); startObserwacji(); }
          if (!u) zmien({ sync: "brak", konflikt: null });
        });
        return sb.auth.getSession().then(function (r) {
          var u = r.data && r.data.session ? r.data.session.user : null;
          zmien({ user: u });
          if (u) { startObserwacji(); return synchronizuj(); }
        });
      }).catch(function () {});
    }
  }

  window.ECAuth = {
    gotowe: gotowe,
    wlaczone: function () { return WLACZONE; },
    stan: function () { return st; },
    sluchaj: function (f) { sluchacze.push(f); },
    klient: laduj,
    rozwiaz: rozwiaz,
    syncTeraz: synchronizuj,
    czysc: czysc,
    sciezka: sciezka,
    google: !!CFG.google,
    _polacz: polacz
  };
})();
