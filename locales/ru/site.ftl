section-guide-title = Как конвертировать MIDI ударных между плагинами
section-guide-description = Конвертируйте MIDI ударных между GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums и 120+ другими плагинами в три шага — бесплатно, в браузере.
section-faq-title = Вопросы о конвертере MIDI для барабанных плагинов
section-faq-description = Частые вопросы о Drumverter: цена, приватность, октавы C-1 и C-2, конвертация нескольких файлов сразу и что будет, если в плагине нет инструмента.
section-issue-title = Сообщить о проблеме
section-issue-description = Неправильная нота или в списке нет нужного плагина? Напишите через форму, на GitHub или на почту.
section-contact-title = Контакты
section-contact-description = Вопросы, отзывы и пожелания по новым плагинам — пишите автору Drumverter, бесплатного конвертера MIDI для барабанных плагинов.
section-terms-title = Условия использования
section-terms-description = Условия использования бесплатного сервиса Drumverter: всё «как есть», файлы никуда не загружаются, анонимная статистика без cookie.
lang-offer = Эта страница есть на русском →
open-converter = Открыть конвертер
doc-ready-heading = Готовы конвертировать?
thanks-title = Спасибо
thanks-description = Спасибо за поддержку Drumverter — бесплатного конвертера MIDI для барабанных плагинов.
thanks-heading = Спасибо!
thanks-body = Ваш кофе помогает Drumverter оставаться бесплатным и без рекламы. Чек придёт на почту от Stripe.
converter-description = Бесплатный конвертер MIDI для барабанных плагинов прямо в браузере: GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums, General MIDI, Guitar Pro.
converter-og-description = Конвертируйте MIDI ударных между GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums и ещё более чем 120 плагинами. Бесплатно, в браузере.
converter-image-alt = Drumverter — конвертация и маппинг MIDI ударных
converter-twitter-description = Бесплатный конвертер MIDI для барабанных плагинов прямо в браузере: переносит MIDI ударных с маппинга нот одного плагина на маппинг другого.
converter-app-description = Бесплатный сервис в браузере: переносит MIDI ударных с маппинга нот одного плагина на маппинг другого.
converter-noscript = Drumverter — бесплатный конвертер MIDI для барабанных плагинов. Он переносит MIDI-партию ударных с маппинга нот одного плагина на маппинг другого — например, из GetGood Drums в EZdrummer, Superior Drummer, Addictive Drums, General MIDI или Guitar Pro. Если в целевом плагине нет нужного инструмента, сервис подставляет самый похожий. Всё работает прямо в браузере; чтобы пользоваться конвертером, включите JavaScript.
load-failed = Не удалось загрузить Drumverter. Проверьте интернет и обновите страницу.
load-failed-reload = Обновить
maps-breadcrumb = Навигационная цепочка
maps-index-title =
    { $count ->
        [one] Маппинги нот MIDI ударных для { $count } плагина
        [few] Маппинги нот MIDI ударных для { $count } плагинов
        [many] Маппинги нот MIDI ударных для { $count } плагинов
       *[other] Маппинги нот MIDI ударных для { $count } плагина
    }
maps-index-description =
    { $count ->
        [one] Маппинги нот MIDI ударных для { $count } плагина и таблицы конвертации между GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums и другими.
        [few] Маппинги нот MIDI ударных для { $count } плагинов и таблицы конвертации между GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums и другими.
        [many] Маппинги нот MIDI ударных для { $count } плагинов и таблицы конвертации между GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums и другими.
       *[other] Маппинги нот MIDI ударных для { $count } плагина и таблицы конвертации между GetGood Drums, EZdrummer, Superior Drummer, Addictive Drums и другими.
    }
