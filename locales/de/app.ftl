brand-tagline = Drum-MIDI konvertieren & umbelegen
nav-converter = Konverter
nav-note-maps = Notenbelegungen
nav-drum-maps = DAW-Drum-Maps
section-guide-label = Anleitung
section-guide-heading = So konvertieren Sie Drum-MIDI
section-faq-label = FAQ
section-faq-heading = Häufige Fragen
section-issue-label = Problem melden
section-issue-heading = Problem melden
section-contact-label = Kontakt
section-contact-heading = Kontakt
section-terms-label = Nutzungsbedingungen
section-terms-heading = Nutzungsbedingungen
skip-to-content = Zum Inhalt springen
nav-main = Hauptnavigation
nav-site = Website
lang-menu-label = Sprache
lang-load-failed = { $language } konnte nicht geladen werden. Prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal.
error-unknown-engine =
    Unbekanntes { $role ->
        [source] Quell
       *[target] Ziel
    }-Plugin „{ $id }“
error-bad-midi = Der Konverter kann diese Datei nicht lesen – sie sieht nicht nach MIDI aus
error-no-such-part = Diese Datei hat keine Noten auf einem als Drums gewählten Part
error-bad-preset = Das ist keine Preset-Datei
error-bad-overrides = Die Notenänderungen konnten nicht gelesen werden
error-bad-missing = Unbekannte Einstellung für fehlende Instrumente
error-internal = Etwas ist schiefgelaufen
error-wasm-unavailable = Der Konverter konnte nicht geladen werden
error-detail = Details: { $detail }
blocker-files-and-engines = { "." }mid-Datei hinzufügen und beide Plugins wählen
blocker-files = Erst eine .mid-Datei hinzufügen
blocker-engines = Plugins für VON und NACH wählen
channel-auto = Auto
channel-all = Alle Kanäle
channel-number = { $channel }
channel-hint-auto = Kanal 10 oder der einzige Part mit Noten · sonst wählen Sie
channel-hint-all = alle Kanäle werden konvertiert
channel-hint-one = nur Kanal { $channel } wird konvertiert
missing-nearest = Ersetzen
missing-drop = Entfernen
missing-hint-nearest = werden durch das ähnlichste Instrument ersetzt
missing-hint-drop = werden aus der Datei entfernt
missing-hint-moved =
    { $count ->
        [0] nichts wird ersetzt
        [one] { $count } Instrument wird ersetzt
       *[other] { $count } Instrumente werden ersetzt
    }
missing-hint-dropped =
    { $count ->
        [0] nichts wird entfernt
        [one] { $count } Instrument wird entfernt
       *[other] { $count } Instrumente werden entfernt
    }
files-unreadable =
    { $count ->
        [one] { $names } konnte nicht gelesen werden – bitte wählen Sie die Datei noch einmal aus.
       *[other] { $names } konnten nicht gelesen werden – bitte wählen Sie die Dateien noch einmal aus.
    }
preset-skipped =
    { $count ->
        [one] { $count } Änderung in „{ $name }“ übersprungen: Das Instrument kennt diese Version nicht.
       *[other] { $count } Änderungen in „{ $name }“ übersprungen: Diese Instrumente kennt diese Version nicht.
    }
import-failed = { $file } konnte nicht importiert werden: { $error }
import-at-cap = { $file } konnte nicht importiert werden: Kein Platz für weitere Presets, maximal { $cap }
presets-unsaved = Presets konnten nicht gespeichert werden: Der Speicher des Browsers ist voll oder gesperrt. Nach dem Neuladen sind sie weg.
presets-unreadable = Einige Ihrer gespeicherten Presets konnten nicht gelesen werden und fehlen deshalb in der Liste. Sie wurden nicht gelöscht.
import-done = Preset „{ $name }“ importiert.
import-done-skipped =
    Preset „{ $name }“ importiert ({ $count ->
        [one] { $count } Änderung
       *[other] { $count } Änderungen
    } übersprungen).
