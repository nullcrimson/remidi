brand-tagline = conversor e remapeador de MIDI de bateria
nav-converter = Conversor
nav-note-maps = Mapas de notas
nav-drum-maps = Mapas de bateria
section-guide-label = Como usar
section-guide-heading = Como converter MIDI de bateria
section-faq-label = FAQ
section-faq-heading = Perguntas frequentes
section-issue-label = Relatar um problema
section-issue-heading = Relatar um problema
section-contact-label = Contato
section-contact-heading = Contato
section-terms-label = Termos
section-terms-heading = Termos de uso
skip-to-content = Pular para o conteúdo
nav-main = Principal
nav-site = Site
lang-menu-label = Idioma
lang-load-failed = Não foi possível carregar o idioma { $language }. Verifique sua conexão com a internet e tente de novo.
error-unknown-engine =
    Plugin de { $role ->
        [source] origem
       *[target] destino
    } desconhecido: “{ $id }”
error-bad-midi = O conversor não consegue ler este arquivo — parece que não é MIDI
error-no-such-part = Este arquivo não tem notas numa parte escolhida como bateria
error-bad-preset = Não é um arquivo de preset
error-bad-overrides = Não foi possível ler as alterações de notas
error-bad-missing = Opção desconhecida para peças que faltam
error-internal = Algo deu errado
error-wasm-unavailable = Não foi possível carregar o conversor
error-detail = Detalhes: { $detail }
blocker-files-and-engines = Adicione um arquivo .mid e escolha os dois plugins
blocker-files = Primeiro adicione um arquivo .mid
blocker-engines = Escolha os plugins de origem e de destino
channel-auto = Auto
channel-all = Todos os canais
channel-number = { $channel }
channel-hint-auto = canal 10, ou a única parte com notas · senão, você escolhe
channel-hint-all = todos os canais são convertidos
channel-hint-one = só o canal { $channel } é convertido
missing-nearest = Substituir
missing-drop = Remover
missing-hint-nearest = trocadas pela peça mais parecida
missing-hint-drop = removidas do arquivo
missing-hint-moved =
    { $count ->
        [0] nenhuma peça substituída
        [one] { $count } peça substituída
       *[other] { $count } peças substituídas
    }
missing-hint-dropped =
    { $count ->
        [0] nenhuma peça removida
        [one] { $count } peça removida
       *[other] { $count } peças removidas
    }
files-unreadable =
    Não foi possível ler { $names } — escolha { $count ->
        [one] o arquivo
       *[other] os arquivos
    } de novo.
preset-skipped =
    { $count ->
        [one] { $count } alteração em “{ $name }” usa uma peça que esta versão não conhece; ignorada.
       *[other] { $count } alterações em “{ $name }” usam peças que esta versão não conhece; ignoradas.
    }
import-failed = Não foi possível importar { $file }: { $error }
import-at-cap = Não foi possível importar { $file }: não cabem mais presets (máximo { $cap })
presets-unsaved = Não foi possível salvar os presets: o armazenamento do navegador está cheio ou bloqueado. Eles serão perdidos ao recarregar.
import-done = Preset “{ $name }” importado.
import-done-skipped =
    Preset “{ $name }” importado ({ $count ->
        [one] { $count } alteração ignorada
       *[other] { $count } alterações ignoradas
    }).
