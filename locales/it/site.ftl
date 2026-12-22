section-guide-title = Come convertire il MIDI di batteria tra plugin
section-guide-description = Converti il MIDI di batteria tra GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums e oltre 120 plugin in tre passaggi, gratis e nel browser.
section-faq-title = Convertitore MIDI per batteria: FAQ
section-faq-description = Risposte su Drumverter: costi, privacy, C-1 o C-2, più file insieme e cosa succede se nel plugin di destinazione manca uno strumento.
section-issue-title = Segnala un problema
section-issue-description = Hai trovato una mappatura sbagliata o manca un plugin in Drumverter? Segnalalo con il modulo, su GitHub o via email.
section-contact-title = Contatti
section-contact-description = Domande, feedback o richieste di nuovi plugin per Drumverter, il convertitore MIDI per batteria gratuito che funziona nel browser.
section-terms-title = Termini di utilizzo
section-terms-description = Termini di utilizzo di Drumverter, un servizio gratuito nel browser: fornito così com’è, file mai caricati, statistiche anonime senza cookie.
lang-offer = Questa pagina è disponibile in italiano →
open-converter = Apri il convertitore
doc-ready-heading = Pronto a convertire?
thanks-title = Grazie
thanks-description = Grazie per il supporto a Drumverter, il convertitore MIDI per batteria gratuito.
thanks-heading = Grazie!
thanks-body = Grazie al tuo caffè, Drumverter resta gratuito e senza pubblicità. Stripe ti invierà la ricevuta via email.
converter-description = Convertitore MIDI per batteria gratuito nel browser: GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums, General MIDI e Guitar Pro.
converter-og-description = Converti il MIDI di batteria tra GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums e oltre 120 altri plugin. Gratis, nel browser.
converter-image-alt = Drumverter — converti e rimappa il MIDI di batteria
converter-twitter-description = Rimappa gratis il MIDI di batteria nel browser, dalla mappatura delle note di un plugin a quella di un altro.
converter-app-description = App gratuita nel browser che adatta il MIDI di batteria dalla mappatura delle note di un plugin a quella di un altro.
converter-noscript = Drumverter rimappa gratis il MIDI di batteria. Prende un file MIDI di batteria scritto per la mappatura delle note di un plugin e lo adatta a quella di un altro, ad esempio da GetGood Drums a EZdrummer, Superior Drummer, Addictive Drums, General MIDI o Guitar Pro. Se uno strumento manca, viene sostituito con il più simile. Funziona tutto nel browser: attiva JavaScript per usare il convertitore.
load-failed = Impossibile caricare Drumverter. Controlla la connessione a Internet e ricarica la pagina.
load-failed-reload = Ricarica
maps-breadcrumb = Percorso di navigazione
maps-index-title = Mappe delle note MIDI per batteria di { $count } plugin
maps-index-description = Mappe delle note MIDI per batteria di { $count } plugin, più tabelle di conversione tra GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums e altri.
maps-index-heading = Mappe delle note MIDI per batteria
maps-index-intro = Le mappe delle note di { $count } plugin di batteria e le tabelle di conversione tra i più diffusi: sono gli stessi dati che usa il convertitore Drumverter.
maps-more-engines = Altri plugin
maps-matrix-corner = DA ↓ A →
maps-quick-label = Plugin più usati
maps-note-count =
    { $count ->
        [one] { $count } nota
       *[other] { $count } note
    }
maps-matrix-heading = Tutte le coppie tra i primi { $count }
maps-matrix-share = { $percent }%
maps-matrix-share-label = Da { $source } a { $target }: suona il { $percent }% delle note del kit
maps-matrix-hint = Ogni cella mostra la percentuale di note del kit che suonano, esatte o sullo strumento più simile, e porta alla tabella di quella coppia; le percussioni non contano.
maps-all-engines =
    { $count ->
        [one] { $count } plugin
       *[other] Tutti i { $count } plugin
    }
maps-filter-engines-label = Filtra plugin
maps-filter-engines-placeholder = Filtra plugin…
maps-no-engines = Nessun plugin trovato
maps-engine-title = { $engineMidi }: mappa delle note della batteria
maps-engine-title-long-name = Mappa delle note MIDI: { $engine }
maps-engine-description =
    { $total ->
        [one] Mappa delle note MIDI di { $engine }: { $total } nota con il nome dello strumento, in C-1 e in C-2.
       *[other] Mappa delle note MIDI di { $engine }: tutte le { $total } note con i nomi degli strumenti, in C-1 e in C-2.
    }
