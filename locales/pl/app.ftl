brand-tagline = konwerter i remapper MIDI perkusji
nav-converter = Konwerter
nav-note-maps = Mapy nut
nav-drum-maps = Mapy perkusji
section-guide-label = Jak używać
section-guide-heading = Jak konwertować MIDI perkusji
section-faq-label = FAQ
section-faq-heading = Najczęściej zadawane pytania
section-issue-label = Zgłoś problem
section-issue-heading = Zgłoś problem
section-contact-label = Kontakt
section-contact-heading = Kontakt
section-terms-label = Warunki
section-terms-heading = Warunki korzystania
skip-to-content = Przejdź do treści
nav-main = Główna
nav-site = Witryna
lang-menu-label = Język
lang-load-failed = Nie udało się wczytać wersji: { $language }. Sprawdź połączenie z internetem i spróbuj ponownie.
error-unknown-engine =
    Nieznana wtyczka { $role ->
        [source] źródłowa
       *[target] docelowa
    } „{ $id }”
error-bad-midi = Konwerter nie może odczytać tego pliku — to chyba nie jest MIDI
error-no-such-part = Ten plik nie ma nut w partii wybranej jako perkusja
error-bad-preset = To nie jest plik presetu
error-bad-overrides = Nie udało się odczytać zmian nut
error-bad-missing = Nieznane ustawienie brakujących instrumentów
error-internal = Coś poszło nie tak
error-wasm-unavailable = Nie udało się wczytać konwertera
error-detail = Szczegóły: { $detail }
blocker-files-and-engines = Dodaj plik .mid i wybierz obie wtyczki
blocker-files = Najpierw dodaj plik .mid
blocker-engines = Wybierz wtyczkę źródłową i docelową
channel-auto = Auto
channel-all = Wszystkie kanały
channel-number = { $channel }
channel-hint-auto = kanał 10 lub jedyna partia z nutami · w innym razie wybierasz ty
channel-hint-all = konwertowany jest każdy kanał
channel-hint-one = konwertowany jest tylko kanał { $channel }
missing-nearest = Zastąp
missing-drop = Usuń
missing-hint-nearest = zastępowane podobnym instrumentem
missing-hint-drop = usuwane z pliku
missing-hint-moved =
    { $count ->
        [0] nic nie jest zastępowane
        [one] { $count } instrument zastąpiony
        [few] { $count } instrumenty zastąpione
       *[many] { $count } instrumentów zastąpionych
    }
missing-hint-dropped =
    { $count ->
        [0] nic nie jest usuwane
        [one] { $count } instrument usunięty
        [few] { $count } instrumenty usunięte
       *[many] { $count } instrumentów usuniętych
    }
files-unreadable =
    Nie udało się odczytać: { $names } — wybierz { $count ->
        [one] go
       *[other] je
    } ponownie.
preset-skipped =
    { $count ->
        [one] { $count } zmiana w „{ $name }” używa instrumentu, którego ta wersja nie zna; pominięto.
        [few] { $count } zmiany w „{ $name }” używają instrumentów, których ta wersja nie zna; pominięto.
       *[many] { $count } zmian w „{ $name }” używa instrumentów, których ta wersja nie zna; pominięto.
    }
import-failed = Nie udało się zaimportować { $file }: { $error }
import-at-cap = Nie udało się zaimportować { $file }: więcej presetów się nie zmieści (maks. { $cap })
presets-unsaved = Nie udało się zapisać presetów: pamięć przeglądarki jest pełna lub zablokowana. Znikną po odświeżeniu strony.
import-done = Zaimportowano „{ $name }”.
import-done-skipped =
    Zaimportowano „{ $name }” (pominięto { $count ->
        [one] { $count } zmianę
        [few] { $count } zmiany
       *[many] { $count } zmian
    }).
