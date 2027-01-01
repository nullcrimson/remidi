brand-tagline = конвертер MIDI для барабанных плагинов
nav-converter = Конвертер
nav-note-maps = Маппинги
nav-drum-maps = Драм-карты
section-guide-label = Как пользоваться
section-guide-heading = Как конвертировать MIDI ударных
section-faq-label = FAQ
section-faq-heading = Частые вопросы
section-issue-label = Сообщить о проблеме
section-issue-heading = Сообщить о проблеме
section-contact-label = Контакты
section-contact-heading = Контакты
section-terms-label = Условия
section-terms-heading = Условия использования
skip-to-content = Перейти к содержимому
nav-main = Главное меню
nav-site = Сайт
lang-menu-label = Язык
lang-load-failed = Не удалось загрузить язык: { $language }. Проверьте соединение и попробуйте ещё раз.
error-unknown-engine =
    Неизвестный { $role ->
        [source] исходный
       *[target] целевой
    } плагин «{ $id }»
error-bad-midi = Конвертер не может прочитать этот файл — похоже, это не MIDI
error-no-such-part = В этом файле нет нот в партии, выбранной как ударные
error-bad-preset = Это не файл пресета
error-bad-overrides = Не удалось прочитать изменения нот
error-bad-missing = Неизвестная настройка для недостающих инструментов
error-internal = Что-то пошло не так
error-wasm-unavailable = Не удалось загрузить конвертер
error-detail = Подробности: { $detail }
blocker-files-and-engines = Добавьте файл .mid и выберите оба плагина
blocker-files = Сначала добавьте файл .mid
blocker-engines = Выберите, из какого плагина и в какой конвертировать
channel-auto = Авто
channel-all = Все каналы
channel-number = { $channel }
channel-hint-auto = канал 10 или единственная партия с нотами · иначе выбираете вы
channel-hint-all = конвертируются все каналы
channel-hint-one = конвертируется только канал { $channel }
missing-nearest = Заменить
missing-drop = Убрать
missing-hint-nearest = заменяются самым похожим инструментом
missing-hint-drop = убираются из файла
missing-hint-moved =
    { $count ->
        [0] ничего не заменяется
        [one] заменяется { $count } инструмент
        [few] заменяются { $count } инструмента
        [many] заменяются { $count } инструментов
       *[other] заменяется { $count } инструмента
    }
missing-hint-dropped =
    { $count ->
        [0] ничего не убирается
        [one] убирается { $count } инструмент
        [few] убираются { $count } инструмента
        [many] убираются { $count } инструментов
       *[other] убирается { $count } инструмента
    }
files-unreadable =
    Не удалось прочитать { $names }. Выберите { $count ->
        [1] файл
       *[other] файлы
    } ещё раз.
preset-skipped =
    { $count ->
        [one] В «{ $name }» пропущено { $count } изменение: такого инструмента в этой версии нет.
        [few] В «{ $name }» пропущено { $count } изменения: таких инструментов в этой версии нет.
        [many] В «{ $name }» пропущено { $count } изменений: таких инструментов в этой версии нет.
       *[other] В «{ $name }» пропущено { $count } изменения: таких инструментов в этой версии нет.
    }
import-failed = Не удалось импортировать { $file }: { $error }
import-at-cap = Не удалось импортировать { $file }: пресетов уже максимум ({ $cap })
presets-unsaved = Не удалось сохранить пресеты: хранилище браузера переполнено или заблокировано. После перезагрузки они пропадут.
presets-unreadable = Не удалось прочитать некоторые сохранённые пресеты, поэтому их нет в списке. Они не удалены.
import-done = Пресет «{ $name }» импортирован.
import-done-skipped =
    Пресет «{ $name }» импортирован, но пропущено { $count ->
        [one] { $count } изменение
        [few] { $count } изменения
        [many] { $count } изменений
       *[other] { $count } изменения
    }.
