brand-tagline = converti e rimappa il MIDI di batteria
nav-converter = Convertitore
nav-note-maps = Mappe note
nav-drum-maps = Drum map
section-guide-label = Come si usa
section-guide-heading = Come convertire il MIDI di batteria
section-faq-label = FAQ
section-faq-heading = Domande frequenti
section-issue-label = Segnala un problema
section-issue-heading = Segnala un problema
section-contact-label = Contatti
section-contact-heading = Contatti
section-terms-label = Termini
section-terms-heading = Termini di utilizzo
skip-to-content = Vai al contenuto
nav-main = Principale
nav-site = Sito
lang-menu-label = Lingua
lang-load-failed = Impossibile caricare la lingua { $language }. Controlla la connessione a Internet e riprova.
error-unknown-engine =
    Plugin { $role ->
        [source] di origine
       *[target] di destinazione
    } sconosciuto: “{ $id }”
error-bad-midi = Il convertitore non riesce a leggere questo file: non sembra un file MIDI
error-no-such-part = Questo file non ha note su una parte scelta come batteria
error-bad-preset = Non è un file di preset
error-bad-overrides = Impossibile leggere le modifiche alle note
error-bad-missing = Impostazione sconosciuta per gli strumenti mancanti
error-internal = Qualcosa è andato storto
error-wasm-unavailable = Impossibile caricare il convertitore
error-detail = Dettagli: { $detail }
blocker-files-and-engines = Aggiungi un file .mid e scegli i plugin
blocker-files = Prima aggiungi un file .mid
blocker-engines = Scegli entrambi i plugin
channel-auto = Auto
channel-all = Tutti i canali
channel-number = { $channel }
channel-hint-auto = canale 10, o l’unica parte con note · altrimenti scegli tu
channel-hint-all = vengono convertiti tutti i canali
channel-hint-one = viene convertito solo il canale { $channel }
missing-nearest = Sostituisci
missing-drop = Rimuovi
missing-hint-nearest = sostituiti con lo strumento più simile
missing-hint-drop = rimossi dal file
missing-hint-moved =
    { $count ->
        [0] nessuno strumento sostituito
        [one] { $count } strumento sostituito
       *[other] { $count } strumenti sostituiti
    }
missing-hint-dropped =
    { $count ->
        [0] nessuno strumento rimosso
        [one] { $count } strumento rimosso
       *[other] { $count } strumenti rimossi
    }
files-unreadable =
    Impossibile leggere { $names }: { $count ->
        [one] sceglilo
       *[other] sceglili
    } di nuovo.
preset-skipped =
    { $count ->
        [one] { $count } modifica in “{ $name }” ignorata: questa versione non conosce lo strumento.
       *[other] { $count } modifiche in “{ $name }” ignorate: questa versione non conosce quegli strumenti.
    }
import-failed = Impossibile importare { $file }: { $error }
import-at-cap = Impossibile importare { $file }: non c’è spazio per altri preset (massimo { $cap })
presets-unsaved = Impossibile salvare i preset: la memoria del browser è piena o bloccata. Andranno persi al ricaricamento.
presets-unreadable = Non è stato possibile leggere alcuni dei tuoi preset salvati, quindi non compaiono nell’elenco. Non sono stati eliminati.
import-done = Preset “{ $name }” importato.
import-done-skipped =
    Preset “{ $name }” importato ({ $count ->
        [one] { $count } modifica ignorata
       *[other] { $count } modifiche ignorate
    }).
edit-line = { $drum }: { $now } (predefinito: { $byDefault })
edit-more =
    { $count ->
        [one] +{ $count } altra
       *[other] +{ $count } altre
    }