edit-line = { $drum }: { $now } (domyślnie { $byDefault })
edit-more = +{ $count } więcej
app-intro = Konwertuj MIDI perkusji między GetGood Drums, EZdrummer, Superior Drummer 3, Addictive Drums 2, General MIDI, Guitar Pro i ponad 120 innymi wtyczkami. Wszystko dzieje się w przeglądarce — pliki nigdzie nie są wysyłane.
app-loading = Wczytywanie konwertera…
convert-error = Błąd: { $error }
notice-dismiss = Zamknij
channel-label = Kanał perkusji
channel-tip-title = Które nuty są konwertowane
channel-tip = Auto konwertuje kanał 10 — kanał perkusji General MIDI — i zostawia inne instrumenty w spokoju; pozostałe kanały ścieżki perkusji są proponowane po konwersji. Plik bez kanału 10 konwertuje swoją jedyną partię z nutami albo pyta, które partie to perkusja. Pyta też, gdy wtyczka docelowa nie ma instrumentu dla żadnej nuty z kanału 10, a inne partie mają nuty. Wybierz kanał lub Wszystkie, aby konwertować według kanału.
missing-label = Brakujące instrumenty
missing-tip-title = Gdy wtyczce docelowej brakuje instrumentu
missing-tip = Zastąp wstawia zamiast niego najbardziej podobny instrument wtyczki docelowej — China zamienia się w crash, Tom 4 w Tom 3. Usuń po prostu wyrzuca jego nuty z pliku. Ghost notes, rimshoty i inne warianty gry na instrumencie, który jest we wtyczce docelowej, zawsze zamieniają się w zwykłe uderzenie w ten instrument. Tomy są rozkładane po kolei na tomy docelowej wtyczki, więc przejścia zachowują swoje wysokości.
unrecognized-label = Nierozpoznane nuty
unrecognized-tip-title = Gdy wtyczka źródłowa nie zna nuty
unrecognized-tip = Niektórych nut z pliku może nie być w mapie wtyczki źródłowej — na przykład partii napisanej dla innego zestawu. Usuń wyrzuca je z pliku. Zostaw bez zmian zostawia każdą na jej numerze nuty, gdzie gra instrument, który ma tam wtyczka docelowa. Raport pokazuje je w obu przypadkach, razem z instrumentem, który gra zostawiona nuta.
unrecognized-remove = Usuń
unrecognized-keep = Zostaw bez zmian
unrecognized-hint-remove = usuwane z pliku
unrecognized-hint-keep = zostają na swoich numerach nut
edited-review =
    { $count ->
        [one] { $count } instrument zmieniony
        [few] { $count } instrumenty zmienione
       *[many] { $count } instrumentów zmienionych
    } — przejrzyj zmiany
edited-review-saved =
    { $count ->
        [one] { $count } instrument zmieniony
        [few] { $count } instrumenty zmienione
       *[many] { $count } instrumentów zmienionych
    } z presetu { $name } — przejrzyj zmiany
edited-review-unsaved =
    { $count ->
        [one] { $count } instrument zmieniony, niezapisany w { $name }
        [few] { $count } instrumenty zmienione, niezapisane w { $name }
       *[many] { $count } instrumentów zmienionych, niezapisanych w { $name }
    } — przejrzyj zmiany
edited-differ =
    { $count ->
        [one] { $count } instrument różni się
        [few] { $count } instrumenty różnią się
       *[many] { $count } instrumentów różni się
    } od domyślnego mapowania
edited-click = Kliknij, aby przejrzeć lub przywrócić.
edited-count = zmienione: { $count }
edited-count-unsaved = zmienione: { $count } · niezapisane
octave-label = Oktawy zaczynają się od
octave-tip-title = Tylko nazwy oktaw
octave-tip = Określa, w której oktawie leży nuta MIDI 0, aby nazwy nut zgadzały się z DAW. Zmienia tylko to, co widać na ekranie — nuty w pliku zostają bez zmian.
canon-picker-label = Instrument dla { $note }
canon-picker-heading = ŹRÓDŁO · { $note }
close = Zamknij
dropzone-heading = UPUŚĆ .MID
dropzone-presets = lub wyeksportowany preset (.json)
convert-running = mapowanie
convert-button = Konwertuj
convert-button-ready =
    { $count ->
        [one] Konwertuj 1 plik
        [few] Konwertuj { $count } pliki
       *[many] Konwertuj { $count } plików
    } dla { $target }