edit-line = { $drum }: { $now } (Standard: { $byDefault })
edit-more = +{ $count } weitere
app-intro = Konvertieren Sie Drum-MIDI zwischen GetGood Drums, EZdrummer, Superior Drummer 3, Addictive Drums 2, General MIDI, Guitar Pro und über 120 weiteren Drum-Plugins. Alles läuft in Ihrem Browser – Ihre Dateien werden nirgendwohin hochgeladen.
app-loading = Konverter wird geladen…
convert-error = Fehler: { $error }
notice-dismiss = Schließen
channel-label = Drum-Kanal
channel-tip-title = Welche Noten konvertiert werden
channel-tip = „Auto“ konvertiert Kanal 10 – den Drum-Kanal in General MIDI – und lässt andere Spuren unberührt; hat eine Drum-Spur auch auf anderen Kanälen Noten, können Sie diese nach dem Konvertieren hinzunehmen. Gibt es keinen Kanal 10, wird der einzige Part mit Noten konvertiert; bei mehreren fragt der Konverter, welche davon die Drums sind. Er fragt auch, wenn das Ziel-Plugin für keine Note auf Kanal 10 ein Instrument hat und andere Parts Noten enthalten. Um nach Kanal zu konvertieren, wählen Sie einen Kanal oder „Alle Kanäle“.
missing-label = Fehlende Instrumente
missing-tip-title = Wenn das Ziel-Plugin ein Instrument nicht hat
missing-tip = „Ersetzen“ nimmt stattdessen das ähnlichste Instrument im Ziel-Plugin – etwa ein Crash statt eines China, Tom 3 statt Tom 4. „Entfernen“ lässt die Noten weg. Fehlt nur eine Spieltechnik wie Ghost Notes oder Rimshots, wird daraus immer ein normaler Schlag auf dasselbe Instrument. Toms werden der Reihe nach auf die Toms des Ziel-Plugins verteilt, damit in Fills hohe Toms hoch und tiefe tief bleiben.
unrecognized-label = Unbekannte Noten
unrecognized-tip-title = Wenn das Quell-Plugin eine Note nicht kennt
unrecognized-tip = Manche Noten einer Datei stehen nicht in der Notenbelegung des Quell-Plugins – etwa, wenn der Part für ein anderes Kit geschrieben wurde. „Entfernen“ lässt sie weg. „Unverändert lassen“ behält ihre Notennummer bei; sie spielen dann, was im Ziel-Plugin auf dieser Nummer liegt. Der Bericht führt sie in beiden Fällen auf, bei beibehaltenen Noten auch das Instrument, das sie spielen.
unrecognized-remove = Entfernen
unrecognized-keep = Unverändert lassen
unrecognized-hint-remove = werden aus der Datei entfernt
unrecognized-hint-keep = bleiben auf ihren Notennummern
edited-review =
    { $count ->
        [one] { $count } Instrument
       *[other] { $count } Instrumente
    } geändert – Änderungen ansehen
edited-review-saved =
    { $count ->
        [one] { $count } Instrument
       *[other] { $count } Instrumente
    } geändert (Preset { $name }) – Änderungen ansehen
edited-review-unsaved =
    { $count ->
        [one] { $count } Instrument
       *[other] { $count } Instrumente
    } geändert, nicht in { $name } gespeichert – Änderungen ansehen
edited-differ =
    { $count ->
        [one] { $count } Instrument weicht
       *[other] { $count } Instrumente weichen
    } von der Standardzuordnung ab
edited-click = Klicken zum Ansehen oder Zurücksetzen.
edited-count = { $count } geändert
edited-count-unsaved = { $count } geändert · nicht gespeichert
octave-label = Oktaven beginnen bei
octave-tip-title = Ändert nur die Notennamen
octave-tip = Legt fest, in welcher Oktave die MIDI-Note 0 liegt, damit die Notennamen zu Ihrer DAW passen. Die Noten in der Datei bleiben, wie sie sind.
canon-picker-label = Instrument für { $note }
canon-picker-heading = QUELLE · { $note }
close = Schließen
dropzone-heading = { "." }MID ABLEGEN
dropzone-presets = oder ein exportiertes Preset (.json)
convert-running = wird konvertiert
convert-button = Konvertieren
convert-button-ready =
    { $count ->
        [one] 1 Datei
       *[other] { $count } Dateien
    } für { $target } konvertieren