app-intro = Converti il MIDI di batteria tra GetGood Drums, EZdrummer, Superior Drummer 3, Addictive Drums 2, General MIDI, Guitar Pro e oltre 120 altri plugin. Funziona tutto nel browser: i tuoi file non vengono caricati da nessuna parte.
app-loading = Stiamo caricando il convertitore…
convert-error = Errore: { $error }
notice-dismiss = Ignora
channel-label = Canale batteria
channel-tip-title = Quali note vengono convertite
channel-tip = “Auto” converte il canale 10 — quello della batteria nel General MIDI — e non tocca il resto; se la traccia di batteria ha note anche su altri canali, puoi aggiungerle dopo la conversione. Se il file non usa il canale 10, viene convertita l’unica parte con note; se ce ne sono più d’una, il convertitore ti chiede quali sono la batteria. Te lo chiede anche quando il plugin di destinazione non ha uno strumento per nessuna nota del canale 10 e ci sono note in altre parti. Per convertire per canale, scegli un canale o “Tutti i canali”.
missing-label = Strumenti mancanti
missing-tip-title = Se nel plugin di destinazione manca uno strumento
missing-tip = “Sostituisci” usa al suo posto lo strumento più simile del plugin di destinazione: un crash al posto di un China, il Tom 3 al posto del Tom 4. “Rimuovi” toglie le sue note dal file. Se manca solo un’articolazione (ghost note, rimshot…), la nota diventa sempre un colpo normale sullo stesso strumento. I tom vengono distribuiti in ordine sui tom del plugin di destinazione, così i fill vanno dall’acuto al grave come nell’originale.
unrecognized-label = Note non riconosciute
unrecognized-tip-title = Se il plugin di origine non riconosce una nota
unrecognized-tip = Alcune note di un file possono non essere nella mappatura del plugin di origine, per esempio se la parte è stata scritta per un altro kit. “Rimuovi” le toglie dal file. “Lascia invariate” conserva il loro numero, quindi suona quello che il plugin di destinazione ha su quel numero. Il report le elenca in entrambi i casi e, se le lasci, indica anche lo strumento che suona.
unrecognized-remove = Rimuovi
unrecognized-keep = Lascia invariate
unrecognized-hint-remove = rimosse dal file
unrecognized-hint-keep = restano sul loro numero di nota
edited-review =
    { $count ->
        [one] { $count } strumento modificato
       *[other] { $count } strumenti modificati
    } — vedi le modifiche
edited-review-saved =
    { $count ->
        [one] { $count } strumento modificato
       *[other] { $count } strumenti modificati
    } (preset { $name }) — vedi le modifiche
edited-review-unsaved =
    { $count ->
        [one] { $count } strumento modificato
       *[other] { $count } strumenti modificati
    } — vedi le modifiche, non ancora salvate in { $name }
edited-differ =
    { $count ->
        [one] { $count } strumento è diverso
       *[other] { $count } strumenti sono diversi
    } dalla mappatura predefinita
edited-click = Fai clic per vederle o ripristinarle.
edited-count =
    { $count ->
        [one] { $count } modificato
       *[other] { $count } modificati
    }
edited-count-unsaved =
    { $count ->
        [one] { $count } modificato · non salvato
       *[other] { $count } modificati · non salvati
    }
octave-label = Le ottave partono da
octave-tip-title = Cambia solo i nomi delle note
octave-tip = Imposta in quale ottava si trova la nota MIDI 0, così i nomi delle note sono gli stessi della tua DAW. Le note nel file restano come sono.
canon-picker-label = Strumento per { $note }
canon-picker-heading = ORIGINE · { $note }
close = Chiudi
dropzone-heading = TRASCINA .MID
dropzone-presets = o un preset esportato (.json)
convert-running = conversione
convert-button = Converti
convert-button-ready =
    { $count ->
        [one] Converti 1 file
       *[other] Converti { $count } file
    } per { $target }
settings-heading = Impostazioni
engine-from = DA
engine-to = A
engine-swap = Inverti origine e destinazione
engine-choose = Scegli un plugin di batteria…
engine-picker-heading = Scegli il plugin: { $side }
engine-taken = { $engine } è già selezionato in “{ $side }”.
filter-clear = Cancella filtro
note-picker-label = Nota di destinazione per { $drum }
note-picker-heading = DESTINAZIONE · { $drum }
source-picker-label = Nota di origine per { $drum }
source-picker-heading = IN ENTRATA · { $drum }
mid-badge = MID
plan-error = Impossibile caricare l’editor delle note: { $error }
plan-error-reset = Annulla le modifiche
crash-heading = Qualcosa è andato storto
crash-body = Il convertitore si è bloccato per un errore. Di solito basta ricaricare la pagina; se succede di nuovo, un preset salvato potrebbe essere danneggiato.
crash-reload = Ricarica
crash-reset = Cancella dati salvati…
crash-reset-confirm = Eliminare i preset salvati, i preferiti e le impostazioni?
crash-reset-do = Elimina e ricarica
cancel = Annulla
saved-group = Mappature salvate
saved-heading = SALVATE
edit-back = ← Indietro
edit-heading = Modifica note
edit-advanced = Avanzate — riassegna le note di origine
summary-matched =
    { $coverage ->
        [all]
            { $total ->
                [one] Lo strumento di { $source } ha un equivalente in { $target }
               *[other] Tutti i { $matched } strumenti di { $source } hanno un equivalente in { $target }
            }
       *[some]
            { $total ->
                [one] { $target } ha un equivalente per { $matched } strumento su { $total } di { $source }
               *[other] { $target } ha un equivalente per { $matched } dei { $total } strumenti di { $source }
            }
    }; { $moved ->
        [0] nessuno cambia nota
        [one] { $moved } passa a una nota nuova
       *[other] { $moved } passano a note nuove
    }
