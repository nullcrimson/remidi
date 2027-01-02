brand-tagline = conversor de MIDI de batería
nav-converter = Conversor
nav-note-maps = Mapas de notas
nav-drum-maps = Mapas de batería
section-guide-label = Cómo usarlo
section-guide-heading = Cómo convertir MIDI de batería
section-faq-label = FAQ
section-faq-heading = Preguntas frecuentes
section-issue-label = Reportar un problema
section-issue-heading = Reportar un problema
section-contact-label = Contacto
section-contact-heading = Contacto
section-terms-label = Términos
section-terms-heading = Términos de uso
skip-to-content = Saltar al contenido
nav-main = Principal
nav-site = Sitio
lang-menu-label = Idioma
lang-load-failed = No se pudo cargar el idioma { $language }. Revisa tu conexión a internet y vuelve a intentarlo.
error-unknown-engine =
    Plugin de { $role ->
        [source] origen
       *[target] destino
    } desconocido: “{ $id }”
error-bad-midi = El conversor no puede leer este archivo: no parece un MIDI
error-no-such-part = Este archivo no tiene notas en una parte elegida como batería
error-bad-preset = No es un archivo de preset
error-bad-overrides = No se pudieron leer los cambios de notas
error-bad-missing = Opción desconocida para las piezas que faltan
error-internal = Algo salió mal
error-wasm-unavailable = No se pudo cargar el conversor
error-detail = Detalles: { $detail }
blocker-files-and-engines = Agrega un archivo .mid y elige los dos plugins
blocker-files = Primero agrega un archivo .mid
blocker-engines = Elige el ORIGEN y el DESTINO
channel-auto = Auto
channel-all = Todos los canales
channel-number = { $channel }
channel-hint-auto = canal 10, o la única parte con notas · si no, eliges tú
channel-hint-all = se convierten todos los canales
channel-hint-one = solo se convierte el canal { $channel }
missing-nearest = Reemplazar
missing-drop = Quitar
missing-hint-nearest = se reemplazan por la pieza más parecida
missing-hint-drop = se quitan del archivo
missing-hint-moved =
    { $count ->
        [0] no se reemplaza ninguna pieza
        [one] se reemplaza { $count } pieza
       *[other] se reemplazan { $count } piezas
    }
missing-hint-dropped =
    { $count ->
        [0] no se quita ninguna pieza
        [one] se quita { $count } pieza
       *[other] se quitan { $count } piezas
    }
files-unreadable =
    { $count ->
        [one] No se pudo leer { $names } — vuelve a elegirlo.
       *[other] No se pudieron leer { $names } — vuelve a elegirlos.
    }
preset-skipped =
    { $count ->
        [one] { $count } cambio en “{ $name }” usa una pieza que esta versión no reconoce; se omitió.
       *[other] { $count } cambios en “{ $name }” usan piezas que esta versión no reconoce; se omitieron.
    }
import-failed = No se pudo importar { $file }: { $error }
import-at-cap = No se pudo importar { $file }: ya no caben más presets (máximo { $cap })
presets-unsaved = No se pudieron guardar los presets: el almacenamiento del navegador está lleno o bloqueado. Se perderán al recargar.
presets-unreadable = No se pudieron leer algunos de tus presets guardados, por eso no aparecen en la lista. No se han borrado.
import-done = Preset “{ $name }” importado.
import-done-skipped =
    Preset “{ $name }” importado ({ $count ->
        [one] se omitió { $count } cambio
       *[other] se omitieron { $count } cambios
    }).