settings-heading = Einstellungen
engine-from = VON
engine-to = NACH
engine-swap = VON und NACH tauschen
engine-choose = Drum-Plugin wählen…
engine-picker-heading = Plugin für { $side } wählen
engine-taken = { $engine } ist schon das Plugin für { $side }.
filter-clear = Filter löschen
note-picker-label = Zielnote für { $drum }
note-picker-heading = ZIEL · { $drum }
source-picker-label = Quellnote für { $drum }
source-picker-heading = EINGANG · { $drum }
mid-badge = MID
plan-error = Der Noten-Editor konnte nicht geladen werden: { $error }
plan-error-reset = Änderungen zurücksetzen
crash-heading = Etwas ist schiefgelaufen
crash-body = Der Konverter ist auf einen Fehler gestoßen und kommt nicht weiter. Meist hilft es, die Seite neu zu laden. Passiert das immer wieder, ist womöglich ein gespeichertes Preset beschädigt.
crash-reload = Neu laden
crash-reset = Gespeicherte Daten zurücksetzen…
crash-reset-confirm = Gespeicherte Presets, Favoriten und Einstellungen löschen?
crash-reset-do = Löschen und neu laden
cancel = Abbrechen
saved-group = Gespeicherte Zuordnungen
saved-heading = PRESETS
edit-back = ← Zurück
edit-heading = Noten bearbeiten
edit-advanced = Erweitert – Quellnoten neu zuweisen
summary-matched =
    { $coverage ->
        [all]
            { $total ->
                [one] Das Instrument aus { $source } hat ein Gegenstück in { $target }
               *[other] Alle { $matched } Instrumente aus { $source } haben ein Gegenstück in { $target }
            }
       *[some]
            { $total ->
                [one] In { $target } gibt es ein Gegenstück für { $matched } von { $total } Instrument aus { $source }
               *[other] In { $target } gibt es ein Gegenstück für { $matched } von { $total } Instrumenten aus { $source }
            }
    }; { $moved ->
        [0] keines wechselt die Note
        [one] { $moved } wechselt die Note
       *[other] { $moved } wechseln die Note
    }
summary-edit-tip-title = Instrumente einzeln anpassen
summary-edit-tip = Sie können jedem Instrument eine andere Zielnote geben – in der Instrumentenliste oder auf der Klaviatur. Die Änderungen gelten für die Konvertierung und lassen sich als Preset speichern.
summary-edit = Einzelne Noten bearbeiten →
summary-rack-label = Ableton-Rack für { $source } → { $target } herunterladen (.adg)
summary-rack = Ableton-Rack
summary-rack-tip-title = Live in Ableton spielen
summary-rack-tip = Ein MIDI Effect Rack für Live 11 und 12. Setzen Sie es vor { $target }, dann klingt MIDI für { $source } richtig, ganz ohne Dateien zu konvertieren. Es berücksichtigt Ihre Notenänderungen und die Einstellung „Fehlende Instrumente“.
rack-saved = Rack gespeichert: { $file }. Ziehen Sie es auf die MIDI-Spur, vor { $target }. In einem Clip zeigt jede Zeile das Instrument und die Note, die es jetzt spielt.
rack-saved-dropped =
    Rack gespeichert: { $file }. Ziehen Sie es auf die MIDI-Spur, vor { $target }. { $count ->
        [one] Ein Instrument, das in { $target } fehlt, bleibt stumm; seine Zeile zeigt im Clip statt eines Namens nur eine Note wie D1.
       *[other] { $count } Instrumente, die in { $target } fehlen, bleiben stumm; ihre Zeilen zeigen im Clip statt eines Namens nur eine Note wie D1.
    }
rack-failed = Das Rack konnte nicht erstellt werden: { $error }
missing-detail-moved = Durch ein anderes Instrument ersetzt
missing-detail-dropped = Aus der Datei entfernt
detail-edit = Im Noten-Editor ändern →
summary-detail-heading =
    { $total ->
        [one] { $total } Instrument in dieser Zuordnung
       *[other] { $total } Instrumente in dieser Zuordnung
    }
