/*
  Strona /konto/: logowanie, rejestracja, link z e-maila, nowe hasło i panel konta.
  Sesję i synchronizację prowadzi assets/auth.js (window.ECAuth).
*/
(function () {
  "use strict";
  var A = window.ECAuth, root = document.getElementById("konto-app");
  if (!root) return;
  var $ = function (s, el) { return (el || root).querySelector(s); };
  var widok = /type=recovery/.test(location.hash) ? "nowe-haslo" : "logowanie";
  var komunikat = null; /* { typ: "ok"|"blad", tekst } */

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function msg() { return komunikat ? '<p class="k-msg ' + komunikat.typ + '" role="' + (komunikat.typ === "blad" ? "alert" : "status") + '">' + esc(komunikat.tekst) + "</p>" : ""; }
  function polskiBlad(e) {
    var m = (e && (e.message || e.error_description)) || "";
    if (/invalid login credentials/i.test(m)) return "Nieprawidłowy e-mail albo hasło.";
    if (/email not confirmed/i.test(m)) return "Najpierw potwierdź adres e-mail linkiem, który wysłaliśmy.";
    if (/already registered|already been registered/i.test(m)) return "Konto z tym adresem już istnieje. Zaloguj się albo ustaw nowe hasło.";
    if (/password should be at least|weak password/i.test(m)) return "Hasło jest za słabe. Użyj co najmniej 8 znaków.";
    if (/rate limit|too many|security purposes/i.test(m)) return "Za dużo prób w krótkim czasie. Odczekaj minutę i spróbuj ponownie.";
    if (/invalid email|unable to validate email/i.test(m)) return "Sprawdź adres e-mail.";
    if (/expired|invalid.*(token|link)|otp/i.test(m)) return "Link wygasł albo został już użyty. Poproś o nowy.";
    if (/fetch|network/i.test(m)) return "Brak połączenia z serwerem. Sprawdź internet.";
    return m || "Coś poszło nie tak. Spróbuj ponownie.";
  }
  function ile(n, a, b, c) { var d = n % 10, s = n % 100; return n + " " + (n === 1 ? a : d >= 2 && d <= 4 && (s < 12 || s > 14) ? b : c); }
  function powrot() { return location.origin + location.pathname; }

  /* ---------- widoki ---------- */
  function niedostepne() {
    root.innerHTML = '<div class="k-card"><h2>Konta ruszą wkrótce</h2><p class="muted">Logowanie jeszcze nie działa. Dziennik i menedżer kont możesz używać już teraz bez konta: dane zapisują się w tej przeglądarce, a po założeniu konta przeniesiesz je jednym kliknięciem.</p>' +
      '<p><a class="btn primary" href="' + A.sciezka("dziennik/") + '">Otwórz dziennik</a> <a class="btn link" href="' + A.sciezka("konta/") + '">Moje konta</a></p></div>';
  }

  function formularz() {
    var rej = widok === "rejestracja", link = widok === "link", przyp = widok === "przypomnij";
    var h = '<div class="k-card">';
    if (!przyp) {
      h += '<div class="k-tabs" role="tablist"><button role="tab" data-w="logowanie" aria-selected="' + (!rej) + '">Logowanie</button><button role="tab" data-w="rejestracja" aria-selected="' + rej + '">Załóż konto</button></div>';
    }
    if (przyp) h += '<h2>Ustaw nowe hasło</h2><p class="muted small">Wyślemy link do ustawienia nowego hasła.</p>';
    else if (rej) h += '<h2>Załóż darmowe konto</h2><p class="muted small">Dziennik i konta prop na telefonie i komputerze. To, co masz już w tej przeglądarce, przeniesiemy na konto.</p>';
    else if (link) h += '<h2>Zaloguj się linkiem</h2><p class="muted small">Bez hasła: wyślemy Ci jednorazowy link do logowania.</p>';
    else h += '<h2>Zaloguj się</h2>';
    h += msg();
    h += '<form class="k-form" novalidate>' +
      '<label><span class="flabel">E-mail</span><input type="email" name="email" autocomplete="email" required></label>';
    if (!link && !przyp) {
      h += '<label><span class="flabel">Hasło' + (rej ? " (min. 8 znaków)" : "") + '</span><span class="k-pass"><input type="password" name="haslo" minlength="8" autocomplete="' + (rej ? "new-password" : "current-password") + '" required><button type="button" class="k-show" aria-label="Pokaż hasło">Pokaż</button></span></label>';
    }
    if (rej) {
      h += '<label class="k-check"><input type="checkbox" name="zgoda" required> <span>Akceptuję <a href="' + A.sciezka("regulamin.html") + '" target="_blank">regulamin</a> i zapoznałem się z <a href="' + A.sciezka("polityka-prywatnosci.html#konto") + '" target="_blank">polityką prywatności</a>.</span></label>';
    }
    h += '<button class="btn primary k-submit" type="submit">' + (rej ? "Załóż konto" : link ? "Wyślij link" : przyp ? "Wyślij link" : "Zaloguj się") + "</button></form>";
    if (A.google) h += '<div class="k-or"><span>albo</span></div><button class="btn k-google" data-a="google" type="button">Kontynuuj z Google</button>';
    h += '<p class="k-alt small">';
    if (rej) h += 'Masz już konto? <button class="btn link" data-w="logowanie">Zaloguj się</button>';
    else if (link || przyp) h += '<button class="btn link" data-w="logowanie">Wróć do logowania hasłem</button>';
    else h += '<button class="btn link" data-w="przypomnij">Nie pamiętasz hasła?</button> · <button class="btn link" data-w="link">Zaloguj się linkiem z e-maila</button>';
    h += "</p></div>";
    h += '<p class="small muted k-note">Bez konta wszystko działa tak jak teraz, a dane zostają tylko w tej przeglądarce.</p>';
    root.innerHTML = h;
  }

  function noweHaslo() {
    root.innerHTML = '<div class="k-card"><h2>Ustaw nowe hasło</h2>' + msg() + '<form class="k-form" data-f="nowe"><label><span class="flabel">Nowe hasło (min. 8 znaków)</span><span class="k-pass"><input type="password" name="haslo" minlength="8" autocomplete="new-password" required><button type="button" class="k-show" aria-label="Pokaż hasło">Pokaż</button></span></label><button class="btn primary" type="submit">Zapisz hasło</button></form></div>';
  }

  function data(d) { try { return d.toLocaleString("pl-PL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }

  function panel(s) {
    var u = s.user, k = s.konflikt, h = "";
    h += '<div class="k-card"><div class="k-who"><span class="konto-av big" aria-hidden="true">' + esc((u.email || "?").charAt(0).toUpperCase()) + '</span><div><h2>Moje konto</h2><p class="muted">' + esc(u.email) + "</p></div></div>" + msg();
    if (k) {
      h += '<div class="k-conf" role="alert"><h3>Masz dane w dwóch miejscach</h3><p>W tej przeglądarce: <b>' + ile(k.lokalnie.transakcje, "transakcja", "transakcje", "transakcji") + "</b> i <b>" + ile(k.lokalnie.konta, "konto prop", "konta prop", "kont prop") + "</b>.<br>Na koncie: <b>" + ile(k.naKoncie.transakcje, "transakcja", "transakcje", "transakcji") + "</b> i <b>" + ile(k.naKoncie.konta, "konto prop", "konta prop", "kont prop") + "</b>.</p>" +
        '<div class="k-actions"><button class="btn primary" data-r="polacz">Połącz jedno z drugim</button><button class="btn" data-r="konto">Użyj danych z konta</button><button class="btn" data-r="przegladarka">Zostaw dane z tej przeglądarki</button></div>' +
        '<p class="small muted">Połączenie zachowa wszystkie transakcje i konta z obu miejsc. Pozostałe opcje nadpiszą drugą stronę.</p></div>';
    }
    var syncTxt = { trwa: "Synchronizuję…", ok: "Zsynchronizowano" + (s.ostatnio ? " " + data(s.ostatnio) : ""), blad: "Synchronizacja nie działa: " + (s.blad || ""), konflikt: "Czeka na Twój wybór powyżej", brak: "Łączę…" }[s.sync] || "";
    h += '<div class="k-sync ' + esc(s.sync) + '"><span class="dot" aria-hidden="true"></span><span>' + esc(syncTxt) + '</span><button class="btn link" data-a="sync">Synchronizuj teraz</button></div>';
    h += '<p class="small muted">Dziennik i menedżer kont zapisują się na Twoim koncie automatycznie, kilka sekund po każdej zmianie. Zaloguj się na telefonie, a zobaczysz te same dane.</p>';
    h += '<div class="k-links"><a class="btn primary" href="' + A.sciezka("dziennik/") + '">Dziennik</a><a class="btn" href="' + A.sciezka("konta/") + '">Moje konta prop</a></div></div>';

    h += '<div class="k-card"><h3>Ustawienia</h3>' +
      '<details><summary>Zmień hasło</summary><form class="k-form" data-f="nowe"><label><span class="flabel">Nowe hasło (min. 8 znaków)</span><input type="password" name="haslo" minlength="8" autocomplete="new-password" required></label><button class="btn sm" type="submit">Zapisz hasło</button></form></details>' +
      '<details><summary>Pobierz moje dane</summary><p class="small muted">Plik JSON ze wszystkim, co trzymamy na Twoim koncie.</p><button class="btn sm" data-a="eksport">Pobierz plik</button></details>' +
      '<details><summary>Wyloguj się</summary><label class="k-check"><input type="checkbox" id="k-wyczysc"> <span>Usuń też dziennik i konta z tej przeglądarki (komputer współdzielony). Na koncie zostaną.</span></label><button class="btn sm" data-a="wyloguj">Wyloguj się</button></details>' +
      '<details class="k-danger"><summary>Usuń konto</summary><p class="small">Usuniemy konto i wszystkie dane zapisane na nim. Tego nie da się cofnąć. Dane w tej przeglądarce zostaną.</p><label><span class="flabel">Wpisz USUŃ, aby potwierdzić</span><input id="k-usun" autocomplete="off"></label><button class="btn sm k-bad" data-a="usun">Usuń konto na zawsze</button></details>' +
      "</div>";
    root.innerHTML = h;
  }

  function rysuj() {
    if (!A || !A.wlaczone()) return niedostepne();
    var s = A.stan();
    if (widok === "nowe-haslo" && (s.user || /type=recovery/.test(location.hash))) return noweHaslo();
    if (s.user) return panel(s);
    if (widok === "nowe-haslo") widok = "logowanie";
    formularz();
  }

  /* ---------- akcje ---------- */
  function zajety(btn, tak) { if (btn) { btn.disabled = tak; btn.classList.toggle("busy", tak); } }
  function pokaz(typ, tekst) { komunikat = { typ: typ, tekst: tekst }; rysuj(); }

  root.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    if (t.classList.contains("k-show")) {
      var inp = t.previousElementSibling, ukryte = inp.type === "password";
      inp.type = ukryte ? "text" : "password"; t.textContent = ukryte ? "Ukryj" : "Pokaż";
      t.setAttribute("aria-label", ukryte ? "Ukryj hasło" : "Pokaż hasło");
      return;
    }
    if (t.dataset.w) { widok = t.dataset.w; komunikat = null; rysuj(); var f = $("input[name=email]"); if (f) f.focus(); return; }
    if (t.dataset.r) { A.rozwiaz(t.dataset.r); return; }
    var a = t.dataset.a;
    if (!a) return;
    A.klient().then(function (sb) {
      if (a === "sync") return A.syncTeraz();
      if (a === "google") return sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: powrot() } });
      if (a === "wyloguj") {
        var wyczysc = $("#k-wyczysc") && $("#k-wyczysc").checked;
        zajety(t, true);
        return A.syncTeraz().then(function () { return sb.auth.signOut(); }).then(function () {
          A.czysc(wyczysc); widok = "logowanie";
          pokaz("ok", wyczysc ? "Wylogowano. Dane z tej przeglądarki usunięte, na koncie zostały." : "Wylogowano. Dane w tej przeglądarce zostały.");
        });
      }
      if (a === "eksport") {
        return sb.from("user_data").select("*").maybeSingle().then(function (r) {
          if (r.error) throw r.error;
          var plik = new Blob([JSON.stringify({ email: A.stan().user.email, dane: r.data }, null, 2)], { type: "application/json" });
          var l = document.createElement("a"); l.href = URL.createObjectURL(plik); l.download = "edgecapital-moje-dane.json"; l.click();
          setTimeout(function () { URL.revokeObjectURL(l.href); }, 2000);
        });
      }
      if (a === "usun") {
        if (($("#k-usun").value || "").trim().toUpperCase() !== "USUŃ") return pokaz("blad", "Wpisz USUŃ, aby potwierdzić usunięcie konta.");
        zajety(t, true);
        return sb.rpc("usun_moje_konto").then(function (r) {
          if (r.error && /PGRST202|could not find the function/i.test((r.error.code || "") + " " + (r.error.message || ""))) throw new Error("Usuwanie konta z poziomu strony jeszcze nie działa. Napisz na kontakt@edgecapital.pl, a usuniemy je w ciągu 14 dni.");
          if (r.error) throw r.error;
          return sb.auth.signOut({ scope: "local" });
        }).then(function () { A.czysc(false); widok = "logowanie"; pokaz("ok", "Konto i dane na nim zostały usunięte."); });
      }
    }).catch(function (err) { zajety(t, false); pokaz("blad", polskiBlad(err)); });
  });

  root.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector("[type=submit]");
    var email = f.email ? f.email.value.trim() : "", haslo = f.haslo ? f.haslo.value : "";
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return pokaz("blad", "Sprawdź adres e-mail.");
    if (f.haslo && haslo.length < 8) return pokaz("blad", "Hasło musi mieć co najmniej 8 znaków.");
    if (f.zgoda && !f.zgoda.checked) return pokaz("blad", "Zaakceptuj regulamin, aby założyć konto.");
    zajety(btn, true);
    A.klient().then(function (sb) {
      if (f.dataset.f === "nowe") {
        return sb.auth.updateUser({ password: haslo }).then(function (r) {
          if (r.error) throw r.error;
          history.replaceState(null, "", location.pathname);
          widok = "logowanie"; pokaz("ok", "Hasło zmienione.");
        });
      }
      if (widok === "rejestracja") {
        return sb.auth.signUp({ email: email, password: haslo, options: { emailRedirectTo: powrot(), data: { zgoda_regulamin: new Date().toISOString() } } }).then(function (r) {
          if (r.error) throw r.error;
          if (r.data && r.data.user && r.data.user.identities && !r.data.user.identities.length) throw new Error("already registered");
          if (!r.data.session) pokaz("ok", "Gotowe. Wysłaliśmy link na " + email + ". Kliknij go, aby potwierdzić adres i się zalogować.");
        });
      }
      if (widok === "link") {
        return sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: powrot(), shouldCreateUser: false } }).then(function (r) {
          if (r.error && !/signups not allowed|not found/i.test(r.error.message)) throw r.error;
          pokaz("ok", "Jeśli konto z adresem " + email + " istnieje, wysłaliśmy na niego link do logowania.");
        });
      }
      if (widok === "przypomnij") {
        return sb.auth.resetPasswordForEmail(email, { redirectTo: powrot() }).then(function (r) {
          if (r.error) throw r.error;
          pokaz("ok", "Jeśli konto z adresem " + email + " istnieje, wysłaliśmy link do ustawienia nowego hasła.");
        });
      }
      return sb.auth.signInWithPassword({ email: email, password: haslo }).then(function (r) { if (r.error) throw r.error; komunikat = null; });
    }).catch(function (err) { zajety(btn, false); pokaz("blad", polskiBlad(err)); });
  });

  if (A) {
    A.sluchaj(function (s) {
      if (s.zdarzenie === "PASSWORD_RECOVERY") widok = "nowe-haslo";
      if (root.contains(document.activeElement) && document.activeElement.matches("input")) return; /* nie przerywaj pisania */
      rysuj();
    });
    if (/error_description=/.test(location.hash)) {
      var p = new URLSearchParams(location.hash.slice(1));
      komunikat = { typ: "blad", tekst: polskiBlad({ message: p.get("error_description") }) };
      history.replaceState(null, "", location.pathname);
    }
  }
  rysuj();
})();