edit-line = { $drum }: { $now } (predeterminado: { $byDefault })
edit-more = +{ $count } más
app-intro = Pasa MIDI de batería entre GetGood Drums, EZdrummer, Superior Drummer 3, Addictive Drums 2, General MIDI, Guitar Pro y más de 120 plugins. Todo se hace en tu navegador: tus archivos no se suben a ningún servidor.
app-loading = Cargando el conversor…
convert-error = Error: { $error }
notice-dismiss = Descartar
channel-label = Canal de batería
channel-tip-title = Qué notas se convierten
channel-tip = “Auto” convierte el canal 10 —el de la batería en General MIDI— y no toca los demás instrumentos; si la pista de batería también tiene notas en otros canales, puedes sumarlas después de convertir. Si el archivo no usa el canal 10, se convierte la única parte con notas y, si hay varias, el conversor te pregunta cuáles son la batería. También te pregunta si el plugin de destino no tiene pieza para ninguna nota del canal 10 y hay notas en otras partes. Para convertir por canal, elige un canal o “Todos los canales”.
missing-label = Piezas que faltan
missing-tip-title = Si al plugin de destino le falta una pieza
missing-tip = “Reemplazar” la cambia por la pieza más parecida que tenga el plugin de destino: un China pasa a un crash, el Tom 4 al Tom 3. “Quitar” la saca del archivo. Las ghost notes, los rimshots y otras formas de tocar una pieza que el destino sí tiene siempre pasan a un golpe normal en esa pieza. Los toms se reparten en orden entre los toms del plugin de destino, así los fills van de agudo a grave como en el original.
unrecognized-label = Notas no reconocidas
unrecognized-tip-title = Si el plugin de origen no reconoce una nota
unrecognized-tip = Puede que algunas notas del archivo no estén en el mapa del plugin de origen, por ejemplo si la parte se escribió para otro kit. “Quitar” las saca del archivo. “Dejar tal cual” conserva su número de nota, así que suena lo que el plugin de destino tenga en ese número. El informe las muestra en los dos casos y, si se dejaron, también la pieza que suena.
unrecognized-remove = Quitar
unrecognized-keep = Dejar tal cual
unrecognized-hint-remove = se quitan del archivo
unrecognized-hint-keep = se quedan en su número de nota
edited-review =
    { $count ->
        [one] { $count } pieza editada
       *[other] { $count } piezas editadas
    } — revisa los cambios
edited-review-saved =
    { $count ->
        [one] { $count } pieza editada
       *[other] { $count } piezas editadas
    } — revisa los cambios del preset { $name }
edited-review-unsaved =
    { $count ->
        [one] { $count } pieza editada
       *[other] { $count } piezas editadas
    } — revisa los cambios, sin guardar en el preset { $name }
edited-differ =
    { $count ->
        [one] { $count } pieza es distinta
       *[other] { $count } piezas son distintas
    } del mapeo predeterminado
edited-click = Haz clic para revisar o restablecer.
edited-count =
    { $count ->
        [one] { $count } editada
       *[other] { $count } editadas
    }
edited-count-unsaved =
    { $count ->
        [one] { $count } editada
       *[other] { $count } editadas
    } · sin guardar
octave-label = Las octavas empiezan en
octave-tip-title = Solo cambia los nombres
octave-tip = Define en qué octava está la nota MIDI 0, para que los nombres de las notas coincidan con los de tu DAW. Solo cambia cómo se muestran: las notas del archivo no cambian.
canon-picker-label = Pieza para { $note }
canon-picker-heading = ORIGEN · { $note }
close = Cerrar
dropzone-heading = SUELTA .MID
dropzone-presets = o un preset exportado (.json)
convert-running = convirtiendo
convert-button = Convertir
convert-button-ready =
    { $count ->
        [one] Convertir 1 archivo
       *[other] Convertir { $count } archivos
    } a { $target }
settings-heading = Configuración
engine-from = ORIGEN
engine-to = DESTINO
engine-swap = Intercambiar origen y destino
engine-choose = Elige un plugin de batería…
engine-picker-heading = Elige el plugin de { $side }
engine-taken = { $engine } ya es el plugin de { $side }.
filter-clear = Borrar filtro
note-picker-label = Nota de destino para { $drum }
note-picker-heading = DESTINO · { $drum }
source-picker-label = Nota de origen para { $drum }
source-picker-heading = ENTRADA · { $drum }
mid-badge = MID
plan-error = No se pudo cargar el editor de notas: { $error }
plan-error-reset = Restablecer cambios
crash-heading = Algo salió mal
crash-body = El conversor tuvo un error y no pudo seguir. Casi siempre se arregla recargando la página; si vuelve a pasar, puede que un preset guardado esté dañado.
crash-reload = Recargar
crash-reset = Borrar datos guardados…
crash-reset-confirm = ¿Eliminar los presets guardados, los favoritos y la configuración?
crash-reset-do = Eliminar y recargar
cancel = Cancelar
saved-group = Mapeos guardados
saved-heading = GUARDADOS
edit-back = ← Atrás
edit-heading = Editar notas
edit-advanced = Avanzado — reasignar notas de origen
summary-matched =
    { $coverage ->
        [all]
            { $total ->
                [one] La pieza de { $source } tiene equivalente en { $target }
               *[other] Las { $matched } piezas de { $source } tienen equivalente en { $target }
            }
       *[some]
            { $total ->
                [one] { $target } tiene equivalente para { $matched } de { $total } pieza de { $source }
               *[other] { $target } tiene equivalente para { $matched } de las { $total } piezas de { $source }
            }
    }; { $moved ->
        [0] ninguna cambia de nota
        [one] { $moved } pasa a una nota nueva
       *[other] { $moved } pasan a notas nuevas
    }