summary-detail-moved = auf neuer Note
summary-detail-same = schon auf der richtigen Note
summary-detail-variant = auf ähnlicher Variante
summary-detail-swapped = durch anderes Instrument ersetzt
summary-detail-dropped = entfernt
summary-detail-unplayed = nicht im Quell-Plugin
summary-reason-same = gleiche Note in beiden Plugins
summary-reason-variant = kein exaktes Gegenstück in { $target } – eine Variante desselben Instruments spielt
summary-reason-swapped = kein Gegenstück in { $target } – das ähnlichste Instrument spielt stattdessen
summary-reason-dropped = kein Gegenstück in { $target }, daher entfernt
summary-reason-unplayed = keine Note in { $source }
row-extras-dropped =
    { $count ->
        [one] Auch { $count } weitere Quellnote spielt { $drum }: { $notes }. Eine Zielnote gibt es nicht.
       *[other] Auch { $count } weitere Quellnoten spielen { $drum }: { $notes }. Eine Zielnote gibt es nicht.
    }
row-extras =
    { $count ->
        [one] Auch { $count } weitere Quellnote spielt { $drum }: { $notes }. Beide landen auf { $target }.
       *[other] Auch { $count } weitere Quellnoten spielen { $drum }: { $notes }. Alle landen auf { $target }.
    }
row-reset = { $drum } zurücksetzen
edit-filter-label = Instrumente filtern
edit-filter-placeholder = Instrumente filtern…
library-filter-placeholder = filtern…
edit-show = Anzeigen
edit-show-all = Alle { $count }
edit-show-changed = Geändert { $count }
edit-show-issues = Probleme { $count }
edit-actions = Aktionen
edit-changes =
    { $count ->
        [0] Keine Änderungen
        [one] { $count } Änderung
       *[other] { $count } Änderungen
    }
edit-reset-all = Alle zurücksetzen
edit-done = Fertig
row-no-source = keine Quelle
row-dropped = entfernt
row-chain-hint = In { $target } fehlt { $drum }, daher spielt { $standIn }. Ihre Änderung legt { $standIn } auf { $landed }. Klicken Sie, um zu { $standIn } zu springen.
rows-drum = INSTRUMENT
rows-source = QUELLE
rows-target = ZIEL
rows-plays = SPIELT
rows-none = Keine passenden Instrumente
rows-reassigned = { $note } war { $from } – spielt jetzt { $drum }
preset-tip-title = Zuordnung für später speichern
preset-tip = Speichert VON→NACH samt Ihren Notenänderungen als Schaltfläche auf der Startseite – ein Klick, und alles ist wieder geladen. Bleibt nur in diesem Browser.
preset-update-open = Preset aktualisieren
preset-save-open = Als Preset speichern
preset-name = Preset-Name
preset-update = Aktualisieren
preset-save-new = Als neues speichern
preset-save = Speichern
preset-exists = Für { $pair } gibt es schon ein Preset.
preset-at-cap = Kein Platz für weitere Presets: maximal { $cap }.
source-unassigned = — nicht zugewiesen
source-unmapped = ohne Zuordnung
source-clear = Quellnote { $note } entfernen
source-add-label = Quellnote hinzufügen
source-add-placeholder = Note 0–127
source-add = hinzufügen
source-add-invalid = Geben Sie eine Notennummer von 0 bis 127 ein
library-group = Plugin: { $side }
library-filter = Plugins filtern: { $side }
library-hint = Tippen zum Filtern. Pfeiltasten zum Blättern, Enter zum Auswählen, Strg+Enter setzt oder entfernt einen Favoriten.
library-list = Plugins: { $side }
library-favourites = Favoriten
library-all = Alle Plugins
library-none = keine Treffer
files-added = Hinzugefügt: { $names }.
files-skipped = { $names } übersprungen – nur .mid-Dateien und exportierte Presets (.json) sind möglich
drop-empty = Nichts hinzugefügt: Es wurde keine Datei abgelegt. Wenn Sie einen Clip aus Ihrer DAW gezogen haben, exportieren Sie ihn zuerst als .mid-Datei.
files-failed-reason =
    { $reason ->
        [unreadable] nicht lesbar
        [parts] Parts nicht gewählt
       *[other] fehlgeschlagen
    }
