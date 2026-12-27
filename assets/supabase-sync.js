/*
  EdgeCapital – logowanie i synchronizacja dziennika z Supabase.
  Dane lokalne (localStorage) działają bez konta. Po zalogowaniu magic linkiem
  payload dziennika + menedżera kont zapisuje się w tabeli public.user_data
  (jeden wiersz JSON na użytkownika, dostęp tylko do własnego wiersza dzięki RLS).
  Publishable key jest kluczem publicznym; bezpieczeństwo zapewniają polityki RLS.
  Konfiguracja panelu: tools/SUPABASE.md, schemat: tools/supabase-schema.sql.
*/
(function (root) {
  "use strict";

  var SUPABASE_URL = "https://hahzeyxirqyirybulzod.supabase.co";
  var SUPABASE_KEY = "sb_publishable_ySkczOxvhuY7QGeGvMQEyQ_UDdmvJ1G";
  var CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
  var KEY_LOCAL_TS = "ec_sync_local_updated_at";

  /* ---------- decyzja o konflikcie (czysta logika, testowalna) ---------- */
  function hasData(payload) {
    if (!payload || typeof payload !== "object") return false;
    var j = payload.journal, k = payload.konta;
    if (j && ((j.trades && j.trades.length) || (j.accounts && j.accounts.length))) return true;
    if (k && k.konta && k.konta.length) return true;
    return false;
  }
  /* Zwraca "cloud" (pobierz z chmury), "local" (wgraj lokalne) albo "none". */
  function chooseWinner(localPayload, localTs, cloudRow) {
    var cloudPayload = cloudRow ? cloudRow.data : null;
    var cloudTs = cloudRow && cloudRow.updated_at ? Date.parse(cloudRow.updated_at) : 0;
    var localHas = hasData(localPayload), cloudHas = hasData(cloudPayload);
    if (!localHas && !cloudHas) return "none";
    if (cloudHas && !localHas) return "cloud";
    if (localHas && !cloudHas) return "local";
    return cloudTs > (localTs || 0) ? "cloud" : "local";
  }

  /* ---------- klient ---------- */
  var client = null, clientPromise = null;
  function loadClient() {
    if (client) return Promise.resolve(client);
    if (clientPromise) return clientPromise;
    clientPromise = new Promise(function (resolve, reject) {
      function make() {
        try {
          client = root.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
          resolve(client);
        } catch (e) { reject(e); }
      }
      if (root.supabase && root.supabase.createClient) return make();
      var s = document.createElement("script");
      s.src = CDN;
      s.onload = make;
      s.onerror = function () { clientPromise = null; reject(new Error("Nie udało się wczytać biblioteki Supabase.")); };
      document.head.appendChild(s);
    });
    return clientPromise;
  }

  var hooks = null; /* { getPayload, applyPayload, onStatus } */
  var user = null;
  var pushTimer = null;
  var applying = false;

  function status(state, msg) {
    if (hooks && hooks.onStatus) hooks.onStatus(state, msg, user);
  }
  function localTs() {
    try { return parseInt(root.localStorage.getItem(KEY_LOCAL_TS), 10) || 0; } catch (e) { return 0; }
  }
  function setLocalTs(ts) {
    try { root.localStorage.setItem(KEY_LOCAL_TS, String(ts)); } catch (e) {}
  }

  function pushNow() {
    if (!user || !hooks) return Promise.resolve(false);
    return loadClient().then(function (sb) {
      var payload = hooks.getPayload();
      payload.savedAt = new Date().toISOString();
      return sb.from("user_data").upsert({ user_id: user.id, data: payload, updated_at: payload.savedAt })
        .then(function (res) {
          if (res.error) throw res.error;
          setLocalTs(Date.parse(payload.savedAt));
          status("ok", "Zsynchronizowano z kontem.");
          return true;
        });
    }).catch(function () {
      status("error", "Brak synchronizacji. Dane zapisane lokalnie w przeglądarce.");
      return false;
    });
  }

  function pullAndMerge() {
    if (!user || !hooks) return Promise.resolve(false);
    status("sync", "Synchronizuję z kontem…");
    return loadClient().then(function (sb) {
      return sb.from("user_data").select("data, updated_at").eq("user_id", user.id).maybeSingle();
    }).then(function (res) {
      if (res.error) throw res.error;
      var row = res.data || null;
      var winner = chooseWinner(hooks.getPayload(), localTs(), row);
      if (winner === "cloud") {
        applying = true;
        try { hooks.applyPayload(row.data); } finally { applying = false; }
        setLocalTs(Date.parse(row.updated_at) || Date.now());
        status("ok", "Pobrano dane z konta.");
      } else if (winner === "local") {
        return pushNow();
      } else {
        status("ok", "Konto połączone. Dane zapiszą się na koncie po pierwszej zmianie.");
      }
      return true;
    }).catch(function () {
      status("error", "Brak synchronizacji. Dane zapisane lokalnie w przeglądarce.");
      return false;
    });
  }

  function onSession(session) {
    var next = session && session.user ? session.user : null;
    var changed = (next && next.id) !== (user && user.id);
    user = next;
    if (!user) { status("out", ""); return; }
    status("in", "");
    if (changed) pullAndMerge();
  }

  var ECSync = {
    chooseWinner: chooseWinner,
    hasData: hasData,
    user: function () { return user; },
    init: function (h) {
      hooks = h;
      loadClient().then(function (sb) {
        sb.auth.onAuthStateChange(function (_event, session) { onSession(session); });
        return sb.auth.getSession();
      }).then(function (res) {
        onSession(res && res.data ? res.data.session : null);
      }).catch(function () {
        status("error", "Brak synchronizacji. Dane zapisane lokalnie w przeglądarce.");
      });
    },
    signIn: function (email) {
      return loadClient().then(function (sb) {
        return sb.auth.signInWithOtp({
          email: email,
          options: { emailRedirectTo: root.location.origin + root.location.pathname }
        });
      }).then(function (res) {
        if (res.error) throw res.error;
        return true;
      });
    },
    signOut: function () {
      return loadClient().then(function (sb) { return sb.auth.signOut(); })
        .then(function () { onSession(null); return true; });
    },
    /* Wywoływane po każdej zmianie danych lokalnych. */
    notifyLocalChange: function () {
      if (applying) return;
      setLocalTs(Date.now());
      if (!user) return;
      status("sync", "Zapisuję na koncie…");
      clearTimeout(pushTimer);
      pushTimer = setTimeout(pushNow, 2000);
    }
  };

  root.ECSync = ECSync;
  if (typeof module !== "undefined" && module.exports) module.exports = ECSync;
})(typeof window !== "undefined" ? window : globalThis);