maps-index-heading = Маппинги нот MIDI ударных
maps-index-intro =
    { $count ->
        [one] Маппинги нот для { $count } барабанного плагина и таблицы конвертации между самыми популярными — на этих же данных работает конвертер Drumverter.
        [few] Маппинги нот для { $count } барабанных плагинов и таблицы конвертации между самыми популярными — на этих же данных работает конвертер Drumverter.
        [many] Маппинги нот для { $count } барабанных плагинов и таблицы конвертации между самыми популярными — на этих же данных работает конвертер Drumverter.
       *[other] Маппинги нот для { $count } барабанного плагина и таблицы конвертации между самыми популярными — на этих же данных работает конвертер Drumverter.
    }
maps-more-engines = Другие плагины
maps-matrix-corner = ИЗ ↓ В →
maps-quick-label = Популярные плагины
maps-note-count =
    { $count ->
        [one] { $count } нота
        [few] { $count } ноты
        [many] { $count } нот
       *[other] { $count } ноты
    }
maps-matrix-heading = Все пары из топ-{ $count }
maps-matrix-share = { $percent }%
maps-matrix-share-label = Из { $source } в { $target }: звучит { $percent }% нот установки
maps-matrix-hint = В каждой ячейке — доля нот установки, которые прозвучат: точно или на самом похожем инструменте; перкуссия не учитывается. По клику открывается таблица.
maps-all-engines = Все плагины ({ $count })
maps-filter-engines-label = Поиск плагина
maps-filter-engines-placeholder = Поиск…
maps-no-engines = Ничего не найдено
maps-engine-title = { $engineMidi }: маппинг нот ударных
maps-engine-title-long-name = Маппинг нот MIDI: { $engine }
maps-engine-description =
    { $total ->
        [one] { $engine }: маппинг нот MIDI ударных — всего { $total } нота с названиями инструментов, в нотации C-1 и C-2.
        [few] { $engine }: маппинг нот MIDI ударных — всего { $total } ноты с названиями инструментов, в нотации C-1 и C-2.
        [many] { $engine }: маппинг нот MIDI ударных — всего { $total } нот с названиями инструментов, в нотации C-1 и C-2.
       *[other] { $engine }: маппинг нот MIDI ударных — всего { $total } ноты с названиями инструментов, в нотации C-1 и C-2.
    }
maps-engine-description-short = { $engine }: маппинг нот MIDI ударных с названиями нот в нотации C-1 и C-2.
maps-engine-description-more = Конвертируйте { $engineMidi } в любой другой плагин — бесплатно.
maps-engine-heading = MIDI-маппинг ударных { $engine }
maps-engine-intro =
    { $total ->
        [one] Все MIDI-ноты, на которые реагирует плагин { $engine } (всего { $total } нота), по инструментам. Названия нот можно показать в нумерации C-1 (Reaper) или C-2 (Ableton Live, Logic Pro, Cubase, Studio One).
        [few] Все MIDI-ноты, на которые реагирует плагин { $engine } (всего { $total } ноты), по инструментам. Названия нот можно показать в нумерации C-1 (Reaper) или C-2 (Ableton Live, Logic Pro, Cubase, Studio One).
        [many] Все MIDI-ноты, на которые реагирует плагин { $engine } (всего { $total } нот), по инструментам. Названия нот можно показать в нумерации C-1 (Reaper) или C-2 (Ableton Live, Logic Pro, Cubase, Studio One).
       *[other] Все MIDI-ноты, на которые реагирует плагин { $engine } (всего { $total } ноты), по инструментам. Названия нот можно показать в нумерации C-1 (Reaper) или C-2 (Ableton Live, Logic Pro, Cubase, Studio One).
    }