edit-line = { $drum }: { $now } (padrão: { $byDefault })
edit-more = +{ $count } outras
app-intro = Converta MIDI de bateria entre GetGood Drums, EZdrummer, Superior Drummer 3, Addictive Drums 2, General MIDI, Guitar Pro e mais de 120 plugins. Tudo roda no seu navegador: seus arquivos não são enviados para lugar nenhum.
app-loading = Carregando o conversor…
convert-error = Erro: { $error }
notice-dismiss = Dispensar
channel-label = Canal de bateria
channel-tip-title = Quais notas são convertidas
channel-tip = Auto converte o canal 10 — o canal de bateria do General MIDI — e deixa os outros instrumentos em paz; os outros canais de uma faixa de bateria são oferecidos depois de converter. Um arquivo sem canal 10 converte a sua única parte com notas, ou pergunta quais partes são a bateria. Também pergunta quando o plugin de destino não tem peça para nada do canal 10 e outras partes têm notas. Escolha um canal ou Todos para converter por canal.
missing-label = Peças que faltam
missing-tip-title = Quando falta uma peça no destino
missing-tip = Substituir troca a peça pela mais parecida que o destino tem — um China vira crash, o Tom 4 vira Tom 3. Remover tira a peça do arquivo. Ghost notes, rimshots e outras formas de tocar uma peça que o destino tem sempre viram uma nota normal nessa peça. Os tons são distribuídos em ordem pelos tons do plugin de destino, para que as viradas mantenham suas alturas.
unrecognized-label = Notas não reconhecidas
unrecognized-tip-title = Quando a origem não reconhece uma nota
unrecognized-tip = Algumas notas do arquivo podem não estar no mapa do plugin de origem — por exemplo, uma parte escrita para outro kit. Remover tira essas notas do arquivo. Manter como estão deixa cada nota no seu número, onde toca a peça que o plugin de destino tiver ali. O relatório mostra essas notas nos dois casos, com a peça que cada nota mantida toca.
unrecognized-remove = Remover
unrecognized-keep = Manter como estão
unrecognized-hint-remove = removidas do arquivo
unrecognized-hint-keep = ficam no mesmo número de nota
edited-review =
    { $count ->
        [one] { $count } peça editada
       *[other] { $count } peças editadas
    } — revisar alterações
edited-review-saved =
    { $count ->
        [one] { $count } peça editada
       *[other] { $count } peças editadas
    } do preset { $name } — revisar alterações
edited-review-unsaved =
    { $count ->
        [one] { $count } peça editada
       *[other] { $count } peças editadas
    } sem salvar em { $name } — revisar alterações
edited-differ =
    { $count ->
        [one] { $count } peça está diferente
       *[other] { $count } peças estão diferentes
    } do mapeamento padrão
edited-click = Clique para revisar ou redefinir.
edited-count =
    { $count ->
        [one] { $count } editada
       *[other] { $count } editadas
    }
edited-count-unsaved =
    { $count ->
        [one] { $count } editada · sem salvar
       *[other] { $count } editadas · sem salvar
    }
octave-label = Oitavas começam em
octave-tip-title = Só o nome das oitavas
octave-tip = Define em qual oitava fica a nota MIDI 0, para que os nomes das notas batam com os da sua DAW. Só muda o nome que aparece na tela — as notas do arquivo continuam iguais.
canon-picker-label = Peça para a nota { $note }
canon-picker-heading = ORIGEM · { $note }
close = Fechar
dropzone-heading = SOLTE UM .MID
dropzone-presets = ou um preset exportado (.json)
convert-running = convertendo
convert-button = Converter
convert-button-ready =
    { $count ->
        [one] Converter 1 arquivo
       *[other] Converter { $count } arquivos
    } para { $target }
settings-heading = Configurações
engine-from = DE
engine-to = PARA
engine-swap = Inverter origem e destino
engine-choose = Escolha um plugin de bateria…
engine-picker-heading = Escolha o plugin de { $side }
engine-taken = { $engine } já é o plugin de { $side }.
filter-clear = Limpar filtro
note-picker-label = Nota de destino para { $drum }
note-picker-heading = DESTINO · { $drum }
source-picker-label = Nota de origem para { $drum }
source-picker-heading = ENTRADA · { $drum }
mid-badge = MID
plan-error = Não foi possível carregar o editor de notas: { $error }
plan-error-reset = Redefinir
crash-heading = Algo deu errado
crash-body = O conversor deu um erro e não conseguiu continuar. Recarregar a página costuma resolver; se continuar acontecendo, talvez um preset salvo esteja corrompido.
crash-reload = Recarregar
crash-reset = Excluir dados salvos…
crash-reset-confirm = Excluir presets salvos, favoritos e configurações?
crash-reset-do = Excluir e recarregar
cancel = Cancelar
saved-group = Mapeamentos salvos
saved-heading = SALVOS
edit-back = ← Voltar
edit-heading = Editar notas
edit-advanced = Avançado — reatribuir notas de origem
summary-matched =
    { $coverage ->
        [all]
            { $total ->
                [1] A peça de { $source } tem uma peça em { $target }
               *[other] Todas as { $matched } peças de { $source } têm uma peça em { $target }
            }
       *[some]
            { $total ->
                [0] { $matched } de { $total } peças de { $source } têm uma peça em { $target }
                [one] { $matched } de { $total } peça de { $source } tem uma peça em { $target }
               *[other] { $matched } de { $total } peças de { $source } têm uma peça em { $target }
            }
    }; { $moved ->
        [0] nenhuma muda de nota
        [one] { $moved } passa para uma nota nova
       *[other] { $moved } passam para notas novas
    }