summary-edit-tip-title = Regola ogni strumento
summary-edit-tip = Puoi dare a qualsiasi strumento un’altra nota di destinazione, scegliendola dall’elenco o dalla tastiera. Le modifiche valgono per la conversione e puoi salvarle come preset.
summary-edit = Modifica le singole note →
summary-rack-label = Scarica un rack di Ableton per { $source } → { $target } (.adg)
summary-rack = Rack di Ableton
summary-rack-tip-title = Suonalo dal vivo in Ableton
summary-rack-tip = Un MIDI Effect Rack per Live 11 e 12. Mettilo davanti a { $target } e il MIDI di { $source } suona come deve, senza convertire nessun file. Tiene conto delle tue modifiche alle note e dell’impostazione “Strumenti mancanti”.
rack-saved = Rack salvato: { $file }. Trascinalo sulla traccia MIDI, davanti a { $target }. In una clip, ogni riga mostra lo strumento e la nota che ora suona.
rack-saved-dropped =
    Rack salvato: { $file }. Trascinalo sulla traccia MIDI, davanti a { $target }. { $count ->
        [one] Uno strumento che manca a { $target } resta muto: nella clip la sua riga mostra solo una nota, come D1, al posto del nome.
       *[other] { $count } strumenti che mancano a { $target } restano muti: nella clip le loro righe mostrano solo una nota, come D1, al posto del nome.
    }
rack-failed = Impossibile creare il rack: { $error }
missing-detail-moved = Sostituiti con un altro strumento
missing-detail-dropped = Rimossi dal file
detail-edit = Modifica nell’editor delle note →
summary-detail-heading =
    { $total ->
        [one] { $total } strumento in questa mappatura
       *[other] { $total } strumenti in questa mappatura
    }
summary-detail-moved = su una nota nuova
summary-detail-same = già sulla nota giusta
summary-detail-variant = su una variante simile
summary-detail-swapped = sostituiti con un altro strumento
summary-detail-dropped = rimossi
summary-detail-unplayed = non presenti nel plugin di origine
summary-reason-same = stessa nota in entrambi i plugin
summary-reason-variant = nessun equivalente esatto in { $target }: suona una variante dello stesso strumento
summary-reason-swapped = nessun equivalente in { $target }: suona lo strumento più simile
summary-reason-dropped = nessun equivalente in { $target }, quindi rimossi
summary-reason-unplayed = nessuna nota in { $source }
row-extras-dropped =
    { $count ->
        [one] Anche { $count } altra nota di origine suona { $drum }: { $notes }. Nessuna delle due ha una nota di destinazione.
       *[other] Anche altre { $count } note di origine suonano { $drum }: { $notes }. Nessuna ha una nota di destinazione.
    }
row-extras =
    { $count ->
        [one] Anche { $count } altra nota di origine suona { $drum }: { $notes }. Entrambe vanno su { $target }.
       *[other] Anche altre { $count } note di origine suonano { $drum }: { $notes }. Tutte vanno su { $target }.
    }
row-reset = Ripristina { $drum }
edit-filter-label = Filtra strumenti
edit-filter-placeholder = filtra strumenti…
library-filter-placeholder = filtra…
edit-show = Mostra
edit-show-all = Tutti { $count }
edit-show-changed = Modificati { $count }
edit-show-issues = Problemi { $count }
edit-actions = Azioni di modifica
edit-changes =
    { $count ->
        [0] Nessuna modifica
        [one] { $count } modifica
       *[other] { $count } modifiche
    }
