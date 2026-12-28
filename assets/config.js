/*
  Ustawienia strony do uzupełnienia.

  ALERTY E-MAIL (newsletter), dostawca Kit (kit.com)
  1. Audience growth → Landing Pages & Forms → New → Form → Inline. W Settings → Confirmation email zaznacz
     „Send confirmation email”, a „Auto-confirm new subscribers” zostaw odznaczone. Potem Save & Publish.
  2. action: https://app.kit.com/forms/<numer formularza>/subscriptions (numer jest w adresie edytora formularza).
  Dopóki action jest pusty, formularz pokazuje „Zapisy ruszą wkrótce” i nic nie wysyła.
  Po włączeniu zapisz się własnym adresem i sprawdź, czy przyszedł mail z potwierdzeniem: strona nie widzi
  odpowiedzi Kit, więc nie pokaże błędu, jeśli action jest zły.

  KONTA UŻYTKOWNIKÓW (logowanie, rejestracja, synchronizacja dziennika i kont) – Supabase.
  Instrukcja krok po kroku: supabase/README.md. Wklej tu adres projektu (Project URL) i klucz publiczny
  (Publishable key, zaczyna się od sb_publishable_, albo starszy "anon"). Ten klucz jest jawny z założenia.
  NIGDY nie wklejaj tu klucza tajnego (Secret key / service_role).
  google: true dopiero po włączeniu logowania Google w Supabase (Authentication → Sign In / Providers).
  Pusty supabaseUrl wyłącza logowanie: znika przycisk, a /konto/ pokazuje „Konta ruszą wkrótce”.

  ADMINISTRATOR DANYCH (do polityki prywatności): nazwa, NIP (pokazywany jako „Edge Capital, NIP …”) i adres e-mail do kontaktu w sprawie danych.
*/
window.EC_CONFIG = {
  konta: { supabaseUrl: "https://hahzeyxirqyirybulzod.supabase.co", supabaseKey: "sb_publishable_ySkczOxvhuY7QGeGvMQEyQ_UDdmvJ1G", google: false },
  newsletter: { action: "https://app.kit.com/forms/10383196/subscriptions" },
  administrator: { nazwa: "", nip: "", email: "kontakt@edgecapital.pl" }
};