edit-line = { $drum }: { $now } (по умолчанию { $byDefault })
edit-more = + ещё { $count }
app-intro = Конвертируйте MIDI для GetGood Drums, EZdrummer, Superior Drummer 3, Addictive Drums 2, General MIDI, Guitar Pro и ещё более чем 120 плагинов. Всё работает прямо в браузере — файлы никуда не загружаются.
app-loading = Загружаем конвертер…
convert-error = Ошибка: { $error }
notice-dismiss = Закрыть
channel-label = Канал ударных
channel-tip-title = Какие ноты конвертируются
channel-tip = «Авто» конвертирует канал 10 — канал ударных в General MIDI — и не трогает остальные инструменты; если в дорожке с ударными есть ноты и на других каналах, их можно добавить после конвертации. Если канала 10 в файле нет, конвертируется единственная партия с нотами, а если таких партий несколько, конвертер спросит, какие из них — ударные. Он спросит и тогда, когда в целевом плагине нет инструмента ни для одной ноты канала 10, а в других партиях есть ноты. Чтобы конвертировать по каналу, выберите его номер или «Все каналы».
missing-label = Недостающие инструменты
missing-tip-title = Если в целевом плагине нет инструмента
missing-tip = «Заменить» ставит вместо него самый похожий инструмент: крэш вместо чайны, третий том вместо четвёртого. «Убрать» просто удаляет его ноты. Гоуст-ноты, римшоты и другие приёмы игры на инструменте, который в плагине есть, всегда становятся обычным ударом. Томы по порядку распределяются по томам целевого плагина, так что в сбивках высокие томы остаются высокими, а низкие — низкими.
unrecognized-label = Нераспознанные ноты
unrecognized-tip-title = Если в исходном плагине нет ноты
unrecognized-tip = В файле могут быть ноты, которых нет в маппинге исходного плагина, — например, если партия написана для другой установки. «Убрать» удаляет их из файла. «Оставить как есть» сохраняет номер каждой ноты, и она запускает то, что стоит на этом номере в целевом плагине. В отчёте они видны в обоих случаях, а для оставленных нот — ещё и инструмент, который они запускают.
unrecognized-remove = Убрать
unrecognized-keep = Оставить как есть
unrecognized-hint-remove = убираются из файла
unrecognized-hint-keep = остаются на своих номерах
edited-review =
    { $count ->
        [one] { $count } инструмент изменён
        [few] { $count } инструмента изменены
        [many] { $count } инструментов изменено
       *[other] { $count } инструмента изменено
    } — посмотреть изменения
edited-review-saved =
    { $count ->
        [one] { $count } инструмент изменён
        [few] { $count } инструмента изменены
        [many] { $count } инструментов изменено
       *[other] { $count } инструмента изменено
    } — посмотреть изменения (пресет «{ $name }»)
edited-review-unsaved =
    { $count ->
        [one] { $count } инструмент изменён
        [few] { $count } инструмента изменены
        [many] { $count } инструментов изменено
       *[other] { $count } инструмента изменено
    } — посмотреть изменения, в пресет «{ $name }» не сохранены
edited-differ =
    { $count ->
        [one] { $count } инструмент отличается
        [few] { $count } инструмента отличаются
        [many] { $count } инструментов отличаются
       *[other] { $count } инструмента отличаются
    } от стандартного маппинга
edited-click = Нажмите, чтобы посмотреть или сбросить.
edited-count = изменено: { $count }
edited-count-unsaved = изменено: { $count } · не сохранено
octave-label = Октавы начинаются с
octave-tip-title = Меняются только подписи
octave-tip = Задаёт, в какой октаве MIDI-нота 0, чтобы названия нот совпадали с вашей DAW. Сами ноты в файле не меняются.
canon-picker-label = Инструмент для ноты { $note }
canon-picker-heading = ИСТОЧНИК · { $note }
close = Закрыть
dropzone-heading = ПЕРЕТАЩИТЕ .MID
dropzone-presets = или экспортированный пресет (.json)
convert-running = конвертирую
convert-button = Конвертировать
convert-button-ready =
    { $count ->
        [one] Конвертировать { $count } файл
        [few] Конвертировать { $count } файла
        [many] Конвертировать { $count } файлов
       *[other] Конвертировать { $count } файла
    } для { $target }