edit-reset-all = Ripristina tutto
edit-done = Fine
row-no-source = nessuna origine
row-dropped = rimosso
row-chain-hint = { $target } non ha { $drum }, quindi suona { $standIn }. Con la tua modifica, { $standIn } passa a { $landed }. Fai clic per andare a { $standIn }.
rows-drum = STRUMENTO
rows-source = ORIGINE
rows-target = DESTINAZIONE
rows-plays = SUONA
rows-none = Nessuno strumento trovato
rows-reassigned = { $note } era { $from }, ora suona { $drum }
preset-tip-title = Salva la mappatura per dopo
preset-tip = Salva DA→A e le modifiche alle note come pulsante nella schermata principale: con un clic ricarichi tutto. Resta solo in questo browser.
preset-update-open = Aggiorna preset
preset-save-open = Salva come preset
preset-name = Nome preset
preset-update = Aggiorna
preset-save-new = Salva come nuovo
preset-save = Salva
preset-exists = C’è già un preset per { $pair }.
preset-at-cap = Non c’è spazio per altri preset: massimo { $cap }.
source-unassigned = — non assegnata
source-unmapped = non mappata
source-clear = Rimuovi la nota di origine { $note }
source-add-label = Aggiungi nota di origine
source-add-placeholder = aggiungi nota 0–127
source-add = aggiungi
source-add-invalid = Inserisci un numero di nota da 0 a 127
library-group = Plugin: { $side }
library-filter = Filtra plugin: { $side }
library-hint = Digita per filtrare. Le frecce spostano la selezione, Invio sceglie, Ctrl+Invio aggiunge o toglie dai preferiti.
library-list = Elenco plugin: { $side }
library-favourites = Preferiti
library-all = Tutti i plugin
library-none = nessun risultato
files-added = File aggiunti: { $names }.
files-skipped = Impossibile aggiungere { $names }: si possono aggiungere solo file .mid e preset esportati (.json)
drop-empty = Non è stato aggiunto nulla: non hai trascinato nessun file. Se hai trascinato una clip dalla tua DAW, prima esportala come file .mid.
files-failed-reason =
    { $reason ->
        [unreadable] illeggibile
        [parts] parti non scelte
       *[other] non riuscito
    }
files-replaced =
    { $count ->
        [one] { $names } è stato sostituito dal file appena aggiunto.
       *[other] { $names } sono stati sostituiti dai file appena aggiunti.
    }
files-drop = Trascina file .mid o una cartella ovunque
files-choose = Scegli file
files-presets = Anche i preset esportati (.json) si trascinano o si scelgono allo stesso modo.
files-sample = Prova con un groove di esempio
files-sample-needs-from = Scegli prima il plugin di origine
files-remove = Rimuovi { $name }
files-add-more = + aggiungi altri
files-clear = svuota
step-file = Il tuo file di batteria
step-engines = Da una mappa di batteria a un’altra
step-convert = Converti
step-done = fatto
files-sample-lead = Nessun file a portata di mano?
handoff-lead = Lavori al computer? Inviati questa pagina.
handoff-share = Invia questa pagina
handoff-copied = Link copiato
handoff-failed = Copia questo indirizzo:
chip-rename = Rinomina
chip-duplicate = Duplica
chip-export = Esporta
chip-rack = Rack di Ableton
chip-delete = Elimina
chip-rename-label = Rinomina { $name }
chip-rename-save = Salva nome
chip-rename-cancel = Annulla ridenominazione
chip-overrides =
    { $count ->
        [one] { $count } modifica
       *[other] { $count } modifiche
    }
chip-unavailable = plugin non disponibile
chip-edit = Modifica le note di { $name }
chip-more = Altre azioni per { $name }
chip-at-cap = non c’è spazio per altri preset
done-tag-converted =
    { $count ->
        [one] { $count } nota convertita
       *[other] { $count } note convertite
    }
done-tag-nothing = nessuna nota convertita
done-tag-approximated =
    { $count ->
        [one] { $count } sostituita
       *[other] { $count } sostituite
    }
done-tag-dropped =
    { $count ->
        [one] { $count } rimossa
       *[other] { $count } rimosse
    }
done-tag-unrecognized =
    { $count ->
        [one] { $count } non riconosciuta
       *[other] { $count } non riconosciute
    }
done-tag-untouched =
    { $count ->
        [one] { $count } invariata su altri canali
       *[other] { $count } invariate su altri canali
    }
done-tag-failed =
    { $count ->
        [one] { $count } errore
       *[other] { $count } errori
    }
done-file-approximated = { $count } sostit.
done-file-dropped =
    { $count ->
        [one] { $count } rimossa
       *[other] { $count } rimosse
    }