files-replaced =
    { $count ->
        [one] { $names } wurde durch die eben hinzugefügte Datei ersetzt.
       *[other] { $names } wurden durch die eben hinzugefügten Dateien ersetzt.
    }
files-drop = { "." }mid-Dateien oder einen Ordner irgendwo ablegen
files-choose = Dateien auswählen
files-presets = Exportierte Presets (.json) können Sie genauso ablegen oder auswählen.
files-sample = Mit einem Beispiel-Groove ausprobieren
files-sample-needs-from = Erst ein Plugin für VON wählen
files-remove = { $name } entfernen
files-add-more = + hinzufügen
files-clear = alle entfernen
step-file = Ihre Drum-Datei
step-engines = Von einer Notenbelegung zur anderen
step-convert = Konvertieren
step-done = erledigt
files-sample-lead = Keine Datei zur Hand?
handoff-lead = Arbeiten Sie am Computer? Schicken Sie sich diese Seite.
handoff-share = Seite senden
handoff-copied = Link kopiert
handoff-failed = Kopieren Sie diese Adresse:
chip-rename = Umbenennen
chip-duplicate = Duplizieren
chip-export = Exportieren
chip-rack = Ableton-Rack
chip-delete = Löschen
chip-rename-label = { $name } umbenennen
chip-rename-save = Namen speichern
chip-rename-cancel = Umbenennen abbrechen
chip-overrides =
    { $count ->
        [one] { $count } Änderung
       *[other] { $count } Änderungen
    }
chip-unavailable = Plugin nicht verfügbar
chip-edit = Noten für { $name } bearbeiten
chip-more = Weitere Aktionen für { $name }
chip-at-cap = kein Platz für weitere Presets
done-tag-converted =
    { $count ->
        [one] { $count } Note konvertiert
       *[other] { $count } Noten konvertiert
    }
done-tag-nothing = nichts konvertiert
done-tag-approximated = { $count } ersetzt
done-tag-dropped = { $count } entfernt
done-tag-unrecognized = { $count } unbekannt
done-tag-untouched = { $count } auf anderen Kanälen unverändert
done-tag-failed = { $count } fehlgeschlagen
done-file-approximated = { $count } ersetzt
done-file-dropped = { $count } entfernt
done-file-unrecognized = { $count } unbek.
done-file-clean = verlustfrei
done-badge =
    { $tone ->
        [danger] Warnung
       *[accent] Fertig
    }
done-heading =
    { $count ->
        [one] { $count } Datei
       *[other] { $count } Dateien
    } konvertiert → { $target }
done-edited =
    { $count ->
        [one] { $count } Instrument geändert
       *[other] { $count } Instrumente geändert
    }
done-download-one = ↓ .mid herunterladen
done-download-zip = ↓ { $count } Dateien herunterladen (.zip)
done-files = Konvertierte Dateien
done-file-download = ↓ .mid
tip-link = Kaffee spendieren
tip-ask = Ich entwickle Drumverter allein in meiner Freizeit. Hat es Ihnen Arbeit beim Umbelegen erspart? Mit einem Kaffee bleibt es kostenlos und werbefrei.
tip-amounts = Drumverter unterstützen
tip-other = Anderer Betrag
update-region = Neue Version
update-ready = Eine neue Version von Drumverter ist da.
update-needed = Dieser Tab nutzt eine ältere Version von Drumverter, von der ein benötigter Teil nicht mehr verfügbar ist. Laden Sie die Seite neu, um weiterzumachen.
update-loss = Beim Neuladen werden die hinzugefügten Dateien entfernt.
update-keeps = Gespeicherte Presets und Einstellungen bleiben erhalten.
update-loss-presets = Presets aus dieser Sitzung gehen ebenfalls verloren.
update-reload = Neu laden
done-view-report = Bericht anzeigen →
done-convert-more = Weitere konvertieren
done-convert-more-hint = Nächste Datei? Plugins und Einstellungen bleiben, wie sie sind.
done-report-mapping = Falsche Zuordnung? Melden
done-lost-many =
    { $lost ->
        [one] { $lost } von { $read } Noten wurde nicht in die Datei übernommen.
       *[other] { $lost } von { $read } Noten wurden nicht in die Datei übernommen.
    }