maps-engine-grooves = Плагин { $engine } играет отдельные инструменты на нотах ниже { $note }, а с ноты { $note } и выше — собственные грувы. В конвертированном файле каждый удар — отдельная нота, поэтому грувы { $engine } и их настройки swing и feel ему недоступны.
maps-convert-to = Конвертировать в { $engine }
maps-convert-from = Конвертировать из { $engine }
maps-filter-drums-label = Поиск инструмента
maps-filter-drums-placeholder = Поиск: инструмент или нота…
maps-octave-naming = Нумерация октав
maps-column-note = Нота
maps-column-drum = Инструмент
maps-conversion-tables = Таблицы конвертации
maps-all-notes = Все ноты ({ $total })
maps-groups-label = Группы инструментов
maps-extra-hint = Приглушённые строки — дополнительные ноты инструмента, у которого уже есть основная нота.
maps-pairs-from = Из { $engine } в
maps-pairs-to = В { $engine } из
maps-core-heading = Ноты, которые нужны чаще всего
maps-core-hint = Основная нота каждого инструмента — та, которую записывает конвертер.
maps-pair-heading = Конвертация { $sourceMidi } в { $target }
maps-pair-title = Конвертация { $sourceMidi } в { $target }
maps-pair-description = Конвертация MIDI ударных из { $source } в { $target }: точно — { $exact }, заменено — { $approximated }, без соответствия — { $dropped }.
maps-pair-description-more = Бесплатный конвертер прямо в браузере.
maps-pair-description-short = Конвертация MIDI ударных из { $source } в { $target }.
maps-pair-summary =
    Из { $total } { $total ->
        [one] ноты
        [few] нот
        [many] нот
       *[other] ноты
    } плагина { $source }: { $exact } — точно в { $target }, { $approximated } — заменены самым похожим инструментом, { $dropped } — без аналога.
maps-pair-convert = Конвертировать { $source } → { $target }
maps-pair-rack-lead = Играете вживую в Ableton?
maps-pair-rack-link = Скачать рэк (.adg)
maps-pair-rack = Поставьте его перед { $target }: { $sourceMidi } звучит правильно, без конвертации файла. Live 11 и 12.
maps-pair-rack-dropped = Инструменты, которых нет в { $target }, молчат; в их строках видно только название ноты.
maps-steps-label = Конвертация в три шага
maps-reverse = ⇄ В обратную сторону
maps-exact-count = точно: { $count }
maps-approximated-count = заменено: { $count }
maps-kit-missing-count = инструментов установки нет в { $target }: { $count }
maps-percussion-missing-count = перкуссии нет в { $target }: { $count }
maps-rows = Строки
maps-rows-changes = Изменённые { $count }
maps-column-engine-note = Нота { $engine }
maps-column-engine-drum = Инструмент { $engine }
maps-column-to = в
maps-column-result = Результат
maps-no-equivalent = нет аналога
maps-status-exact = точно
maps-status-approximated = заменено
maps-status-dropped = убрано
maps-changes-heading = Что меняется
maps-changes-plays = заменяет: { $sources }
maps-changes-dropped = В { $target } нет инструмента для: { $sources }.
maps-changes-none = Каждая нота из { $source } попадает в { $target } на свой инструмент.
maps-table-heading = Все ноты по инструментам
maps-more-from = Другие конвертации из { $engine }
maps-full-maps = Полные маппинги нот:
maps-index-drum-maps = Драм-карты каждого плагина для DAW: Cubase, Reaper, Studio One, Ableton Live и Logic Pro
maps-engine-description-drum-maps = Бесплатные драм-карты для Cubase, Reaper, Studio One, Ableton и Logic.
maps-daw-heading = Драм-карты для DAW
maps-daw-intro = Загрузите один из этих файлов в DAW, чтобы видеть названия инструментов { $engine } на клавишах пиано-ролла, или распечатайте маппинг.
maps-daw-how = Как загрузить драм-карту в Reaper, Cubase, Studio One, Ableton Live или Logic Pro
maps-note-map-pdf = Маппинг
maps-note-map-pdf-label = Маппинг { $engine } (PDF)
drum-maps-title =
    { $count ->
        [one] Драм-карты для Cubase, Reaper, Studio One, Ableton и Logic: { $count } плагин
        [few] Драм-карты для Cubase, Reaper, Studio One, Ableton и Logic: { $count } плагина
        [many] Драм-карты для Cubase, Reaper, Studio One, Ableton и Logic: { $count } плагинов
       *[other] Драм-карты для Cubase, Reaper, Studio One, Ableton и Logic: { $count } плагина
    }