done-file-unrecognized = { $count } non riconosc.
done-file-clean = senza perdite
done-badge =
    { $tone ->
        [danger] Avviso
       *[accent] Fatto
    }
done-heading =
    { $count ->
        [one] { $count } file convertito
       *[other] { $count } file convertiti
    } → { $target }
done-edited =
    { $count ->
        [one] { $count } strumento modificato
       *[other] { $count } strumenti modificati
    }
done-download-one = ↓ Scarica .mid
done-download-zip = ↓ Scarica { $count } file (.zip)
done-files = File convertiti
done-file-download = ↓ .mid
tip-link = Offrimi un caffè
tip-ask = Sviluppo Drumverter da solo, nel tempo libero. Se ti ha evitato di rimappare a mano, con un caffè resta gratuito e senza pubblicità.
tip-amounts = Sostieni Drumverter
tip-other = Altro importo
update-region = Nuova versione
update-ready = È uscita una nuova versione di Drumverter.
update-needed = Questa scheda usa una versione precedente di Drumverter e un file che le serve non è più disponibile. Ricarica per continuare.
update-loss = Ricaricando, i file che hai aggiunto vengono rimossi.
update-keeps = I preset e le impostazioni salvati restano.
update-loss-presets = Anche i preset di questa visita andranno persi.
update-reload = Ricarica
done-view-report = Vedi report →
done-convert-more = Converti altri
done-convert-more-hint = Un altro file? Plugin e impostazioni restano come sono.
done-report-mapping = Mappatura sbagliata? Segnalala
done-lost-many =
    { $lost ->
        [one] { $lost } nota su { $read } è rimasta fuori dal file.
       *[other] { $lost } note su { $read } sono rimaste fuori dal file.
    }
done-removed =
    { $count ->
        [one] { $count } nota del tuo file non è nella mappatura di { $source }, quindi è stata rimossa. Origine sbagliata?
       *[other] { $count } note del tuo file non sono nella mappatura di { $source }, quindi sono state rimosse. Origine sbagliata?
    }
done-kept =
    { $count ->
        [one] { $count } nota del tuo file non è nella mappatura di { $source }, quindi è rimasta sul suo numero di nota. Origine sbagliata?
       *[other] { $count } note del tuo file non sono nella mappatura di { $source }, quindi sono rimaste sul loro numero di nota. Origine sbagliata?
    }
done-kept-plays =
    { $count ->
        [one] { $count } di queste ora suona uno strumento di { $target }: { $list }.
       *[other] { $count } di queste ora suonano strumenti di { $target }: { $list }.
    }
done-pick-source = Scegli un’altra origine
done-assign-notes = Assegna le note
done-convert-from = Converti di nuovo da { $engine }
done-read-as = Letto con la mappatura di { $source }.
done-back-to = Torna a { $previous }
done-left-out = { $file } è stato escluso: le sue parti di batteria non sono state scelte.
done-left-out-pick = Scegli le sue parti di batteria
done-damaged-file = { $file } era danneggiato: ne mancava una parte. Tutto quello che si poteva leggere è stato convertito.
done-damage-track-cut-bar = La traccia { $track } si interrompe alla battuta { $bar }; il resto non era nel file.
done-damage-track-cut-tick = La traccia { $track } si interrompe al tick { $tick }; il resto non era nel file.
done-damage-tracks-missing = Secondo il file le tracce sono { $declared }; è stato possibile leggerne solo { $read }.
error-needs-parts = Scegli prima le parti di batteria di questo file.
parts-question = Quali parti di { $file } sono la batteria?
parts-why = Sul canale 10, quello solito della batteria, non c’è nulla, e { $count } parti hanno note. Spunta tutte le parti di batteria; il resto non cambia.
parts-why-unplayed =
    { $count ->
        [one] Il canale 10 contiene { $count } nota, ma { $target } non ha nessuno strumento per suonarla. Spunta tutte le parti di batteria; il resto non cambia.
       *[other] Il canale 10 contiene { $count } note, ma { $target } non ha nessuno strumento per suonarle. Spunta tutte le parti di batteria; il resto non cambia.
    }
parts-why-picked = Solo le parti spuntate vengono convertite come batteria; il resto non cambia.
parts-plays-as = Cosa suonerebbe ciascuna con { $source } come origine:
parts-track-named = Traccia “{ $name }” · canale { $channel }
parts-track-unnamed = Traccia { $track } · canale { $channel }
parts-notes =
    { $count ->
        [one] { $count } nota
       *[other] { $count } note
    }