summary-edit-tip-title = Ajusta cada pieza
summary-edit-tip = Asigna cualquier pieza a otra nota de destino: elígela en la lista de piezas o en el piano. Tus cambios se aplican a la conversión y puedes guardarlos como preset.
summary-edit = Editar notas una por una →
summary-rack-label = Descargar un rack de Ableton para { $source } → { $target } (.adg)
summary-rack = Rack de Ableton
summary-rack-tip-title = Tócalo en vivo en Ableton
summary-rack-tip = Un MIDI Effect Rack para Live 11 y 12. Ponlo delante de { $target } y el MIDI de { $source } sonará como debe, sin convertir ningún archivo. Aplica tus cambios de notas y la opción “Piezas que faltan”.
rack-saved = Rack guardado: { $file }. Arrástralo a la pista MIDI, delante de { $target }. En un clip, cada fila muestra la pieza y la nota que toca ahora.
rack-saved-dropped =
    Rack guardado: { $file }. Arrástralo a la pista MIDI, delante de { $target }. { $count ->
        [one] Una pieza que le falta a { $target } no suena: en el clip, su fila muestra solo una nota, como D1, en vez del nombre.
       *[other] { $count } piezas que le faltan a { $target } no suenan: en el clip, sus filas muestran solo una nota, como D1, en vez del nombre.
    }
rack-failed = No se pudo crear el rack: { $error }
missing-detail-moved = Reemplazadas por otra pieza
missing-detail-dropped = Quitadas del archivo
detail-edit = Cambiar en el editor de notas →
summary-detail-heading =
    { $total ->
        [one] { $total } pieza en este mapeo
       *[other] { $total } piezas en este mapeo
    }
summary-detail-moved = en una nota nueva
summary-detail-same = ya en la nota correcta
summary-detail-variant = en una variante parecida
summary-detail-swapped = reemplazadas por otra pieza
summary-detail-dropped = quitadas
summary-detail-unplayed = no están en el plugin de origen
summary-reason-same = misma nota en ambos plugins
summary-reason-variant = sin equivalente exacto en { $target }: suena una variante de la misma pieza
summary-reason-swapped = sin equivalente en { $target }: suena la pieza más parecida
summary-reason-dropped = sin equivalente en { $target }, por eso se quitan
summary-reason-unplayed = sin nota en { $source }
row-extras-dropped =
    { $count ->
        [one] Hay { $count } nota de origen más que hace sonar { $drum }: { $notes }. Ninguna tiene nota de destino.
       *[other] Hay { $count } notas de origen más que hacen sonar { $drum }: { $notes }. Ninguna tiene nota de destino.
    }
row-extras =
    { $count ->
        [one] Hay { $count } nota de origen más que hace sonar { $drum }: { $notes }. Las dos van a { $target }.
       *[other] Hay { $count } notas de origen más que hacen sonar { $drum }: { $notes }. Todas van a { $target }.
    }
row-reset = Restablecer { $drum }
edit-filter-label = Filtrar piezas
edit-filter-placeholder = filtrar piezas…
library-filter-placeholder = filtrar…
edit-show = Mostrar
edit-show-all = Todas { $count }
edit-show-changed = Cambiadas { $count }
edit-show-issues = Problemas { $count }
edit-actions = Acciones de edición
edit-changes =
    { $count ->
        [0] Sin cambios
        [one] { $count } cambio
       *[other] { $count } cambios
    }