settings-heading = Ustawienia
engine-from = ŹRÓDŁO
engine-to = CEL
engine-swap = Zamień źródło i cel
engine-choose = Wybierz wtyczkę perkusyjną…
engine-picker-heading = Wybierz wtyczkę: { $side }
engine-taken = { $engine } to już wtyczka: { $side }.
filter-clear = Wyczyść filtr
note-picker-label = Nuta docelowa dla { $drum }
note-picker-heading = CEL · { $drum }
source-picker-label = Nuta źródłowa dla { $drum }
source-picker-heading = WEJŚCIE · { $drum }
mid-badge = MID
plan-error = Nie udało się wczytać edytora nut: { $error }
plan-error-reset = Przywróć zmiany
crash-heading = Coś poszło nie tak
crash-body = Wystąpił błąd, z którym konwerter nie mógł sobie poradzić. Zwykle pomaga odświeżenie strony — a jeśli błąd wraca, jeden z zapisanych presetów może być uszkodzony.
crash-reload = Odśwież
crash-reset = Wyczyść zapisane dane…
crash-reset-confirm = Usunąć zapisane presety, ulubione i ustawienia?
crash-reset-do = Usuń i odśwież
cancel = Anuluj
saved-group = Zapisane mapowania
saved-heading = ZAPISANE
edit-back = ← Wstecz
edit-heading = Edycja nut
edit-advanced = Zaawansowane — przypisz nuty źródłowe
summary-matched =
    { $coverage ->
        [all]
            { $total ->
                [1] Jedyny instrument { $source } ma odpowiednik w { $target }
               *[other] Każdy z { $matched } instrumentów { $source } ma odpowiednik w { $target }
            }
       *[some]
            { $total ->
                [one] { $matched } z { $total } instrumentu { $source } ma odpowiednik w { $target }
               *[other] { $matched } z { $total } instrumentów { $source } ma odpowiednik w { $target }
            }
    }; { $moved ->
        [0] żaden nie zmienia nuty
        [one] { $moved } przechodzi na nową nutę
        [few] { $moved } przechodzą na nowe nuty
       *[other] { $moved } przechodzi na nowe nuty
    }
summary-edit-tip-title = Dopracuj każdy instrument
summary-edit-tip = Przypisz dowolny instrument do innej nuty docelowej — wybierz go z listy instrumentów albo z pianina. Zmiany obowiązują w konwersji i można je zapisać jako preset.
summary-edit = Edytuj pojedyncze nuty →
summary-rack-label = Pobierz rack Abletona dla { $source } → { $target } (.adg)
summary-rack = Rack Abletona
summary-rack-tip-title = Graj na żywo w Abletonie
summary-rack-tip = MIDI Effect Rack dla Live 11 i 12. Wstaw go przed { $target }, a MIDI z { $source } zagra dobrze, bez konwertowania pliku. Uwzględnia zmiany nut i ustawienie Brakujące instrumenty.
rack-saved = Zapisano rack: { $file }. Przeciągnij go na ścieżkę MIDI, przed { $target }. W klipie każdy wiersz pokazuje instrument i nutę, którą teraz gra.
rack-saved-dropped =
    Zapisano rack: { $file }. Przeciągnij go na ścieżkę MIDI, przed { $target }. { $count ->
        [one] { $count } instrument, którego brakuje w { $target }, nie ma w klipie nazwy wiersza, tylko nutę taką jak D1, i milknie.
        [few] { $count } instrumenty, których brakuje w { $target }, nie mają w klipie nazwy wiersza, tylko nutę taką jak D1, i milkną.
       *[many] { $count } instrumentów, których brakuje w { $target }, nie ma w klipie nazwy wiersza, tylko nutę taką jak D1, i milknie.
    }
rack-failed = Nie udało się utworzyć racka: { $error }
missing-detail-moved = Zastąpione innym instrumentem
missing-detail-dropped = Usunięte z pliku
detail-edit = Zmień w edytorze nut →
summary-detail-heading =
    { $total ->
        [one] { $total } instrument w tej mapie
        [few] { $total } instrumenty w tej mapie
        [many] { $total } instrumentów w tej mapie
       *[other] { $total } instrumentu w tej mapie
    }