parts-unknown = non riconosciute: { $count }
parts-more = e altri { $count }
parts-same-as = Spunta le stesse tracce di { $file }
blocker-parts = Spunta sopra le parti di batteria per convertire
convert-ready-now =
    { $count ->
        [one] Converti { $count } file già pronto
       *[other] Converti { $count } file già pronti
    }
done-offer =
    { $count ->
        [one] { $count } nota non è ancora convertita
       *[other] { $count } note non sono ancora convertite
    }
done-offer-plays = Con { $source } come origine: { $drums }
done-offer-ask =
    { $parts ->
        [several] Converti queste parti solo se sono tutte della tua batteria. Se una è un basso o un altro strumento, lasciale come sono.
       *[one] Se questa parte appartiene alla tua batteria, converti anche questa. Se è un basso o un altro strumento, lasciala com’è.
    }
done-offer-convert =
    { $parts ->
        [several] Converti anche tutte queste parti
       *[one] Converti anche questa parte
    }
source-fit-missing =
    { $missed ->
        [all]
            { $hits ->
                [one] { $source } non riconosce l’unica nota del tuo file.
               *[other] { $source } non riconosce nessuna delle { $hits } note del tuo file.
            }
       *[some] { $source } non riconosce { $missing } delle { $hits } note del tuo file.
    }
source-fit-all = { $engine } riconosce tutte le note.
source-fit-some = { $engine } ne riconosce { $count }.
source-use = Usa { $engine }
source-fit-target =
    { $known ->
        [all] { $target } riconosce tutte le note: forse il tuo file è già nella sua mappatura.
       *[some] { $target } ne riconosce { $count }: forse il tuo file è già nella sua mappatura.
    }
source-target-fits =
    { $known ->
        [all] { $target } riconosce tutte le note: forse il tuo file è già nella sua mappatura. { $swap }
       *[some] { $target } ne riconosce { $count }: forse il tuo file è già nella sua mappatura. { $swap }
    }
source-swap = Converti al contrario: { $target } → { $source }
source-ask =
    { $lacks ->
        [kick] Con la mappatura di { $source } nel tuo file non c’è la cassa, e { $missing } delle sue { $hits } note non vengono riconosciute.
        [snare] Con la mappatura di { $source } nel tuo file non c’è il rullante, e { $missing } delle sue { $hits } note non vengono riconosciute.
       *[kickAndSnare] Con la mappatura di { $source } nel tuo file non ci sono né cassa né rullante, e { $missing } delle sue { $hits } note non vengono riconosciute.
    }
source-ask-switch = Converti come { $engine }
source-ask-pick = Scegli un’altra origine
source-ask-anyway = Converti comunque
drop-missing = Rimuovi gli strumenti mancanti e riconverti
report-dropped = Rimosse
report-approximated = Sostituite
report-unrecognized = Non riconosciute
report-dropped-hint = { $target } non ha questo strumento
report-approximated-hint = sostituite con lo strumento più simile
report-unrecognized-hint = non presenti nella mappatura di { $source }: rimosse dal file
report-unrecognized-hint-kept = non presenti nella mappatura di { $source }: rimaste sul loro numero di nota
report-kept-plays = suona { $drum } su { $target }
report-kept-free = { $target } non ha nessuno strumento lì
report-pick-target = Scegli destinazione →
report-assign = Assegna →
report-across = { $summary } in { $count } file
report-contact = Mappatura sbagliata o plugin mancante? Apri una { $issue } o scrivi a { $email }.
report-contact-issue = segnalazione su GitHub
report-unchanged = Invariate
report-unchanged-hint = altre tracce / canali
report-unchanged-entry = Note su altre tracce o canali, lasciate come erano
report-channel = Canale batteria →
report-nothing = Nessuna nota convertita
report-nothing-channel = — nessuna nota sul canale batteria scelto. Scegli un altro canale o Tutti i canali.
report-nothing-notes = — in questo file non ci sono note di batteria.
report-nothing-placed = — in questo file ci sono note di batteria, ma nessuna è stata convertita. L’elenco qui sotto spiega perché.
report-clean = Conversione senza perdite
report-clean-detail = — tutti gli strumenti esistono tali e quali in { $target }.
report-heading = Report di conversione
converter-title = Drumverter — converti e rimappa il MIDI di batteria gratis
maps-popular = Conversioni più diffuse
maps-pair-link = Converti { $source } in { $target }