maps-engine-description-short = Mappa delle note MIDI di { $engine } con i nomi delle note in C-1 e C-2.
maps-engine-description-more = Converti { $engineMidi } in qualsiasi altro plugin, gratis.
maps-engine-heading = Mappa delle note MIDI di { $engine }
maps-engine-intro =
    { $total ->
        [one] { $engine } risponde a { $total } nota MIDI, mostrata con il suo strumento. Puoi vedere i nomi delle note in C-1 (Reaper) o in C-2 (Ableton Live, Logic Pro, Cubase, Studio One).
       *[other] { $engine } risponde a { $total } note MIDI, raggruppate per strumento. Puoi vedere i nomi delle note in C-1 (Reaper) o in C-2 (Ableton Live, Logic Pro, Cubase, Studio One).
    }
maps-engine-grooves = { $engine } suona singoli strumenti sulle note sotto { $note } e i propri groove dalla nota { $note } in su. Un file convertito suona la batteria colpo per colpo: non può usare i groove di { $engine } né i loro controlli di swing e feel.
maps-convert-to = Converti in { $engine }
maps-convert-from = Converti da { $engine }
maps-filter-drums-label = Filtra strumenti
maps-filter-drums-placeholder = Filtra per strumento o nota…
maps-octave-naming = Nomi delle ottave
maps-column-note = Nota
maps-column-drum = Strumento
maps-conversion-tables = Tabelle di conversione
maps-all-notes = Tutte le { $total } note
maps-groups-label = Gruppi di strumenti
maps-extra-hint = Le righe attenuate sono note aggiuntive per uno strumento che ha già una nota principale.
maps-pairs-from = Da { $engine } a
maps-pairs-to = In { $engine } da
maps-core-heading = Le note che userai di più
maps-core-hint = La nota principale di ogni strumento, quella che scrive il convertitore.
maps-pair-heading = Converti { $sourceMidi } in { $target }
maps-pair-title = Converti { $sourceMidi } in { $target }
maps-pair-description =
    Converti il MIDI di batteria di { $source } in { $target }: { $exact } { $exact ->
        [one] nota esatta
       *[other] note esatte
    }, { $approximated } { $approximated ->
        [one] sostituita
       *[other] sostituite
    }, { $dropped } senza equivalente.
maps-pair-description-more = Convertitore gratuito nel browser.
maps-pair-description-short = Converti il MIDI di batteria di { $source } in { $target }.
maps-pair-summary =
    Su { $total } { $total ->
        [one] nota
       *[other] note
    } di { $source }, { $exact } { $exact ->
        [one] ha
       *[other] hanno
    } una corrispondenza esatta in { $target }, { $approximated } { $approximated ->
        [one] è sostituita
       *[other] sono sostituite
    } con lo strumento più simile e { $dropped } { $dropped ->
        [one] non ha
       *[other] non hanno
    } un equivalente.
maps-pair-convert = Converti { $source } → { $target }
maps-pair-rack-lead = Suoni dal vivo con Ableton?
maps-pair-rack-link = Scarica il rack (.adg)
maps-pair-rack = Mettilo davanti a { $target } e { $sourceMidi } suona come deve, senza convertire nessun file. Live 11 e 12.
maps-pair-rack-dropped = Gli strumenti che mancano a { $target } restano muti; le loro righe mostrano solo un nome di nota.
maps-steps-label = Converti in tre passaggi
maps-reverse = ⇄ Inverti direzione
maps-exact-count =
    { $count ->
        [one] { $count } esatta
       *[other] { $count } esatte
    }
maps-approximated-count =
    { $count ->
        [one] { $count } sostituita
       *[other] { $count } sostituite
    }
maps-kit-missing-count =
    { $count ->
        [one] { $count } strumento del kit assente
       *[other] { $count } strumenti del kit assenti
    } in { $target }
maps-percussion-missing-count =
    { $count ->
        [one] { $count } percussione assente
       *[other] { $count } percussioni assenti
    } in { $target }