summary-detail-moved = na nowej nucie
summary-detail-same = już na właściwej nucie
summary-detail-variant = na podobnym wariancie
summary-detail-swapped = zastąpione innym instrumentem
summary-detail-dropped = usunięte
summary-detail-unplayed = brak we wtyczce źródłowej
summary-reason-same = ta sama nuta w obu wtyczkach
summary-reason-variant = brak dokładnego odpowiednika w { $target } — gra wariant tego samego instrumentu
summary-reason-swapped = brak odpowiednika w { $target } — gra najbliższy instrument
summary-reason-dropped = brak odpowiednika w { $target }
summary-reason-unplayed = brak nuty w { $source }
row-extras-dropped =
    { $count ->
        [one] Jeszcze { $count } nuta źródłowa gra { $drum }: { $notes }. Żadna nie ma celu.
        [few] Jeszcze { $count } nuty źródłowe grają { $drum }: { $notes }. Żadna nie ma celu.
       *[many] Jeszcze { $count } nut źródłowych gra { $drum }: { $notes }. Żadna nie ma celu.
    }
row-extras =
    { $count ->
        [one] Jeszcze { $count } nuta źródłowa gra { $drum }: { $notes }. Obie trafiają na { $target }.
        [few] Jeszcze { $count } nuty źródłowe grają { $drum }: { $notes }. Wszystkie trafiają na { $target }.
       *[many] Jeszcze { $count } nut źródłowych gra { $drum }: { $notes }. Wszystkie trafiają na { $target }.
    }
row-reset = Przywróć { $drum }
edit-filter-label = Filtruj instrumenty
edit-filter-placeholder = filtruj instrumenty…
library-filter-placeholder = szukaj…
edit-show = Pokaż
edit-show-all = Wszystkie { $count }
edit-show-changed = Zmienione { $count }
edit-show-issues = Problemy { $count }
edit-actions = Akcje edycji
edit-changes =
    { $count ->
        [0] Brak zmian
        [one] { $count } zmiana
        [few] { $count } zmiany
       *[many] { $count } zmian
    }
edit-reset-all = Przywróć wszystko
edit-done = Gotowe
row-no-source = brak źródła
row-dropped = usunięty
row-chain-hint = W { $target } nie ma { $drum }, więc gra { $standIn }. Zmiana kieruje { $standIn } na { $landed }. Kliknij, aby przejść do { $standIn }.
rows-drum = INSTRUMENT
rows-source = ŹRÓDŁO
rows-target = CEL
rows-plays = GRA
rows-none = Żaden instrument nie pasuje
rows-reassigned = { $note } było { $from } — teraz gra { $drum }
preset-tip-title = Użyj tego mapowania ponownie
preset-tip = Zapisuje parę ŹRÓDŁO→CEL i zmiany nut jako przycisk na ekranie głównym — jedno kliknięcie wczytuje je ponownie. Zapisane tylko w tej przeglądarce.
preset-update-open = Zaktualizuj preset
preset-save-open = Zapisz jako preset
preset-name = Nazwa presetu
preset-update = Zaktualizuj
preset-save-new = Zapisz nowy
preset-save = Zapisz
preset-exists = Preset dla { $pair } już istnieje.
preset-at-cap = Więcej presetów się nie zmieści: maksymalnie { $cap }.
source-unassigned = — nieprzypisane
source-unmapped = niezmapowane
source-clear = Usuń nutę źródłową { $note }
source-add-label = Dodaj nutę źródłową
source-add-placeholder = dodaj nutę 0–127
source-add = dodaj
source-add-invalid = Wpisz numer nuty od 0 do 127
library-group = Wtyczka: { $side }
library-filter = Filtruj wtyczki: { $side }
library-hint = Pisz, aby filtrować. Strzałki przesuwają, Enter wybiera, Ctrl+Enter dodaje do ulubionych lub z nich usuwa.
library-list = Wtyczki: { $side }
library-favourites = Ulubione
library-all = Wszystkie wtyczki
library-none = brak wyników
files-skipped = Pominięto { $names } — można dodać tylko pliki .mid i wyeksportowane presety (.json)
files-failed-reason =
    { $reason ->
        [unreadable] nieczytelny
        [parts] nie wybrano partii
       *[other] błąd
    }