edit-reset-all = Restablecer todo
edit-done = Listo
row-no-source = sin origen
row-dropped = quitada
row-chain-hint = { $target } no tiene { $drum }, así que suena { $standIn }. Con tu cambio, { $standIn } pasa a { $landed }. Haz clic para ir a { $standIn }.
rows-drum = PIEZA
rows-source = ORIGEN
rows-target = DESTINO
rows-plays = SUENA
rows-none = Ninguna pieza coincide
rows-reassigned = { $note } era { $from } — ahora hace sonar { $drum }
preset-tip-title = Reutiliza este mapeo
preset-tip = Guarda el par ORIGEN→DESTINO y los cambios de notas como un botón en la pantalla principal: con un clic lo vuelves a cargar. Solo se guarda en este navegador.
preset-update-open = Actualizar preset
preset-save-open = Guardar como preset
preset-name = Nombre del preset
preset-update = Actualizar
preset-save-new = Guardar nuevo
preset-save = Guardar
preset-exists = Ya existe un preset para { $pair }.
preset-at-cap = Ya no caben más presets: el máximo es { $cap }.
source-unassigned = — sin asignar
source-unmapped = sin mapear
source-clear = Quitar la nota de origen { $note }
source-add-label = Agregar nota de origen
source-add-placeholder = agregar nota 0–127
source-add = agregar
source-add-invalid = Escribe un número de nota del 0 al 127
library-group = Plugin de { $side }
library-filter = Filtrar plugins de { $side }
library-hint = Escribe para filtrar. Las flechas mueven la selección, Enter elige y Ctrl+Enter agrega o quita un favorito.
library-list = Plugins de { $side }
library-favourites = Favoritos
library-all = Todos los plugins
library-none = sin resultados
files-added = Agregados: { $names }.
files-skipped = Omitidos: { $names } — solo se pueden agregar archivos .mid y presets exportados (.json)
drop-empty = No se agregó nada: no se soltó ningún archivo. Si arrastraste un clip desde tu DAW, expórtalo primero como archivo .mid.
files-failed-reason =
    { $reason ->
        [unreadable] ilegible
        [parts] partes sin elegir
       *[other] falló
    }
files-replaced =
    { $count ->
        [one] Se reemplazó { $names } por el archivo que acabas de agregar.
       *[other] Se reemplazaron { $names } por los archivos que acabas de agregar.
    }
files-drop = Suelta archivos .mid o una carpeta en cualquier lugar
files-choose = Elegir archivos
files-presets = Los archivos de preset que exportaste (.json) se pueden soltar o elegir de la misma forma.
files-sample = Probar con un groove de ejemplo
files-sample-needs-from = Primero elige el ORIGEN
files-remove = Quitar { $name }
files-add-more = + agregar más
files-clear = quitar todo
step-file = Tu archivo de batería
step-engines = De un mapa de batería a otro
step-convert = Convertir
step-done = listo
files-sample-lead = ¿No tienes un archivo a mano?
handoff-lead = ¿Trabajas en un PC o un Mac? Envíate esta página.
handoff-share = Enviar esta página
handoff-copied = Enlace copiado
handoff-failed = Copia esta dirección:
chip-rename = Cambiar nombre
chip-duplicate = Duplicar
chip-export = Exportar
chip-rack = Rack de Ableton
chip-delete = Eliminar
chip-rename-label = Cambiar el nombre de { $name }
chip-rename-save = Guardar nombre
chip-rename-cancel = Cancelar cambio de nombre
chip-overrides =
    { $count ->
        [one] { $count } cambio
       *[other] { $count } cambios
    }
chip-unavailable = plugin no disponible
chip-edit = Editar notas de { $name }
chip-more = Más acciones para { $name }
chip-at-cap = no caben más presets
done-tag-converted =
    { $count ->
        [one] { $count } nota convertida
       *[other] { $count } notas convertidas
    }
done-tag-nothing = no se convirtió nada
done-tag-approximated =
    { $count ->
        [one] { $count } reemplazada
       *[other] { $count } reemplazadas
    }
done-tag-dropped =
    { $count ->
        [one] { $count } quitada
       *[other] { $count } quitadas
    }
done-tag-unrecognized =
    { $count ->
        [one] { $count } no reconocida
       *[other] { $count } no reconocidas
    }
done-tag-untouched = { $count } sin cambios en otros canales
done-tag-failed = { $count } con error
done-file-approximated = { $count } reempl.
done-file-dropped =
    { $count ->
        [one] { $count } quitada
       *[other] { $count } quitadas
    }
done-file-unrecognized = { $count } no rec.
done-file-clean = sin pérdidas
done-badge =
    { $tone ->
        [danger] Advertencia
       *[accent] Listo
    }
