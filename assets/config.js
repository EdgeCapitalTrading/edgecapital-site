/*
  Ustawienia strony do uzupełnienia.

  NEWSLETTER (alerty o promocjach)
  Polecany dostawca: Brevo (darmowy plan: do 100 000 kontaktów, 300 maili dziennie).
  1. Załóż konto na brevo.com, utwórz listę „Alerty promocji”.
  2. Kontakty → Formularze → Utwórz formularz zapisu, włącz double opt-in (potwierdzenie mailem).
  3. W kroku „Udostępnij” wybierz kod HTML, znajdź w nim <form ... action="https://....sibforms.com/serve/...">
     i wklej ten adres poniżej jako action.
  Alternatywa: MailerLite (darmowo do 500 subskrybentów). Wtedy provider: "mailerlite",
  a action to adres z kodu formularza: https://assets.mailerlite.com/jsonp/<konto>/forms/<id>/subscribe

  Dopóki action jest pusty, formularz pokazuje „Zapisy ruszą wkrótce” i nic nie wysyła.

  ADMINISTRATOR DANYCH (do polityki prywatności): nazwa, NIP (pokazywany jako „Edge Capital, NIP …”) i adres e-mail do kontaktu w sprawie danych.
*/
window.EC_CONFIG = {
  newsletter: { provider: "brevo", action: "" },
  administrator: { nazwa: "", nip: "9452187622", email: "kontakt@edgecapital.pl" }
};