summary-edit-tip-title = Ajuste cada peça
summary-edit-tip = Atribua qualquer peça a outra nota de destino — escolha na lista de peças ou no piano. Suas alterações valem para a conversão e podem ser salvas como preset.
summary-edit = Editar nota por nota →
summary-rack-label = Baixar um rack do Ableton para { $source } → { $target } (.adg)
summary-rack = Rack do Ableton
summary-rack-tip-title = Toque ao vivo no Ableton
summary-rack-tip = Um MIDI Effect Rack para Live 11 e 12. Coloque-o antes do { $target } e o MIDI do { $source } toca certo, sem arquivo para converter. Ele usa suas alterações de notas e o ajuste Peças que faltam.
rack-saved = Rack salvo: { $file }. Arraste-o para a faixa MIDI, antes do { $target }. Num clipe, cada linha mostra a peça e a nota que ela toca agora.
rack-saved-dropped =
    Rack salvo: { $file }. Arraste-o para a faixa MIDI, antes do { $target }. { $count ->
        [one] Uma peça que falta no { $target } não tem nome de linha no clipe, só uma nota como D1, e fica muda.
       *[other] { $count } peças que faltam no { $target } não têm nome de linha no clipe, só uma nota como D1, e ficam mudas.
    }
rack-failed = Não foi possível criar o rack: { $error }
missing-detail-moved = Trocadas por outra peça
missing-detail-dropped = Removidas do arquivo
detail-edit = Alterar no editor de notas →
summary-detail-heading =
    { $total ->
        [one] { $total } peça neste mapa
       *[other] { $total } peças neste mapa
    }
summary-detail-moved = em uma nota nova
summary-detail-same = já na nota certa
summary-detail-variant = em uma variante parecida
summary-detail-swapped = trocadas por outra peça
summary-detail-dropped = removidas
summary-detail-unplayed = não existem no plugin de origem
summary-reason-same = mesma nota nos dois plugins
summary-reason-variant = sem equivalente exato em { $target }: toca uma variante da mesma peça
summary-reason-swapped = sem equivalente em { $target }: toca a peça mais parecida
summary-reason-dropped = sem equivalente em { $target }
summary-reason-unplayed = sem nota em { $source }
row-extras-dropped =
    { $count ->
        [one] Mais { $count } nota de origem toca { $drum }: { $notes }. Nenhuma tem destino.
       *[other] Mais { $count } notas de origem tocam { $drum }: { $notes }. Nenhuma tem destino.
    }
row-extras =
    { $count ->
        [one] Mais { $count } nota de origem toca { $drum }: { $notes }. As duas vão para { $target }.
       *[other] Mais { $count } notas de origem tocam { $drum }: { $notes }. Todas vão para { $target }.
    }
row-reset = Redefinir { $drum }
edit-filter-label = Filtrar peças
edit-filter-placeholder = filtrar peças…
library-filter-placeholder = filtrar…
edit-show = Mostrar
edit-show-all = Todas { $count }
edit-show-changed = Alteradas { $count }
edit-show-issues = Avisos { $count }
edit-actions = Ações de edição
edit-changes =
    { $count ->
        [0] Nenhuma alteração
        [one] { $count } alteração
       *[other] { $count } alterações
    }