files-replaced =
    { $count ->
        [one] Zastąpiono { $names } plikiem, który właśnie dodano.
        [few] Zastąpiono { $names } plikami, które właśnie dodano.
       *[other] Zastąpiono { $names } plikami, które właśnie dodano.
    }
files-drop = Upuść jeden lub kilka plików .mid w dowolnym miejscu
files-choose = Wybierz pliki
files-presets = Wyeksportowane pliki presetów (.json) można upuścić lub wybrać tak samo.
files-sample = Wypróbuj na przykładowym rytmie
files-sample-needs-from = Najpierw wybierz wtyczkę źródłową
files-remove = Usuń { $name }
files-add-more = + dodaj więcej
files-clear = wyczyść wszystko
step-file = Twój plik perkusji
step-engines = Z jednego układu perkusji na inny
step-convert = Konwertuj
step-done = gotowe
files-sample-lead = Nie masz pliku pod ręką?
handoff-lead = Pracujesz na komputerze? Wyślij sobie tę stronę.
handoff-share = Wyślij tę stronę
handoff-copied = Skopiowano link
handoff-failed = Skopiuj ten adres:
chip-rename = Zmień nazwę
chip-duplicate = Duplikuj
chip-export = Eksportuj
chip-rack = Rack Abletona
chip-delete = Usuń
chip-rename-label = Zmień nazwę { $name }
chip-rename-save = Zapisz nazwę
chip-rename-cancel = Anuluj zmianę nazwy
chip-overrides =
    { $count ->
        [one] { $count } zmiana
        [few] { $count } zmiany
       *[many] { $count } zmian
    }
chip-unavailable = wtyczka niedostępna
chip-edit = Edytuj nuty dla { $name }
chip-more = Więcej akcji dla { $name }
chip-at-cap = brak miejsca na presety
done-tag-converted =
    { $count ->
        [one] { $count } nuta przekonwertowana
        [few] { $count } nuty przekonwertowane
       *[many] { $count } nut przekonwertowanych
    }
done-tag-nothing = nic nie przekonwertowano
done-tag-approximated = zastąpione: { $count }
done-tag-dropped = usunięte: { $count }
done-tag-unrecognized = nierozpoznane: { $count }
done-tag-untouched = bez zmian na innych kanałach: { $count }
done-tag-failed = błędy: { $count }
done-file-approximated = zast.: { $count }
done-file-dropped = usun.: { $count }
done-file-unrecognized = nierozp.: { $count }
done-file-clean = bez strat
done-badge =
    { $tone ->
        [danger] Ostrzeżenie
       *[accent] Gotowe
    }
done-heading =
    { $count ->
        [one] { $count } plik przekonwertowany
        [few] { $count } pliki przekonwertowane
       *[many] { $count } plików przekonwertowanych
    } → { $target }
done-edited =
    { $count ->
        [one] { $count } instrument zmieniony
        [few] { $count } instrumenty zmienione
       *[many] { $count } instrumentów zmienionych
    }
done-download-one = ↓ Pobierz .mid
done-download-zip = ↓ Pobierz pliki: { $count } (.zip)
done-files = Przekonwertowane pliki
done-file-download = ↓ .mid
tip-link = Postaw mi kawę
tip-ask = Robię Drumverter sam, po godzinach. Jeśli zaoszczędził trochę ręcznego przestawiania nut, kawa pomoże, żeby dalej był darmowy i bez reklam.
tip-amounts = Wesprzyj projekt
tip-other = Inna kwota
update-region = Nowa wersja
update-ready = Drumverter ma nową wersję.
update-needed = Ta karta działa na starszej wersji Drumverter, a potrzebnej jej części już nie ma. Odśwież stronę, aby kontynuować.
update-loss = Po odświeżeniu dodane pliki znikną.
update-keeps = Zapisane presety i ustawienia zostaną.
update-loss-presets = Presety z tej wizyty też znikną.
update-reload = Odśwież
done-view-report = Zobacz raport →
done-convert-more = Nowa konwersja
done-convert-more-hint = Kolejny plik? Wtyczki i ustawienia zostają bez zmian.
done-report-mapping = Błędne mapowanie? Zgłoś
done-lost-many =
    { $lost ->
        [one] Do pliku nie trafiła { $lost } z { $read } nut.
        [few] Do pliku nie trafiły { $lost } z { $read } nut.
       *[many] Do pliku nie trafiło { $lost } z { $read } nut.
    }
