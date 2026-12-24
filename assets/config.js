/*
  Ustawienia strony do uzupełnienia.

  ALERTY E-MAIL (newsletter)
  Zapisy włączą się same dopiero, gdy będą wpisane: provider, action i wszystkie dane administratora (niżej).
  Do tego czasu formularz pokazuje „Zapisy ruszą wkrótce” i nic nie wysyła.

  provider: "kit" (kit.com)
    1. Audience growth → Landing Pages & Forms → New → Form → Inline. W Settings → Confirmation email włącz mail
       potwierdzający i zostaw wyłączone automatyczne potwierdzanie nowych osób (auto-confirm). Potem Save & Publish.
    2. action: https://app.kit.com/forms/<numer formularza>/subscriptions (numer jest w adresie edytora formularza).
  provider: "brevo" (brevo.com)
    Uwaga: regulamin Brevo wyklucza treści związane z forexem. Przed startem potrzebna jest ich pisemna zgoda.
    1. Marketing → Forms → Sign-up → Full page/embedded, potwierdzenie: „Double confirmation email”, bez pola Captcha.
    2. Share → HTML: action to adres https://….sibforms.com/serve/… z tego kodu.

  Po włączeniu zapisz się własnym adresem i sprawdź, czy przyszedł mail z potwierdzeniem: strona nie widzi
  odpowiedzi dostawcy, więc nie pokaże błędu, jeśli action jest zły.

  ADMINISTRATOR DANYCH: pokazujemy go tylko w polityce prywatności i regulaminie (assets/administrator.js).
  Wszędzie indziej używamy samej marki „Edge Capital”. Dane pojawią się na stronie, gdy wypełnione są wszystkie pola.
*/
window.EC_CONFIG = {
  newsletter: { provider: "kit", action: "" },
  administrator: { nazwa: "", adres: "", nip: "", email: "" }
};