done-removed =
    { $count ->
        [one] { $count } Note Ihrer Datei ist nicht in der Notenbelegung von { $source } und wurde deshalb entfernt. Falsche Quelle?
       *[other] { $count } Noten Ihrer Datei sind nicht in der Notenbelegung von { $source } und wurden deshalb entfernt. Falsche Quelle?
    }
done-kept =
    { $count ->
        [one] { $count } Note Ihrer Datei ist nicht in der Notenbelegung von { $source } und bleibt deshalb auf ihrer Notennummer. Falsche Quelle?
       *[other] { $count } Noten Ihrer Datei sind nicht in der Notenbelegung von { $source } und bleiben deshalb auf ihren Notennummern. Falsche Quelle?
    }
done-kept-plays =
    { $count ->
        [one] { $count } davon spielt jetzt ein Instrument von { $target }: { $list }.
       *[other] { $count } davon spielen jetzt Instrumente von { $target }: { $list }.
    }
done-pick-source = Andere Quelle wählen
done-assign-notes = Noten zuweisen
done-convert-from = Erneut von { $engine } konvertieren
done-read-as = Mit der Notenbelegung von { $source } gelesen.
done-back-to = Zurück zu { $previous }
done-left-out = { $file } wurde ausgelassen: Es sind keine Drum-Parts gewählt.
done-left-out-pick = Drum-Parts wählen
done-damaged-file = { $file } war beschädigt: Ein Teil fehlte, alles Übrige wurde konvertiert.
done-damage-track-cut-bar = Spur { $track } endet in Takt { $bar }; der Rest fehlte in der Datei.
done-damage-track-cut-tick = Spur { $track } endet bei Tick { $tick }; der Rest fehlte in der Datei.
done-damage-tracks-missing = Laut Datei sind es { $declared } Spuren, lesbar waren nur { $read }.
error-needs-parts = Wählen Sie zuerst die Drum-Parts dieser Datei.
parts-question = Welche Parts von { $file } sind die Drums?
parts-why = Auf Kanal 10, dem üblichen Drum-Kanal, liegt nichts, und { $count } Parts haben Noten. Haken Sie alle Drum-Parts an; der Rest bleibt, wie er ist.
parts-why-unplayed =
    { $count ->
        [one] Kanal 10 enthält { $count } Note, aber { $target } hat kein Instrument dafür. Haken Sie alle Drum-Parts an; der Rest bleibt, wie er ist.
       *[other] Kanal 10 enthält { $count } Noten, aber { $target } hat für keine davon ein Instrument. Haken Sie alle Drum-Parts an; der Rest bleibt, wie er ist.
    }
parts-why-picked = Nur die angehakten Parts werden als Drums konvertiert; der Rest bleibt, wie er ist.
parts-plays-as = Das würden sie mit { $source } als Quelle spielen:
parts-track-named = Spur „{ $name }“ · Kanal { $channel }
parts-track-unnamed = Spur { $track } · Kanal { $channel }
parts-notes =
    { $count ->
        [one] { $count } Note
       *[other] { $count } Noten
    }
parts-unknown = { $count } unbekannt
parts-more = +{ $count } weitere
parts-same-as = Dieselben Spuren wie in { $file } anhaken
blocker-parts = Zum Konvertieren oben die Drum-Parts anhaken
convert-ready-now =
    { $count ->
        [one] Jetzt { $count } Datei konvertieren
       *[other] Jetzt { $count } Dateien konvertieren
    }
done-offer =
    { $count ->
        [one] { $count } Note ist noch nicht konvertiert
       *[other] { $count } Noten sind noch nicht konvertiert
    }