edit-reset-all = Redefinir tudo
edit-done = Concluído
row-no-source = sem origem
row-dropped = removida
row-chain-hint = { $target } não tem { $drum }, então toca { $standIn }. Sua edição envia { $standIn } para { $landed }. Clique para ir a { $standIn }.
rows-drum = PEÇA
rows-source = ORIGEM
rows-target = DESTINO
rows-plays = TOCA
rows-none = Nenhuma peça encontrada
rows-reassigned = { $note } era { $from } — agora toca { $drum }
preset-tip-title = Reutilize este mapeamento
preset-tip = Salva o par origem→destino e as alterações de notas como um atalho na tela principal — um clique carrega tudo de novo. Fica salvo só neste navegador.
preset-update-open = Atualizar preset
preset-save-open = Salvar como preset
preset-name = Nome do preset
preset-update = Atualizar
preset-save-new = Salvar novo
preset-save = Salvar
preset-exists = Já existe um preset para { $pair }.
preset-at-cap = Não cabem mais presets: o máximo é { $cap }.
source-unassigned = — não atribuída
source-unmapped = sem peça
source-clear = Remover a nota de origem { $note }
source-add-label = Adicionar nota de origem
source-add-placeholder = nova nota 0–127
source-add = adicionar
source-add-invalid = Digite um número de nota de 0 a 127
library-group = Plugin: { $side }
library-filter = Filtrar plugins: { $side }
library-hint = Digite para filtrar. As setas movem, Enter escolhe, Ctrl+Enter adiciona ou remove dos favoritos.
library-list = Plugins: { $side }
library-favourites = Favoritos
library-all = Todos os plugins
library-none = nenhum resultado
files-skipped = Ignorados: { $names } — só é possível adicionar arquivos .mid e presets exportados (.json)
files-failed-reason =
    { $reason ->
        [unreadable] ilegível
        [parts] partes não escolhidas
       *[other] falhou
    }
files-replaced =
    { $count ->
        [one] { $names } foi substituído pelo arquivo que você acabou de adicionar.
       *[other] { $names } foram substituídos pelos arquivos que você acabou de adicionar.
    }
files-drop = Solte um ou mais .mid em qualquer lugar
files-choose = Escolher arquivos
files-presets = Arquivos de preset que você exportou (.json) podem ser soltos ou escolhidos do mesmo jeito.
files-sample = Experimentar com um groove de exemplo
files-sample-needs-from = Primeiro escolha o plugin de origem
files-remove = Remover { $name }
files-add-more = + adicionar mais
files-clear = limpar tudo
step-file = O seu arquivo de bateria
step-engines = De um mapa de bateria para outro
step-convert = Converter
step-done = feito
files-sample-lead = Sem um arquivo à mão?
handoff-lead = Trabalha num computador? Envie esta página para você mesmo.
handoff-share = Enviar esta página
handoff-copied = Link copiado
handoff-failed = Copie este endereço:
chip-rename = Renomear
chip-duplicate = Duplicar
chip-export = Exportar
chip-rack = Rack do Ableton
chip-delete = Excluir
chip-rename-label = Renomear { $name }
chip-rename-save = Salvar nome
chip-rename-cancel = Cancelar renomeação
chip-overrides =
    { $count ->
        [0] { $count } alterações
        [one] { $count } alteração
       *[other] { $count } alterações
    }
chip-unavailable = plugin indisponível
chip-edit = Editar notas de { $name }
chip-more = Mais ações para { $name }
chip-at-cap = não cabem mais presets
done-tag-converted =
    { $count ->
        [one] { $count } nota convertida
       *[other] { $count } notas convertidas
    }
done-tag-nothing = nada convertido
done-tag-approximated =
    { $count ->
        [one] { $count } substituída
       *[other] { $count } substituídas
    }
done-tag-dropped =
    { $count ->
        [one] { $count } removida
       *[other] { $count } removidas
    }
done-tag-unrecognized =
    { $count ->
        [one] { $count } não reconhecida
       *[other] { $count } não reconhecidas
    }
done-tag-untouched =
    { $count ->
        [one] { $count } inalterada em outros canais
       *[other] { $count } inalteradas em outros canais
    }
