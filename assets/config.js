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

  KONTA UŻYTKOWNIKÓW (logowanie, rejestracja, synchronizacja dziennika i kont) – Supabase.
  Instrukcja krok po kroku: supabase/README.md. Wklej tu adres projektu (Project URL) i klucz publiczny
  (Publishable key, zaczyna się od sb_publishable_, albo starszy "anon"). Ten klucz jest jawny z założenia.
  NIGDY nie wklejaj tu klucza tajnego (Secret key / service_role).
  google: true dopiero po włączeniu logowania Google w Supabase (Authentication → Sign In / Providers).
  Dopóki supabaseUrl jest pusty, na stronie nie ma przycisku logowania, a /konto/ pokazuje „Konta ruszą wkrótce”.

  ADMINISTRATOR DANYCH (do polityki prywatności): nazwa, NIP (pokazywany jako „Edge Capital, NIP …”) i adres e-mail do kontaktu w sprawie danych.
*/
window.EC_CONFIG = {
  konta: { supabaseUrl: "", supabaseKey: "", google: false },
  newsletter: { provider: "brevo", action: "" },
  administrator: { nazwa: "", nip: "9452187622", email: "kontakt@edgecapital.pl" }
};