done-offer-plays = Mit { $source } als Quelle: { $drums }
done-offer-ask =
    { $parts ->
        [several] Konvertieren Sie diese Parts nur mit, wenn alle zu Ihren Drums gehören. Ist ein Bass oder ein anderes Instrument dabei, lassen Sie sie unverändert.
       *[one] Gehört dieser Part zu Ihren Drums, konvertieren Sie ihn mit. Ist es ein Bass oder ein anderes Instrument, lassen Sie ihn unverändert.
    }
done-offer-convert =
    { $parts ->
        [several] Alle diese Parts auch konvertieren
       *[one] Diesen Part auch konvertieren
    }
source-fit-missing =
    { $missed ->
        [all]
            { $hits ->
                [one] { $source } kennt die eine Note Ihrer Datei nicht.
               *[other] { $source } kennt keine der { $hits } Noten Ihrer Datei.
            }
       *[some] { $source } kennt { $missing } der { $hits } Noten Ihrer Datei nicht.
    }
source-fit-all = { $engine } kennt jede Note.
source-fit-some = { $engine } kennt { $count } davon.
source-use = { $engine } verwenden
source-fit-target =
    { $known ->
        [all] { $target } kennt jede Note: Ihre Datei hat vielleicht schon diese Notenbelegung.
       *[some] { $target } kennt { $count } davon: Ihre Datei hat vielleicht schon diese Notenbelegung.
    }
source-target-fits =
    { $known ->
        [all] { $target } kennt jede Note: Ihre Datei hat vielleicht schon diese Notenbelegung. { $swap }
       *[some] { $target } kennt { $count } davon: Ihre Datei hat vielleicht schon diese Notenbelegung. { $swap }
    }
source-swap = Andersherum konvertieren: { $target } → { $source }
source-ask =
    { $lacks ->
        [kick] { $source } findet in Ihrer Datei keine Kick und kennt { $missing } der { $hits } Noten nicht.
        [snare] { $source } findet in Ihrer Datei keine Snare und kennt { $missing } der { $hits } Noten nicht.
       *[kickAndSnare] { $source } findet in Ihrer Datei weder Kick noch Snare und kennt { $missing } der { $hits } Noten nicht.
    }
source-ask-switch = Als { $engine } konvertieren
source-ask-pick = Andere Quelle wählen
source-ask-anyway = Trotzdem konvertieren
drop-missing = Fehlende entfernen & neu konvertieren
report-dropped = Entfernt
report-approximated = Ersetzt
report-unrecognized = Unbekannt
report-dropped-hint = { $target } hat dieses Instrument nicht
report-approximated-hint = durch das ähnlichste Instrument ersetzt
report-unrecognized-hint = nicht in der Notenbelegung von { $source } – aus der Datei entfernt
report-unrecognized-hint-kept = nicht in der Notenbelegung von { $source } – auf ihren Notennummern belassen
report-kept-plays = spielt { $drum } in { $target }
report-kept-free = { $target } hat dort kein Instrument
report-pick-target = Ziel wählen →
report-assign = Zuweisen →
report-across = { $summary } in { $count } Dateien
report-contact = Falsche Zuordnung oder fehlt ein Plugin? Erstellen Sie ein { $issue } oder schreiben Sie an { $email }.
report-contact-issue = GitHub-Issue
report-unchanged = Unverändert
report-unchanged-hint = andere Spuren / Kanäle
report-unchanged-entry = Noten auf anderen Spuren oder Kanälen – bleiben, wie sie sind
report-channel = Drum-Kanal →
report-nothing = Nichts konvertiert
report-nothing-channel = — auf dem gewählten Drum-Kanal liegen keine Noten. Wählen Sie einen anderen Kanal oder „Alle Kanäle“.
report-nothing-notes = — in dieser Datei gibt es keine Drum-Noten.
report-nothing-placed = — in dieser Datei gibt es Drum-Noten, aber keine ließ sich konvertieren. Warum, steht in der Liste unten.
report-clean = Verlustfrei konvertiert
report-clean-detail = — alle Instrumente passen 1:1 auf { $target }.
report-heading = Konvertierungsbericht
converter-title = Drumverter – Drum-MIDI kostenlos konvertieren & umbelegen
maps-popular = Beliebte Konvertierungen
maps-pair-link = { $source } nach { $target }