done-heading =
    { $count ->
        [one] { $count } archivo convertido
       *[other] { $count } archivos convertidos
    } → { $target }
done-edited =
    { $count ->
        [one] { $count } pieza editada
       *[other] { $count } piezas editadas
    }
done-download-one = ↓ Descargar .mid
done-download-zip = ↓ Descargar { $count } archivos (.zip)
done-files = Archivos convertidos
done-file-download = ↓ .mid
tip-link = Invítame a un café
tip-ask = Hago Drumverter yo solo, en mi tiempo libre. Si te ahorró reasignar notas a mano, un café me ayuda a mantenerlo gratis y sin anuncios.
tip-amounts = Apoya el proyecto
tip-other = Otra cantidad
update-region = Nueva versión
update-ready = Hay una nueva versión de Drumverter.
update-needed = Esta pestaña usa una versión anterior de Drumverter y falta una parte que necesita. Recarga para continuar.
update-loss = Al recargar se quitan los archivos que agregaste.
update-keeps = Los presets guardados y la configuración se mantienen.
update-loss-presets = Los presets de esta visita también se pierden.
update-reload = Recargar
done-view-report = Ver informe →
done-convert-more = Nueva conversión
done-convert-more-hint = ¿Otro archivo? Los plugins y la configuración se mantienen.
done-report-mapping = ¿Mapeo incorrecto? Avísame
done-lost-many =
    { $lost ->
        [one] { $lost } de { $read } notas se quedó fuera del archivo.
       *[other] { $lost } de { $read } notas se quedaron fuera del archivo.
    }
done-removed =
    { $count ->
        [one] { $count } nota de tu archivo no está en el mapa de { $source }, así que se quitó. ¿Origen equivocado?
       *[other] { $count } notas de tu archivo no están en el mapa de { $source }, así que se quitaron. ¿Origen equivocado?
    }
done-kept =
    { $count ->
        [one] { $count } nota de tu archivo no está en el mapa de { $source }, así que se quedó en su número de nota. ¿Origen equivocado?
       *[other] { $count } notas de tu archivo no están en el mapa de { $source }, así que se quedaron en sus números de nota. ¿Origen equivocado?
    }
done-kept-plays =
    { $count ->
        [one] { $count } de ellas ahora suena como una pieza de { $target }: { $list }.
       *[other] { $count } de ellas ahora suenan como piezas de { $target }: { $list }.
    }
done-pick-source = Elegir otro origen
done-assign-notes = Asignar las notas
done-convert-from = Convertir de nuevo desde { $engine }
done-read-as = Leído con el mapa de { $source }.
done-back-to = Volver a { $previous }
done-left-out = { $file } quedó fuera: no se eligieron sus partes de batería.
done-left-out-pick = Elegir sus partes de batería
done-damaged-file = { $file } estaba dañado: le faltaba una parte. Se convirtió todo lo que se conservaba.
done-damage-track-cut-bar = La pista { $track } se corta en el compás { $bar }; el resto no estaba en el archivo.
done-damage-track-cut-tick = La pista { $track } se corta en el tick { $tick }; el resto no estaba en el archivo.
done-damage-tracks-missing = El archivo dice tener { $declared } pistas; solo se pudieron leer { $read }.
error-needs-parts = Primero elige las partes de batería de este archivo.
parts-question = ¿Qué partes de { $file } son la batería?
parts-why = No hay nada en el canal 10, el habitual de la batería, y { $count } partes tienen notas. Marca todas las partes de batería; el resto queda como está.
parts-why-unplayed =
    { $count ->
        [one] El canal 10 tiene { $count } nota, pero { $target } no tiene ninguna pieza para ella. Marca todas las partes de batería; el resto queda como está.
       *[other] El canal 10 tiene { $count } notas, pero { $target } no tiene ninguna pieza para ellas. Marca todas las partes de batería; el resto queda como está.
    }
parts-why-picked = Solo las partes marcadas se convierten como batería; el resto queda como está.
parts-plays-as = Lo que sonaría en cada una con { $source } como origen:
parts-track-named = Pista “{ $name }” · canal { $channel }
parts-track-unnamed = Pista { $track } · canal { $channel }
parts-notes =
    { $count ->
        [one] { $count } nota
       *[other] { $count } notas
    }