settings-heading = Настройки
engine-from = ИЗ
engine-to = В
engine-swap = Поменять местами
engine-choose = Выберите плагин…
engine-picker-heading = Выберите плагин: { $side }
engine-taken = Плагин { $engine } уже выбран в поле «{ $side }».
filter-clear = Очистить поиск
note-picker-label = Целевая нота для { $drum }
note-picker-heading = ЦЕЛЬ · { $drum }
source-picker-label = Исходная нота для { $drum }
source-picker-heading = ВХОДЯЩИЕ · { $drum }
mid-badge = MID
plan-error = Не удалось загрузить редактор нот: { $error }
plan-error-reset = Сбросить изменения
crash-heading = Что-то пошло не так
crash-body = В конвертере произошла ошибка, и он не может работать дальше. Обычно помогает обновить страницу. Если ошибка повторяется, возможно, повреждён один из сохранённых пресетов.
crash-reload = Обновить
crash-reset = Сбросить сохранённые данные…
crash-reset-confirm = Удалить сохранённые пресеты, избранное и настройки?
crash-reset-do = Удалить и обновить
cancel = Отмена
saved-group = Сохранённые маппинги
saved-heading = ПРЕСЕТЫ
edit-back = ← Назад
edit-heading = Редактор нот
edit-advanced = Дополнительно — маппинг исходных нот
summary-matched =
    { $coverage ->
        [all]
            { $total ->
                [1] Единственный инструмент { $source } есть в { $target }
                [one] Все { $matched } инструмент { $source } есть в { $target }
                [few] Все { $matched } инструмента { $source } есть в { $target }
               *[other] Все { $matched } инструментов { $source } есть в { $target }
            }
       *[some]
            { $total ->
                [one] { $matched } из { $total } инструмента { $source } есть в { $target }
               *[other] { $matched } из { $total } инструментов { $source } есть в { $target }
            }
    }; { $moved ->
        [0] ни один не меняет ноту
        [one] { $moved } переходит на новую ноту
       *[other] { $moved } переходят на новые ноты
    }
summary-edit-tip-title = Настройте любой инструмент
summary-edit-tip = Любому инструменту можно назначить другую ноту — выберите её в списке или на клавишах пианино. Изменения применятся при конвертации, и их можно сохранить как пресет.
summary-edit = Изменить отдельные ноты →
summary-rack-label = Скачать рэк Ableton для { $source } → { $target } (.adg)
summary-rack = Рэк Ableton
summary-rack-tip-title = Играйте вживую в Ableton
summary-rack-tip = MIDI Effect Rack для Live 11 и 12. Поставьте его перед { $target }, и MIDI для { $source } зазвучит правильно, без конвертации файла. Учитывает ваши изменения нот и настройку «Недостающие инструменты».
rack-saved = Рэк сохранён: { $file }. Перетащите его на MIDI-дорожку, перед { $target }. В клипе каждая строка показывает инструмент и ноту, на которой он теперь звучит.
rack-saved-dropped =
    Рэк сохранён: { $file }. Перетащите его на MIDI-дорожку, перед { $target }. { $count ->
        [one] У { $count } инструмента, которого нет в { $target }, в клипе нет названия строки, только нота вроде D1, и он молчит.
        [few] У { $count } инструментов, которых нет в { $target }, в клипе нет названий строк, только ноты вроде D1, и они молчат.
        [many] У { $count } инструментов, которых нет в { $target }, в клипе нет названий строк, только ноты вроде D1, и они молчат.
       *[other] У { $count } инструмента, которых нет в { $target }, в клипе нет названий строк, только ноты вроде D1, и они молчат.
    }
rack-failed = Не удалось создать рэк: { $error }
missing-detail-moved = Заменены другим инструментом
missing-detail-dropped = Убраны из файла
detail-edit = Изменить в редакторе нот →
summary-detail-heading =
    { $total ->
        [one] { $total } инструмент в этом маппинге
        [few] { $total } инструмента в этом маппинге
        [many] { $total } инструментов в этом маппинге
       *[other] { $total } инструмента в этом маппинге
    }