maps-rows = Righe
maps-rows-changes = Differenze { $count }
maps-column-engine-note = Nota { $engine }
maps-column-engine-drum = Strumento { $engine }
maps-column-to = verso
maps-column-result = Risultato
maps-no-equivalent = nessun equivalente
maps-status-exact = esatta
maps-status-approximated = sostituita
maps-status-dropped = rimossa
maps-changes-heading = Cosa cambia
maps-changes-plays = sostituisce { $sources }
maps-changes-dropped = { $target } non ha uno strumento per { $sources }.
maps-changes-none = Ogni nota di { $source } finisce sul proprio strumento in { $target }.
maps-table-heading = Tutte le note, strumento per strumento
maps-more-from = Altre conversioni da { $engine }
maps-full-maps = Mappe complete delle note:
maps-index-drum-maps = Drum map di ogni plugin per la tua DAW: Cubase, Reaper, Studio One, Ableton Live e Logic Pro
maps-engine-description-drum-maps = Drum map gratuite per Cubase, Reaper, Studio One, Ableton e Logic.
maps-daw-heading = Drum map per la tua DAW
maps-daw-intro = Carica uno di questi file nella tua DAW per vedere i nomi degli strumenti di { $engine } sui tasti del piano roll, oppure stampa la mappa note.
maps-daw-how = Come caricare una drum map in Reaper, Cubase, Studio One, Ableton Live o Logic Pro
maps-note-map-pdf = Mappa note
maps-note-map-pdf-label = Mappa note di { $engine } (PDF)
drum-maps-title = Drum map per Cubase, Reaper, Studio One, Ableton e Logic: { $count } plugin
drum-maps-title-short = Drum map per DAW: { $count } plugin
drum-maps-description = Drum map gratuite per { $count } plugin: drum map di Cubase (.drm), nomi delle note di Reaper (.txt), pitch list di Studio One (.pitchlist), rack di Ableton Live (.adg) e template dello Step Sequencer di Logic Pro (.pattern).
drum-maps-heading = Drum map per la tua DAW
drum-maps-intro = Drum map gratuite per { $count } plugin di batteria, ricavate dalle stesse mappe delle note che usa il convertitore. Ogni file contiene i nomi di tutte le note a cui risponde il plugin, così il piano roll mostra i nomi degli strumenti invece dei numeri di nota. I file usano i numeri di nota MIDI, quindi funzionano con entrambe le convenzioni di ottava.
drum-maps-pick-daw = La tua DAW
drum-maps-most-used = I più usati
drum-maps-how-heading = Come caricare una drum map
drum-maps-reaper = Nell’editor MIDI scegli File → Note/CC names → Load note/CC names from file e seleziona il file .txt.
drum-maps-cubase = Apri MIDI → Drum Map Setup, fai clic su Load e seleziona il file .drm. Poi scegli la mappa nel campo Drum Map dell’Inspector della traccia.
drum-maps-studio-one = Nella vista Edit fai clic sull’icona della chiave inglese per mostrare i nomi delle note e trascinaci sopra il file .pitchlist. Salvalo dal menu Pitch Names per riutilizzarlo.
drum-maps-ableton = Trascina il file .adg sulla traccia di batteria in Live 11 o 12, davanti al plugin. Apri una clip: ogni riga dell’editor MIDI mostra il nome del suo strumento. Le note suonano come prima.
drum-maps-logic = Copia il file .pattern sul tuo Mac in ~/Music/Audio Music Apps/Step Sequencer Settings/Patterns. In Logic Pro apri lo Step Sequencer della traccia di batteria e il Pattern Browser (⌥⇧B), scegli Patterns → User e fai clic sul template. Ogni riga mostra il nome del suo strumento e suona la sua nota.
drum-maps-pdf = Apri il .pdf con qualsiasi lettore PDF: elenca tutte le note per strumento, con numero e nome. Stampalo o tienilo accanto alla tua DAW.
drum-maps-other = FL Studio e Bitwig Studio non caricano file con i nomi delle note. Usa la mappa delle note del plugin per trovare ogni strumento, oppure converti il tuo MIDI per il plugin che usi.
drum-maps-list-heading =
    { $count ->
        [one] Drum map di { $count } plugin
       *[other] Drum map di tutti i { $count } plugin
    }
drum-maps-download-label = Drum map di { $engine } per { $daw }