parts-unknown = no reconocidas: { $count }
parts-more = +{ $count } más
parts-same-as = Marcar las mismas pistas que en { $file }
blocker-parts = Marca arriba las partes de batería para convertir
convert-ready-now =
    { $count ->
        [one] Convertir { $count } archivo que ya está listo
       *[other] Convertir { $count } archivos que ya están listos
    }
done-offer =
    { $count ->
        [one] Queda { $count } nota sin convertir
       *[other] Quedan { $count } notas sin convertir
    }
done-offer-plays = Con { $source } como origen: { $drums }
done-offer-ask =
    { $parts ->
        [several] Convierte estas partes solo si todas son de tu batería. Si alguna es un bajo u otro instrumento, déjalas como están.
       *[one] Si esta parte es de tu batería, conviértela también. Si es un bajo u otro instrumento, déjala como está.
    }
done-offer-convert =
    { $parts ->
        [several] Convertir también todas estas partes
       *[one] Convertir también esta parte
    }
source-fit-missing =
    { $missed ->
        [all]
            { $hits ->
                [one] { $source } no reconoce la única nota de tu archivo.
               *[other] { $source } no reconoce ninguna de las { $hits } notas de tu archivo.
            }
       *[some] { $source } no reconoce { $missing } de las { $hits } notas de tu archivo.
    }
source-fit-all = { $engine } reconoce todas las notas.
source-fit-some = { $engine } reconoce { $count } de ellas.
source-use = Usar { $engine }
source-fit-target =
    { $known ->
        [all] { $target } reconoce todas las notas: puede que tu archivo ya esté en su mapa.
       *[some] { $target } reconoce { $count } de ellas: puede que tu archivo ya esté en su mapa.
    }
source-target-fits =
    { $known ->
        [all] { $target } reconoce todas las notas: puede que tu archivo ya esté en su mapa. { $swap }
       *[some] { $target } reconoce { $count } de ellas: puede que tu archivo ya esté en su mapa. { $swap }
    }
source-swap = Convertir al revés: { $target } → { $source }
source-ask =
    { $lacks ->
        [kick] Según el mapa de { $source }, tu archivo no tiene bombo, y { $missing } de sus { $hits } notas quedan sin reconocer.
        [snare] Según el mapa de { $source }, tu archivo no tiene caja, y { $missing } de sus { $hits } notas quedan sin reconocer.
       *[kickAndSnare] Según el mapa de { $source }, tu archivo no tiene ni bombo ni caja, y { $missing } de sus { $hits } notas quedan sin reconocer.
    }
source-ask-switch = Convertir como { $engine }
source-ask-pick = Elegir otro origen
source-ask-anyway = Convertir de todos modos
drop-missing = Quitar las piezas que faltan y convertir de nuevo
report-dropped = Quitadas
report-approximated = Reemplazadas
report-unrecognized = No reconocidas
report-dropped-hint = { $target } no tiene esta pieza
report-approximated-hint = se reemplazaron por la pieza más parecida
report-unrecognized-hint = no están en el mapa de { $source } — se quitaron del archivo
report-unrecognized-hint-kept = no están en el mapa de { $source } — se quedaron en su número de nota
report-kept-plays = suena como { $drum } en { $target }
report-kept-free = { $target } no tiene ninguna pieza ahí
report-pick-target = Elegir destino →
report-assign = Asignar →
report-across =
    { $summary } en { $count ->
        [one] { $count } archivo
       *[other] { $count } archivos
    }
report-contact = ¿Un mapeo incorrecto o falta un plugin? Abre un { $issue } o escribe a { $email }.
report-contact-issue = issue en GitHub
report-unchanged = Sin cambios
report-unchanged-hint = otras pistas / canales
report-unchanged-entry = Notas de otras pistas o canales: quedan como estaban
report-channel = Canal de batería →
report-nothing = No se convirtió nada
report-nothing-channel = — no hay notas en el canal de batería elegido. Elige otro canal de batería o Todos los canales.
report-nothing-notes = — no se encontraron notas de batería en este archivo.
report-nothing-placed = — hay notas de batería en este archivo, pero no se pudo convertir ninguna. La lista de abajo explica por qué.
report-clean = Conversión sin pérdidas
report-clean-detail = — todas las piezas se asignaron directamente a { $target }.
report-heading = Informe de conversión
converter-title = Drumverter — conversor gratuito de MIDI de batería entre plugins
maps-popular = Conversiones populares
maps-pair-link = { $source } a { $target }