summary-detail-moved = на новой ноте
summary-detail-same = уже на своей ноте
summary-detail-variant = на похожем варианте
summary-detail-swapped = заменены другим инструментом
summary-detail-dropped = убраны
summary-detail-unplayed = нет в исходном плагине
summary-reason-same = одна и та же нота в обоих плагинах
summary-reason-variant = в { $target } нет точного аналога — звучит вариант того же инструмента
summary-reason-swapped = в { $target } нет аналога — звучит самый похожий инструмент
summary-reason-dropped = в { $target } нет аналога, поэтому убраны
summary-reason-unplayed = нет ноты в { $source }
row-extras-dropped =
    { $count ->
        [one] Ещё { $count } исходная нота тоже запускает { $drum }: { $notes }. Целевой ноты для неё нет.
        [few] Ещё { $count } исходные ноты тоже запускают { $drum }: { $notes }. Целевой ноты для них нет.
        [many] Ещё { $count } исходных нот тоже запускают { $drum }: { $notes }. Целевой ноты для них нет.
       *[other] Ещё { $count } исходной ноты тоже запускают { $drum }: { $notes }. Целевой ноты для них нет.
    }
row-extras =
    { $count ->
        [1] Ещё { $count } исходная нота тоже запускает { $drum }: { $notes }. Обе уходят на { $target }.
        [one] Ещё { $count } исходная нота тоже запускает { $drum }: { $notes }. Все уходят на { $target }.
        [few] Ещё { $count } исходные ноты тоже запускают { $drum }: { $notes }. Все уходят на { $target }.
        [many] Ещё { $count } исходных нот тоже запускают { $drum }: { $notes }. Все уходят на { $target }.
       *[other] Ещё { $count } исходной ноты тоже запускают { $drum }: { $notes }. Все уходят на { $target }.
    }
row-reset = Сбросить { $drum }
edit-filter-label = Поиск инструмента
edit-filter-placeholder = поиск…
library-filter-placeholder = поиск…
edit-show = Показать
edit-show-all = Все { $count }
edit-show-changed = Изменённые { $count }
edit-show-issues = Проблемы { $count }
edit-actions = Действия редактора
edit-changes =
    { $count ->
        [0] Нет изменений
        [one] { $count } изменение
        [few] { $count } изменения
        [many] { $count } изменений
       *[other] { $count } изменения
    }
edit-reset-all = Сбросить всё
edit-done = Готово
row-no-source = нет исходной ноты
row-dropped = убрано
row-chain-hint = В { $target } нет { $drum }, поэтому звучит { $standIn }. После вашего изменения { $standIn } попадает на { $landed }. Нажмите, чтобы перейти к { $standIn }.
rows-drum = ИНСТРУМЕНТ
rows-source = ИСТОЧНИК
rows-target = ЦЕЛЬ
rows-plays = ЗВУЧИТ
rows-none = Ничего не найдено
rows-reassigned = { $note } — раньше { $from }, теперь { $drum }
preset-tip-title = Сохраните маппинг на потом
preset-tip = Пара ИЗ→В и все изменения нот сохранятся кнопкой на главном экране — одно нажатие, и всё снова загружено. Хранится только в этом браузере.
preset-update-open = Обновить пресет
preset-save-open = Сохранить как пресет
preset-name = Название пресета
preset-update = Обновить
preset-save-new = Сохранить как новый
preset-save = Сохранить
preset-exists = Пресет для { $pair } уже есть.
preset-at-cap = Больше пресетов не поместится: максимум { $cap }.
source-unassigned = — не назначено
source-unmapped = нет в маппинге
source-clear = Убрать исходную ноту { $note }
source-add-label = Добавить исходную ноту
source-add-placeholder = номер ноты 0–127
source-add = добавить
source-add-invalid = Введите номер ноты от 0 до 127
library-group = Плагин: { $side }
library-filter = Поиск плагина: { $side }
library-hint = Начните вводить название. Стрелки — перемещение, Enter — выбрать, Ctrl+Enter — добавить в избранное или убрать из него.
library-list = Плагины: { $side }
library-favourites = Избранное
library-all = Все плагины
library-none = ничего не найдено
files-added = Добавлено: { $names }.
files-skipped = Пропущено: { $names }. Подходят только файлы .mid и экспортированные пресеты (.json)
drop-empty = Ничего не добавлено: среди перетащенного нет файлов. Если вы перетащили клип из DAW, сначала экспортируйте его в файл .mid.
files-failed-reason =
    { $reason ->
        [unreadable] не читается
        [parts] партии не выбраны
       *[other] ошибка
    }