done-removed =
    { $count ->
        [one] W mapie { $source } brakuje { $count } nuty z pliku, więc ją usunięto. Złe źródło?
       *[other] W mapie { $source } brakuje { $count } nut z pliku, więc je usunięto. Złe źródło?
    }
done-kept =
    { $count ->
        [one] W mapie { $source } brakuje { $count } nuty z pliku, więc została na swoim numerze nuty. Złe źródło?
       *[other] W mapie { $source } brakuje { $count } nut z pliku, więc zostały na swoich numerach nut. Złe źródło?
    }
done-kept-plays =
    { $count ->
        [one] { $count } z nich gra teraz instrument wtyczki { $target }: { $list }.
        [few] { $count } z nich grają teraz instrumenty wtyczki { $target }: { $list }.
       *[other] { $count } z nich gra teraz instrumenty wtyczki { $target }: { $list }.
    }
done-pick-source = Wybierz inne źródło
done-assign-notes = Przypisz nuty
done-convert-from = Konwertuj ponownie, źródło: { $engine }
done-read-as = Odczytano według mapy { $source }.
done-back-to = Wróć: { $previous }
done-left-out = Pominięto { $file }: nie wybrano jego partii perkusji.
done-left-out-pick = Wybierz partie perkusji
done-damaged-file = Plik { $file } był uszkodzony: brakowało jego części, a wszystko, co w nim zostało, przekonwertowano.
done-damage-track-cut-bar = Ścieżka { $track } urywa się w takcie { $bar }; reszty nie było w pliku.
done-damage-track-cut-tick = Ścieżka { $track } urywa się na ticku { $tick }; reszty nie było w pliku.
done-damage-tracks-missing = Plik deklaruje { $declared } ścieżek; udało się odczytać tylko { $read }.
error-needs-parts = Najpierw wybierz partie perkusji w tym pliku.
parts-question = Które partie { $file } to perkusja?
parts-why = Nic w nim nie jest na kanale 10, zwykłym kanale perkusji, a { $count } partii ma nuty. Zaznacz każdą partię perkusji; reszta zostaje bez zmian.
parts-why-unplayed =
    { $count ->
        [one] Kanał 10 ma { $count } nutę, a wtyczka { $target } nie ma dla niej instrumentu. Zaznacz każdą partię perkusji; reszta zostaje bez zmian.
        [few] Kanał 10 ma { $count } nuty, a wtyczka { $target } nie ma dla nich instrumentu. Zaznacz każdą partię perkusji; reszta zostaje bez zmian.
       *[other] Kanał 10 ma { $count } nut, a wtyczka { $target } nie ma dla nich instrumentu. Zaznacz każdą partię perkusji; reszta zostaje bez zmian.
    }
parts-plays-as = Co każda zagrałaby jako { $source }:
parts-track-named = Ścieżka „{ $name }” · kanał { $channel }
parts-track-unnamed = Ścieżka { $track } · kanał { $channel }
parts-notes =
    { $count ->
        [one] { $count } nuta
        [few] { $count } nuty
        [many] { $count } nut
       *[other] { $count } nuty
    }
parts-unknown = { $count } nieznanych
parts-more = +{ $count } więcej
parts-same-as = Zaznacz te same ścieżki co w { $file }
blocker-parts = Zaznacz powyżej partie perkusji, aby przekonwertować
convert-ready-now =
    { $count ->
        [one] Konwertuj { $count } gotowy plik
        [few] Konwertuj { $count } gotowe pliki
        [many] Konwertuj { $count } gotowych plików
       *[other] Konwertuj gotowe pliki: { $count }
    }
