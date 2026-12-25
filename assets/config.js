/*
  Ustawienia strony do uzupełnienia.

  ALERTY E-MAIL (newsletter), dostawca Kit (kit.com)
  1. Audience growth → Landing Pages & Forms → New → Form → Inline. W Settings → Confirmation email zaznacz
     „Send confirmation email”, a „Auto-confirm new subscribers” zostaw odznaczone. Potem Save & Publish.
  2. action: https://app.kit.com/forms/<numer formularza>/subscriptions (numer jest w adresie edytora formularza).
  Dopóki action jest pusty, formularz pokazuje „Zapisy ruszą wkrótce” i nic nie wysyła.
  Po włączeniu zapisz się własnym adresem i sprawdź, czy przyszedł mail z potwierdzeniem: strona nie widzi
  odpowiedzi Kit, więc nie pokaże błędu, jeśli action jest zły.

  ADMINISTRATOR DANYCH (do polityki prywatności): nazwa, NIP (pokazywany jako „Edge Capital, NIP …”) i adres e-mail do kontaktu w sprawie danych.
*/
window.EC_CONFIG = {
  newsletter: { action: "https://app.kit.com/forms/10383196/subscriptions" },
  administrator: { nazwa: "", nip: "9452187622", email: "kontakt@edgecapital.pl" }
};