done-tag-failed = { $count } com erro
done-file-approximated = { $count } subst.
done-file-dropped =
    { $count ->
        [one] { $count } removida
       *[other] { $count } removidas
    }
done-file-unrecognized = { $count } não rec.
done-file-clean = sem perdas
done-badge =
    { $tone ->
        [danger] Aviso
       *[accent] Concluído
    }
done-heading =
    { $count ->
        [one] { $count } arquivo convertido
       *[other] { $count } arquivos convertidos
    } → { $target }
done-edited =
    { $count ->
        [one] { $count } peça editada
       *[other] { $count } peças editadas
    }
done-download-one = ↓ Baixar .mid
done-download-zip = ↓ Baixar { $count } arquivos (.zip)
done-files = Arquivos convertidos
done-file-download = ↓ .mid
tip-link = Me pague um café
tip-ask = Faço o Drumverter sozinho, no meu tempo livre. Se ele poupou seu trabalho de remapear tudo à mão, um café ajuda a mantê-lo grátis e sem anúncios.
tip-amounts = Apoie o projeto
tip-other = Outro valor
update-region = Nova versão
update-ready = Saiu uma nova versão do Drumverter.
update-needed = Esta aba usa uma versão antiga do Drumverter, e uma parte de que ela precisa não existe mais. Recarregue para continuar.
update-loss = Ao recarregar, os arquivos que você adicionou são removidos.
update-keeps = Presets e configurações salvos continuam.
update-loss-presets = Os presets desta visita também serão perdidos.
update-reload = Recarregar
done-view-report = Ver relatório →
done-convert-more = Nova conversão
done-convert-more-hint = Outro arquivo? Os plugins e as configurações continuam iguais.
done-report-mapping = Mapeamento errado? Me avise
done-lost-many =
    { $lost ->
        [one] { $lost } de { $read } notas ficou de fora do arquivo.
       *[other] { $lost } de { $read } notas ficaram de fora do arquivo.
    }
done-removed =
    { $count ->
        [one] { $count } nota do seu arquivo não está no mapa de { $source }, então foi removida. Origem errada?
       *[other] { $count } notas do seu arquivo não estão no mapa de { $source }, então foram removidas. Origem errada?
    }
done-kept =
    { $count ->
        [one] { $count } nota do seu arquivo não está no mapa de { $source }, então ficou no mesmo número de nota. Origem errada?
       *[other] { $count } notas do seu arquivo não estão no mapa de { $source }, então ficaram nos mesmos números de nota. Origem errada?
    }
done-kept-plays =
    { $count ->
        [one] { $count } delas agora toca uma peça de { $target }: { $list }.
       *[other] { $count } delas agora tocam peças de { $target }: { $list }.
    }
done-pick-source = Escolher outra origem
done-assign-notes = Atribuir as notas
done-convert-from = Converter de novo a partir de { $engine }
done-read-as = Lido com o mapa de { $source }.
done-back-to = Voltar para { $previous }
done-left-out = { $file } ficou de fora: as partes de bateria dele não foram escolhidas.
done-left-out-pick = Escolher as partes de bateria
done-damaged-file = { $file } estava danificado: faltava uma parte, e tudo o que restava foi convertido.
done-damage-track-cut-bar = A faixa { $track } para no compasso { $bar }; o resto não estava no arquivo.
done-damage-track-cut-tick = A faixa { $track } para no tick { $tick }; o resto não estava no arquivo.
done-damage-tracks-missing = O arquivo diz ter { $declared } faixas; só foi possível ler { $read }.
error-needs-parts = Escolha primeiro as partes de bateria deste arquivo.
parts-question = Quais partes de { $file } são a bateria?
parts-why = Nada nele está no canal 10, o canal habitual da bateria, e { $count } partes têm notas. Marque cada parte de bateria; o resto fica como está.
parts-why-unplayed =
    { $count ->
        [one] O canal 10 tem { $count } nota, e o { $target } não tem peça para ela. Marque cada parte de bateria; o resto fica como está.
       *[other] O canal 10 tem { $count } notas, e o { $target } não tem peça para elas. Marque cada parte de bateria; o resto fica como está.
    }