files-replaced =
    { $count ->
        [one] { $names } заменён только что добавленным файлом.
        [few] { $names } заменены только что добавленными файлами.
        [many] { $names } заменены только что добавленными файлами.
       *[other] { $names } заменены только что добавленными файлами.
    }
files-drop = Перетащите один или несколько файлов .mid в любое место
files-choose = Выбрать файлы
files-presets = Экспортированные пресеты (.json) добавляются так же.
files-sample = Попробовать на примере грува
files-sample-needs-from = Сначала выберите, из какого плагина конвертировать
files-remove = Убрать { $name }
files-add-more = + добавить ещё
files-clear = очистить
step-file = Ваш файл с барабанами
step-engines = Из одного маппинга ударных в другой
step-convert = Конвертировать
step-done = готово
files-sample-lead = Нет файла под рукой?
handoff-lead = Работаете за компьютером? Отправьте себе эту страницу.
handoff-share = Отправить страницу
handoff-copied = Ссылка скопирована
handoff-failed = Скопируйте этот адрес:
chip-rename = Переименовать
chip-duplicate = Дублировать
chip-export = Экспортировать
chip-rack = Рэк Ableton
chip-delete = Удалить
chip-rename-label = Переименовать { $name }
chip-rename-save = Сохранить название
chip-rename-cancel = Отменить переименование
chip-overrides = изменено: { $count }
chip-unavailable = плагин недоступен
chip-edit = Изменить ноты: { $name }
chip-more = Другие действия: { $name }
chip-at-cap = пресетов уже максимум
done-tag-converted =
    { $count ->
        [one] { $count } нота конвертирована
        [few] { $count } ноты конвертированы
        [many] { $count } нот конвертировано
       *[other] { $count } ноты конвертировано
    }
done-tag-nothing = ничего не конвертировано
done-tag-approximated = заменено: { $count }
done-tag-dropped = убрано: { $count }
done-tag-unrecognized = не распознано: { $count }
done-tag-untouched = без изменений на других каналах: { $count }
done-tag-failed = ошибок: { $count }
done-file-approximated = заменено: { $count }
done-file-dropped = убрано: { $count }
done-file-unrecognized = не распозн.: { $count }
done-file-clean = без потерь
done-badge =
    { $tone ->
        [danger] Предупреждение
       *[accent] Готово
    }
done-heading =
    { $count ->
        [one] { $count } файл конвертирован
        [few] { $count } файла конвертированы
        [many] { $count } файлов конвертировано
       *[other] { $count } файла конвертировано
    } → { $target }
done-edited =
    { $count ->
        [one] { $count } инструмент изменён
        [few] { $count } инструмента изменены
        [many] { $count } инструментов изменено
       *[other] { $count } инструмента изменено
    }
done-download-one = ↓ Скачать .mid
done-download-zip =
    ↓ Скачать { $count ->
        [one] { $count } файл
        [few] { $count } файла
        [many] { $count } файлов
       *[other] { $count } файла
    } (.zip)
done-files = Конвертированные файлы
done-file-download = ↓ .mid
tip-link = Угостить кофе
tip-ask = Я делаю Drumverter один, в свободное время. Если он избавил вас от возни с нотами вручную, чашка кофе поможет ему и дальше оставаться бесплатным и без рекламы.
tip-amounts = Поддержать автора
tip-other = Другая сумма
update-region = Новая версия
update-ready = Вышла новая версия Drumverter.
update-needed = В этой вкладке открыта старая версия Drumverter, а нужного ей файла уже нет. Обновите страницу, чтобы продолжить.
update-loss = После обновления добавленные файлы пропадут.
update-keeps = Сохранённые пресеты и настройки останутся.
update-loss-presets = Пресеты, созданные в этой вкладке, тоже пропадут.
update-reload = Обновить
done-view-report = Посмотреть отчёт →
done-convert-more = Конвертировать ещё
done-convert-more-hint = Следующий файл? Плагины и настройки останутся прежними.
done-report-mapping = Неправильная нота? Сообщить
done-lost-many = Не попало в файл: { $lost } из { $read } нот.
done-removed =
    { $count ->
        [one] { $count } нота из вашего файла отсутствует в маппинге { $source }, поэтому она удалена. Не тот источник?
        [few] { $count } ноты из вашего файла отсутствуют в маппинге { $source }, поэтому они удалены. Не тот источник?
        [many] { $count } нот из вашего файла отсутствуют в маппинге { $source }, поэтому они удалены. Не тот источник?
       *[other] { $count } ноты из вашего файла отсутствуют в маппинге { $source }, поэтому они удалены. Не тот источник?
    }
