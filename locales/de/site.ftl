section-guide-title = So konvertieren Sie Drum-MIDI zwischen Plugins
section-guide-description = Konvertieren Sie Drum-MIDI zwischen GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums und über 120 Plugins – in drei Schritten, kostenlos und im Browser.
section-faq-title = FAQ zum Drum-MIDI-Konverter
section-faq-description = Antworten zu Drumverter: Kosten, Datenschutz, C-1 oder C-2, mehrere Dateien auf einmal und was passiert, wenn ein Plugin ein Instrument nicht hat.
section-issue-title = Problem melden
section-issue-description = Falsche Zuordnung entdeckt oder fehlt Ihnen ein Plugin in Drumverter? Melden Sie es über das Formular, auf GitHub oder per E-Mail.
section-contact-title = Kontakt
section-contact-description = Fragen, Feedback oder Plugin-Wünsche? Schreiben Sie dem Entwickler von Drumverter, dem kostenlosen Drum-MIDI-Konverter im Browser.
section-terms-title = Nutzungsbedingungen
section-terms-description = Nutzungsbedingungen für Drumverter, den kostenlosen Drum-MIDI-Konverter im Browser: ohne Gewähr, keine Datei-Uploads, anonyme Statistiken ohne Cookies.
lang-offer = Diese Seite gibt es auch auf Deutsch →
open-converter = Konverter öffnen
doc-ready-heading = Bereit zum Konvertieren?
thanks-title = Danke
thanks-description = Danke, dass Sie Drumverter unterstützen, den kostenlosen Drum-MIDI-Konverter.
thanks-heading = Danke!
thanks-body = Dank Ihres Kaffees bleibt Drumverter kostenlos und werbefrei. Die Quittung schickt Ihnen Stripe per E-Mail.
converter-description = Kostenloser Drum-MIDI-Konverter im Browser: Drum-MIDI zwischen GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums, General MIDI und Guitar Pro umbelegen.
converter-og-description = Konvertieren Sie Drum-MIDI zwischen GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums und über 120 weiteren Plugins. Kostenlos, im Browser.
converter-image-alt = Drumverter – Drum-MIDI konvertieren und umbelegen
converter-twitter-description = Kostenlos im Browser: Drum-MIDI von der Notenbelegung eines Drum-Plugins auf die eines anderen umbelegen.
converter-app-description = Kostenloses Browser-Tool, das Drum-MIDI von der Notenbelegung eines Drum-Plugins auf die eines anderen umbelegt.
converter-noscript = Drumverter ist ein kostenloses Tool zum Umbelegen von Drum-MIDI. Es überträgt eine Drum-MIDI-Datei von der Notenbelegung eines Sample-Plugins auf die eines anderen – zum Beispiel von GetGood Drums auf EZdrummer, Superior Drummer, Addictive Drums, General MIDI oder Guitar Pro. Für jedes Instrument gibt es Ersatzinstrumente, damit keine Noten verloren gehen. Alles läuft in Ihrem Browser; aktivieren Sie JavaScript, um den Konverter zu nutzen.
load-failed = Drumverter konnte nicht geladen werden. Prüfen Sie Ihre Internetverbindung und laden Sie die Seite neu.
load-failed-reload = Neu laden
maps-breadcrumb = Brotkrümelnavigation
maps-index-title = Drum-MIDI-Notenbelegungen für { $count } Drum-Plugins
maps-index-description = Drum-MIDI-Notenbelegungen für { $count } Drum-Plugins, dazu Konvertierungstabellen zwischen GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums und weiteren.
maps-index-heading = Drum-MIDI-Notenbelegungen
maps-index-intro = Notenbelegungen für { $count } Drum-Plugins und Konvertierungstabellen zwischen den beliebtesten – mit genau diesen Daten arbeitet auch der Konverter von Drumverter.
maps-more-engines = Weitere Plugins
maps-matrix-corner = VON ↓ NACH →
maps-quick-label = Meistgenutzte Plugins
maps-note-count =
    { $count ->
        [one] { $count } Note
       *[other] { $count } Noten
    }