drum-maps-title-short =
    { $count ->
        [one] Драм-карты для DAW: { $count } плагин
        [few] Драм-карты для DAW: { $count } плагина
        [many] Драм-карты для DAW: { $count } плагинов
       *[other] Драм-карты для DAW: { $count } плагина
    }
drum-maps-description =
    { $count ->
        [one] Бесплатные драм-карты для { $count } барабанного плагина: drum maps для Cubase (.drm), названия нот для Reaper (.txt), pitch lists для Studio One (.pitchlist), рэки для Ableton Live (.adg) и шаблоны Step Sequencer для Logic Pro (.pattern).
       *[other] Бесплатные драм-карты для { $count } барабанных плагинов: drum maps для Cubase (.drm), названия нот для Reaper (.txt), pitch lists для Studio One (.pitchlist), рэки для Ableton Live (.adg) и шаблоны Step Sequencer для Logic Pro (.pattern).
    }
drum-maps-heading = Драм-карты для DAW
drum-maps-intro =
    { $count ->
        [one] Бесплатные драм-карты для { $count } барабанного плагина, сделанные из тех же маппингов, что использует конвертер. В каждом файле есть названия всех нот, на которые реагирует плагин, поэтому пиано-ролл показывает названия инструментов вместо номеров нот. Файлы используют номера нот MIDI, поэтому подходят для любой нумерации октав.
       *[other] Бесплатные драм-карты для { $count } барабанных плагинов, сделанные из тех же маппингов, что использует конвертер. В каждом файле есть названия всех нот, на которые реагирует плагин, поэтому пиано-ролл показывает названия инструментов вместо номеров нот. Файлы используют номера нот MIDI, поэтому подходят для любой нумерации октав.
    }
drum-maps-pick-daw = Ваша DAW
drum-maps-most-used = Самые популярные
drum-maps-how-heading = Как загрузить драм-карту
drum-maps-reaper = В MIDI-редакторе выберите File → Note/CC names → Load note/CC names from file и укажите файл .txt.
drum-maps-cubase = Откройте MIDI → Drum Map Setup, нажмите Load и выберите файл .drm. Затем выберите карту в поле Drum Map в инспекторе дорожки.
drum-maps-studio-one = В окне Edit нажмите значок гаечного ключа, чтобы показать названия нот, и перетащите на них файл .pitchlist. Сохраните его через меню Pitch Names, чтобы использовать снова.
drum-maps-ableton = Перетащите файл .adg на барабанную дорожку в Live 11 или 12, перед плагином. Откройте клип: каждая строка MIDI-редактора показывает название своего инструмента. Ноты звучат без изменений.
drum-maps-logic = Скопируйте файл .pattern на Mac в папку ~/Music/Audio Music Apps/Step Sequencer Settings/Patterns. В Logic Pro откройте Step Sequencer барабанной дорожки и Pattern Browser (⌥⇧B), выберите Patterns → User и щёлкните по шаблону. Каждая строка показывает название своего инструмента и играет его ноту.
drum-maps-pdf = Откройте .pdf в любой программе для PDF: в нём все ноты по инструментам, с номерами и названиями. Распечатайте его или держите рядом с DAW.
drum-maps-other = FL Studio и Bitwig Studio не умеют загружать файлы с названиями нот. Найдите нужный инструмент по маппингу плагина или сконвертируйте MIDI под плагин, на котором играете.
drum-maps-list-heading = Драм-карты всех плагинов ({ $count })
drum-maps-download-label = Драм-карта { $engine } для { $daw }