done-kept =
    { $count ->
        [one] { $count } нота из вашего файла отсутствует в маппинге { $source }, поэтому она осталась на своём номере. Не тот источник?
        [few] { $count } ноты из вашего файла отсутствуют в маппинге { $source }, поэтому они остались на своих номерах. Не тот источник?
        [many] { $count } нот из вашего файла отсутствуют в маппинге { $source }, поэтому они остались на своих номерах. Не тот источник?
       *[other] { $count } ноты из вашего файла отсутствуют в маппинге { $source }, поэтому они остались на своих номерах. Не тот источник?
    }
done-kept-plays =
    { $count ->
        [one] { $count } из них теперь запускает инструмент плагина { $target }: { $list }.
        [few] { $count } из них теперь запускают инструменты плагина { $target }: { $list }.
        [many] { $count } из них теперь запускают инструменты плагина { $target }: { $list }.
       *[other] { $count } из них теперь запускают инструменты плагина { $target }: { $list }.
    }
done-pick-source = Выбрать другой источник
done-assign-notes = Назначить ноты
done-convert-from = Конвертировать заново из { $engine }
done-read-as = Прочитано по маппингу { $source }.
done-back-to = Назад: { $previous }
done-left-out = { $file } пропущен: его партии ударных не выбраны.
done-left-out-pick = Выбрать партии ударных
done-damaged-file = Файл { $file } повреждён: части данных в нём не было. Всё, что уцелело, конвертировано.
done-damage-track-cut-bar = Дорожка { $track } обрывается на такте { $bar }; остальной её части в файле не было.
done-damage-track-cut-tick = Дорожка { $track } обрывается на тике { $tick }; остальной её части в файле не было.
done-damage-tracks-missing = В файле указано дорожек: { $declared }; прочитать удалось только { $read }.
error-needs-parts = Сначала выберите партии ударных в этом файле.
parts-question = Какие партии { $file } — ударные?
parts-why = На канале 10, обычном канале ударных, в нём ничего нет, а ноты есть в { $count } партиях. Отметьте все партии ударных; остальное останется как есть.
parts-why-unplayed =
    { $count ->
        [one] На канале 10 { $count } нота, а в плагине { $target } нет для неё инструмента. Отметьте все партии ударных; остальное останется как есть.
        [few] На канале 10 { $count } ноты, а в плагине { $target } нет для них инструмента. Отметьте все партии ударных; остальное останется как есть.
        [many] На канале 10 { $count } нот, а в плагине { $target } нет для них инструмента. Отметьте все партии ударных; остальное останется как есть.
       *[other] На канале 10 { $count } ноты, а в плагине { $target } нет для них инструмента. Отметьте все партии ударных; остальное останется как есть.
    }
parts-why-picked = Как ударные конвертируются только отмеченные партии; остальное останется как есть.
parts-plays-as = Что сыграет каждая из них, если источник — { $source }:
parts-track-named = Дорожка «{ $name }» · канал { $channel }
parts-track-unnamed = Дорожка { $track } · канал { $channel }
parts-notes =
    { $count ->
        [one] { $count } нота
        [few] { $count } ноты
        [many] { $count } нот
       *[other] { $count } ноты
    }
parts-unknown = неизвестных: { $count }
parts-more = ещё { $count }
parts-same-as = Отметить те же дорожки, что в { $file }
blocker-parts = Отметьте партии ударных выше, чтобы сконвертировать
convert-ready-now =
    { $count ->
        [one] Сконвертировать { $count } готовый файл
        [few] Сконвертировать { $count } готовых файла
        [many] Сконвертировать { $count } готовых файлов
       *[other] Сконвертировать готовые файлы: { $count }
    }