parts-plays-as = O que cada uma tocaria como { $source }:
parts-track-named = Faixa “{ $name }” · canal { $channel }
parts-track-unnamed = Faixa { $track } · canal { $channel }
parts-notes =
    { $count ->
        [one] { $count } nota
       *[other] { $count } notas
    }
parts-unknown = { $count } desconhecidas
parts-more = +{ $count } a mais
parts-same-as = Marcar as mesmas faixas de { $file }
blocker-parts = Marque acima as partes de bateria para converter
convert-ready-now =
    { $count ->
        [one] Converter o { $count } arquivo pronto
       *[other] Converter os { $count } arquivos prontos
    }
done-offer =
    { $count ->
        [one] { $count } nota em { $part } de { $file } ficou como estava, ao lado da bateria no canal 10.
       *[other] { $count } notas em { $part } de { $file } ficaram como estavam, ao lado da bateria no canal 10.
    }
done-offer-convert = Converter estas também
source-fit-missing =
    { $missed ->
        [all]
            { $hits ->
                [one] { $source } não reconhece a única nota do seu arquivo.
               *[other] { $source } não reconhece nenhuma das { $hits } notas do seu arquivo.
            }
       *[some] { $source } não reconhece { $missing } das { $hits } notas do seu arquivo.
    }
source-fit-all = { $engine } reconhece todas as notas.
source-fit-some = { $engine } reconhece { $count } delas.
source-use = Usar { $engine }
source-fit-target =
    { $known ->
        [all] { $target } reconhece todas as notas: talvez seu arquivo já esteja no mapa dele.
       *[some] { $target } reconhece { $count } delas: talvez seu arquivo já esteja no mapa dele.
    }
source-target-fits =
    { $known ->
        [all] { $target } reconhece todas as notas: talvez seu arquivo já esteja no mapa dele. { $swap }
       *[some] { $target } reconhece { $count } delas: talvez seu arquivo já esteja no mapa dele. { $swap }
    }
source-swap = Converter no sentido inverso: { $target } → { $source }
source-ask =
    { $lacks ->
        [kick] { $source } não encontra Kick no seu arquivo e não reconhece { $missing } das { $hits } notas dele.
        [snare] { $source } não encontra Snare no seu arquivo e não reconhece { $missing } das { $hits } notas dele.
       *[kickAndSnare] { $source } não encontra nem Kick nem Snare no seu arquivo e não reconhece { $missing } das { $hits } notas dele.
    }
source-ask-switch = Converter como { $engine }
source-ask-pick = Escolher outra origem
source-ask-anyway = Converter mesmo assim
drop-missing = Remover as peças que faltam e converter de novo
report-dropped = Removidas
report-approximated = Substituídas
report-unrecognized = Não reconhecidas
report-dropped-hint = { $target } não tem essa peça
report-approximated-hint = trocadas pela peça mais parecida
report-unrecognized-hint = fora do mapa de { $source } — removidas do arquivo
report-unrecognized-hint-kept = fora do mapa de { $source } — ficaram no mesmo número de nota
report-kept-plays = toca { $drum } no { $target }
report-kept-free = o { $target } não tem peça ali
report-pick-target = Escolher destino →
report-assign = Atribuir →
report-across = { $summary } em { $count } arquivos
report-contact = Mapeamento errado ou plugin faltando? Abra uma { $issue } ou mande um e-mail para { $email }.
report-contact-issue = issue no GitHub
report-unchanged = Inalteradas
report-unchanged-hint = outras faixas / canais
report-unchanged-entry = Notas em outras faixas ou canais: ficam como estavam
report-channel = Canal de bateria →
report-nothing = Nada foi convertido
report-nothing-channel = — nenhuma nota no canal de bateria escolhido. Escolha outro canal de bateria ou Todos os canais.
report-nothing-notes = — nenhuma nota de bateria encontrada neste arquivo.
report-clean = Conversão sem perdas
report-clean-detail = — todas as peças foram mapeadas direto para { $target }.
report-heading = Relatório de conversão
converter-title = Drumverter — conversor e remapeador de MIDI de bateria grátis
maps-popular = Conversões populares
maps-pair-link = { $source } para { $target }