maps-matrix-heading = Alle Paare unter den Top { $count }
maps-matrix-share = { $percent } %
maps-matrix-share-label = { $source } nach { $target }: { $percent } % der Kit-Noten klingen
maps-matrix-hint = Jede Zelle zeigt den Anteil der Kit-Noten, die klingen, exakt oder auf dem nächstliegenden Instrument, und öffnet die Tabelle; Percussion zählt nicht mit.
maps-all-engines = Alle { $count } Plugins
maps-filter-engines-label = Plugins filtern
maps-filter-engines-placeholder = Plugins filtern…
maps-no-engines = Keine passenden Plugins
maps-engine-title = { $engineMidi }: Notenbelegung & Drum-Map
maps-engine-title-long-name = MIDI-Notenbelegung: { $engine }
maps-engine-description = { $engine }: Drum-MIDI-Notenbelegung mit allen { $total } Noten und Instrumentennamen, wahlweise in C-1 oder C-2.
maps-engine-description-short = { $engine }: Drum-MIDI-Notenbelegung mit Notennamen in C-1 und C-2.
maps-engine-description-more = { $engineMidi } kostenlos für jedes andere Plugin konvertieren.
maps-engine-heading = { $engine }: Drum-MIDI-Notenbelegung
maps-engine-intro = Alle { $total } MIDI-Noten, auf die { $engine } reagiert, nach Instrument sortiert. Die Notennamen können Sie wahlweise nach C-1 (Reaper) oder C-2 (Ableton Live, Logic Pro, Cubase, Studio One) anzeigen.
maps-engine-grooves = { $engine } spielt auf den Noten unter { $note } einzelne Instrumente und ab Note { $note } eigene Grooves. Eine konvertierte Datei spielt ihre Schläge einzeln: Die Grooves von { $engine } und deren Swing- und Feel-Regler kann sie nicht nutzen.
maps-convert-to = Nach { $engine } konvertieren
maps-convert-from = Von { $engine } konvertieren
maps-filter-drums-label = Instrumente filtern
maps-filter-drums-placeholder = Instrument oder Note…
maps-octave-naming = Oktavbezeichnung
maps-column-note = Note
maps-column-drum = Instrument
maps-conversion-tables = Konvertierungstabellen
maps-all-notes = Alle { $total } Noten
maps-groups-label = Instrumentgruppen
maps-extra-hint = Abgeblendete Zeilen sind zusätzliche Noten für ein Instrument, das schon eine Hauptnote hat.
maps-pairs-from = Von { $engine } nach
maps-pairs-to = Nach { $engine } von
maps-core-heading = Die Noten, die Sie am häufigsten brauchen
maps-core-hint = Die Hauptnote jedes Instruments, die der Konverter schreibt.
maps-pair-heading = { $sourceMidi } nach { $target } konvertieren
maps-pair-title = { $sourceMidi } nach { $target } konvertieren
maps-pair-description =
    Drum-MIDI von { $source } nach { $target } konvertieren: { $exact } { $exact ->
        [one] Note passt
       *[other] Noten passen
    } exakt, { $approximated } ersetzt, { $dropped } ohne Entsprechung.
maps-pair-description-more = Kostenloser Konverter im Browser.
maps-pair-description-short = Drum-MIDI von { $source } nach { $target } konvertieren.
maps-pair-summary =
    Von { $total } { $total ->
        [one] Note
       *[other] Noten
    } in { $source } { $exact ->
        [one] passt { $exact } exakt auf { $target }
       *[other] passen { $exact } exakt auf { $target }
    }, { $approximated } { $approximated ->
        [one] wird
       *[other] werden
    } durch das ähnlichste verfügbare Instrument ersetzt und { $dropped } { $dropped ->
        [one] hat
       *[other] haben
    } keine Entsprechung.
maps-pair-convert = { $source } → { $target } konvertieren
maps-pair-rack-lead = Spielen Sie live in Ableton?
maps-pair-rack-link = Rack herunterladen (.adg)
maps-pair-rack = Setzen Sie es vor { $target }: { $sourceMidi } klingt richtig, ohne Datei zu konvertieren. Live 11 und 12.
maps-pair-rack-dropped = Instrumente, die { $target } fehlen, bleiben stumm; ihre Zeilen zeigen nur einen Notennamen.
maps-steps-label = In drei Schritten konvertieren
maps-reverse = ⇄ Richtung umkehren
maps-exact-count = { $count } exakt
maps-approximated-count = { $count } ersetzt
maps-kit-missing-count =
    { $count } { $count ->
        [one] Kit-Instrument fehlt
       *[other] Kit-Instrumente fehlen
    } in { $target }
maps-percussion-missing-count =
    { $count } { $count ->
        [one] Percussion-Instrument fehlt
       *[other] Percussion-Instrumente fehlen
    } in { $target }