done-offer =
    { $count ->
        [one] { $count } нота ещё не сконвертирована
        [few] { $count } ноты ещё не сконвертированы
        [many] { $count } нот ещё не сконвертировано
       *[other] Ещё не сконвертировано нот: { $count }
    }
done-offer-plays = Если источник — { $source }: { $drums }
done-offer-ask =
    { $parts ->
        [several] Конвертируйте эти партии, только если все они относятся к ударным. Если среди них есть бас или другой инструмент, оставьте их как есть.
       *[one] Если эта партия относится к ударным, сконвертируйте и её. Если это бас или другой инструмент, оставьте её как есть.
    }
done-offer-convert =
    { $parts ->
        [several] Сконвертировать и все эти партии
       *[one] Сконвертировать и эту партию
    }
source-fit-missing =
    { $missed ->
        [all]
            { $hits ->
                [one] Плагин { $source } не знает единственную ноту вашего файла.
               *[other] Плагин { $source } не знает ни одной из { $hits } нот вашего файла.
            }
       *[some] Плагин { $source } не знает { $missing } из { $hits } нот вашего файла.
    }
source-fit-all = Плагин { $engine } знает все ноты.
source-fit-some = Плагин { $engine } знает { $count } из них.
source-use = Использовать { $engine }
source-fit-target =
    { $known ->
        [all] Плагин { $target } знает все ноты: возможно, файл уже в его маппинге.
       *[some] Плагин { $target } знает { $count } из них: возможно, файл уже в его маппинге.
    }
source-target-fits =
    { $known ->
        [all] Плагин { $target } знает все ноты: возможно, файл уже в его маппинге. { $swap }
       *[some] Плагин { $target } знает { $count } из них: возможно, файл уже в его маппинге. { $swap }
    }
source-swap = Конвертировать наоборот: { $target } → { $source }
source-ask =
    { $lacks ->
        [kick] Судя по маппингу { $source }, в вашем файле нет бочки, а { $missing } из { $hits } нот распознать не удалось.
        [snare] Судя по маппингу { $source }, в вашем файле нет малого, а { $missing } из { $hits } нот распознать не удалось.
       *[kickAndSnare] Судя по маппингу { $source }, в вашем файле нет ни бочки, ни малого, а { $missing } из { $hits } нот распознать не удалось.
    }
source-ask-switch = Конвертировать как { $engine }
source-ask-pick = Выбрать другой источник
source-ask-anyway = Всё равно конвертировать
drop-missing = Убрать недостающие инструменты и конвертировать заново
report-dropped = Убрано
report-approximated = Заменено
report-unrecognized = Не распознано
report-dropped-hint = в плагине { $target } нет такого инструмента
report-approximated-hint = заменены самым похожим инструментом
report-unrecognized-hint = нет в маппинге { $source } — убраны из файла
report-unrecognized-hint-kept = нет в маппинге { $source } — оставлены на своих номерах
report-kept-plays = запускает { $drum } в плагине { $target }
report-kept-free = в плагине { $target } здесь нет инструмента
report-pick-target = Выбрать ноту →
report-assign = Назначить →
report-across =
    { $summary } в { $count ->
        [one] { $count } файле
        [few] { $count } файлах
        [many] { $count } файлах
       *[other] { $count } файлах
    }
report-contact = Неправильная нота или в списке нет нужного плагина? Создайте { $issue } или напишите на { $email }.
report-contact-issue = issue на GitHub
report-unchanged = Без изменений
report-unchanged-hint = другие дорожки / каналы
report-unchanged-entry = Ноты на других дорожках и каналах остались как были
report-channel = Канал ударных →
report-nothing = Ничего не конвертировано
report-nothing-channel = — на выбранном канале нет нот ударных. Выберите другой канал или «Все каналы».
report-nothing-notes = — в файле не нашлось нот ударных.
report-nothing-placed = — в файле есть ноты ударных, но ни одну не удалось конвертировать. Причины — в списке ниже.
report-clean = Конвертация без потерь
report-clean-detail = — все инструменты нашлись в { $target } один в один.
report-heading = Отчёт о конвертации
converter-title = Drumverter — бесплатный конвертер MIDI для барабанных плагинов
maps-popular = Популярные конвертации
maps-pair-link = Из { $source } в { $target }