done-offer =
    { $count ->
        [one] { $count } nuta na { $part } w { $file } została bez zmian, obok perkusji na kanale 10.
        [few] { $count } nuty na { $part } w { $file } zostały bez zmian, obok perkusji na kanale 10.
        [many] { $count } nut na { $part } w { $file } zostało bez zmian, obok perkusji na kanale 10.
       *[other] Nuty na { $part } w { $file } ({ $count }) zostały bez zmian, obok perkusji na kanale 10.
    }
done-offer-convert = Konwertuj też je
source-fit-missing =
    { $missed ->
        [all]
            { $hits ->
                [one] Wtyczka { $source } nie zna jedynej nuty z pliku.
               *[other] Wtyczka { $source } nie zna żadnej z { $hits } nut z pliku.
            }
       *[some] Wtyczka { $source } nie zna { $missing } z { $hits } nut z pliku.
    }
source-fit-all = Wtyczka { $engine } zna wszystkie nuty.
source-fit-some = Wtyczka { $engine } zna { $count } z nich.
source-use = Użyj { $engine }
source-fit-target =
    { $known ->
        [all] Wtyczka { $target } zna wszystkie nuty: plik może już być w jej mapie.
       *[some] Wtyczka { $target } zna { $count } z nich: plik może już być w jej mapie.
    }
source-target-fits =
    { $known ->
        [all] Wtyczka { $target } zna wszystkie nuty: plik może już być w jej mapie. { $swap }
       *[some] Wtyczka { $target } zna { $count } z nich: plik może już być w jej mapie. { $swap }
    }
source-swap = Konwertuj odwrotnie: { $target } → { $source }
source-ask =
    { $lacks ->
        [kick] Wtyczka { $source } nie znajduje w pliku Kick i nie zna { $missing } z { $hits } nut.
        [snare] Wtyczka { $source } nie znajduje w pliku Snare i nie zna { $missing } z { $hits } nut.
       *[kickAndSnare] Wtyczka { $source } nie znajduje w pliku ani Kick, ani Snare i nie zna { $missing } z { $hits } nut.
    }
source-ask-switch = Konwertuj jako { $engine }
source-ask-pick = Wybierz inne źródło
source-ask-anyway = Konwertuj mimo to
drop-missing = Usuń brakujące instrumenty i konwertuj ponownie
report-dropped = Usunięte
report-approximated = Zastąpione
report-unrecognized = Nierozpoznane
report-dropped-hint = { $target } nie ma takiego instrumentu
report-approximated-hint = zastąpione podobnym instrumentem
report-unrecognized-hint = brak w mapie { $source } — usunięte z pliku
report-unrecognized-hint-kept = brak w mapie { $source } — zostawione na swoich numerach nut
report-kept-plays = gra { $drum } we wtyczce { $target }
report-kept-free = wtyczka { $target } nie ma tu instrumentu
report-pick-target = Wybierz cel →
report-assign = Przypisz →
report-across =
    { $summary } w { $count ->
        [one] { $count } pliku
       *[other] { $count } plikach
    }
report-contact = Błędne mapowanie lub brak wtyczki? Otwórz { $issue } lub napisz na { $email }.
report-contact-issue = zgłoszenie na GitHubie
report-unchanged = Bez zmian
report-unchanged-hint = inne ścieżki / kanały
report-unchanged-entry = Nuty na innych ścieżkach lub kanałach — zostają bez zmian
report-channel = Kanał perkusji →
report-nothing = Nic nie przekonwertowano
report-nothing-channel = — brak nut na wybranym kanale perkusji. Wybierz inny kanał perkusji lub Wszystkie.
report-nothing-notes = — w tym pliku nie znaleziono nut perkusji.
report-clean = Konwersja bez strat
report-clean-detail = — każdy instrument zmapowany bezpośrednio na { $target }.
report-heading = Raport konwersji
converter-title = Drumverter — darmowy konwerter i remapper MIDI perkusji
maps-popular = Popularne konwersje
maps-pair-link = { $source } na { $target }