maps-rows = Zeilen
maps-rows-changes = Geändert { $count }
maps-column-engine-note = Note in { $engine }
maps-column-engine-drum = Instrument in { $engine }
maps-column-to = nach
maps-column-result = Ergebnis
maps-no-equivalent = keine Entsprechung
maps-status-exact = exakt
maps-status-approximated = ersetzt
maps-status-dropped = entfernt
maps-changes-heading = Was sich ändert
maps-changes-plays = spielt { $sources }
maps-changes-dropped = { $target } hat kein Instrument für { $sources }.
maps-changes-none = Jede Note von { $source } landet in { $target } auf ihrem eigenen Instrument.
maps-table-heading = Jede Note, Instrument für Instrument
maps-more-from = Weitere Konvertierungen von { $engine }
maps-full-maps = Vollständige Notenbelegungen:
maps-index-drum-maps = DAW-Drum-Maps für jedes Plugin: Cubase, Reaper, Studio One, Ableton Live und Logic Pro
maps-engine-description-drum-maps = Kostenlose Drum-Maps für Cubase, Reaper, Studio One, Ableton und Logic.
maps-daw-heading = DAW-Drum-Maps
maps-daw-intro = Laden Sie eine dieser Dateien in Ihre DAW, um die Drum-Namen von { $engine } auf den Tasten der Pianorolle zu sehen, oder drucken Sie die Notenbelegung aus.
maps-daw-how = So laden Sie eine Drum-Map in Reaper, Cubase, Studio One, Ableton Live oder Logic Pro
maps-note-map-pdf = Notenbelegung
maps-note-map-pdf-label = Notenbelegung von { $engine } (PDF)
drum-maps-title = Drum-Maps für Cubase, Reaper, Studio One, Ableton & Logic: { $count } Plugins
drum-maps-title-short = DAW-Drum-Maps für { $count } Drum-Plugins
drum-maps-description = Kostenlose DAW-Drum-Maps für { $count } Drum-Plugins: Cubase-Drum-Maps (.drm), Reaper-Notennamen (.txt), Studio-One-Pitch-Lists (.pitchlist), Ableton-Live-Racks (.adg) und Logic-Pro-Step-Sequencer-Vorlagen (.pattern).
drum-maps-heading = DAW-Drum-Maps
drum-maps-intro = Kostenlose Drum-Maps für { $count } Drum-Plugins, erstellt aus denselben Notenbelegungen, mit denen der Konverter arbeitet. Jede Datei benennt alle Noten, die das Plugin spielt, sodass die Pianorolle Drum-Namen statt Notennummern zeigt. Die Dateien verwenden MIDI-Notennummern und funktionieren daher mit beiden Oktav-Konventionen.
drum-maps-pick-daw = Ihre DAW
drum-maps-most-used = Am häufigsten genutzt
drum-maps-how-heading = So laden Sie eine Drum-Map
drum-maps-reaper = Wählen Sie im MIDI-Editor File → Note/CC names → Load note/CC names from file und dann die .txt-Datei.
drum-maps-cubase = Öffnen Sie MIDI → Drum-Map-Einstellungen (Drum Map Setup), klicken Sie auf Laden und wählen Sie die .drm-Datei. Wählen Sie die Map dann im Feld Drum-Map im Inspector der Spur.
drum-maps-studio-one = Klicken Sie in der Edit-Ansicht auf das Schraubenschlüssel-Symbol, um die Tonhöhennamen einzublenden, und ziehen Sie die .pitchlist-Datei darauf. Über das Menü Pitch Names speichern Sie sie zur Wiederverwendung.
drum-maps-ableton = Ziehen Sie die .adg-Datei in Live 11 oder 12 auf die Drum-Spur, vor das Plugin. Öffnen Sie einen Clip: Jede Zeile des MIDI-Editors zeigt den Namen ihres Instruments. Die Noten spielen unverändert.
drum-maps-logic = Kopieren Sie die .pattern-Datei auf Ihrem Mac nach ~/Music/Audio Music Apps/Step Sequencer Settings/Patterns. Öffnen Sie in Logic Pro den Step Sequencer der Drum-Spur und den Pattern Browser (⌥⇧B), wählen Sie Patterns → User und klicken Sie auf die Vorlage. Jede Zeile zeigt den Namen ihres Instruments und spielt seine Note.
drum-maps-pdf = Öffnen Sie die .pdf-Datei in einem beliebigen PDF-Programm: Sie listet jede Note nach Instrument auf, mit Nummer und Namen. Drucken Sie sie aus oder legen Sie sie neben Ihre DAW.
drum-maps-other = FL Studio und Bitwig Studio können keine Notennamen-Dateien laden. Nutzen Sie die Notenbelegung des Plugins, um jedes Instrument zu finden, oder konvertieren Sie Ihr MIDI auf das Plugin, das Sie spielen.
drum-maps-list-heading = Drum-Maps für alle { $count } Plugins
drum-maps-download-label = Drum-Map von { $engine } für { $daw }
