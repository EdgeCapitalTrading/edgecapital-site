/*
  Cloudflare Worker: licznik kliknięć edgecapital.pl. Kod działa w Cloudflare, ten plik to jego kopia.
  Zapisuje tylko sumy: dzień (czas polski), rodzaj zdarzenia, firma, podstrona, liczba. Nie zapisuje IP, przeglądarki ani godziny.
  Potrzebuje bazy D1 podpiętej jako DB (Worker „licznik”, baza „edgecapital-licznik” w UE). Logi Workera (Observability) mają zostać wyłączone.

  CREATE TABLE IF NOT EXISTS zdarzenia (
    dzien TEXT NOT NULL, typ TEXT NOT NULL, firma TEXT NOT NULL, strona TEXT NOT NULL, ile INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (dzien, typ, firma, strona)
  );
*/
const ZRODLA = ["https://edgecapital.pl", "https://www.edgecapital.pl"];
const TYPY = ["klik", "kod", "zapis"];

export default {
  async fetch(req, env) {
    if (req.method !== "POST" || !ZRODLA.includes(req.headers.get("Origin"))) return new Response(null, { status: 404 });
    let z;
    try {
      const t = await req.text();
      if (t.length > 300) throw 0;
      z = JSON.parse(t);
    } catch { return new Response(null, { status: 400 }); }
    const { typ, firma, strona } = z || {};
    const ok = TYPY.includes(typ) &&
      typeof firma === "string" && (typ === "zapis" ? firma === "" : /^[\w .()&-]{2,40}$/.test(firma)) &&
      typeof strona === "string" && /^\/[\w./-]{0,80}$/.test(strona);
    if (!ok) return new Response(null, { status: 400 });
    const dzien = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
    try {
      await env.DB.prepare(
        "INSERT INTO zdarzenia (dzien, typ, firma, strona, ile) VALUES (?1, ?2, ?3, ?4, 1) ON CONFLICT (dzien, typ, firma, strona) DO UPDATE SET ile = ile + 1"
      ).bind(dzien, typ, firma, strona.replace(/index\.html$/, "")).run();
    } catch { return new Response(null, { status: 503 }); }
    return new Response(null, { status: 204 });
  }
};
