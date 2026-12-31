<?php

declare(strict_types=1);

// The words of the notes card and of the reminders (ADR-010). They travel with the answers of the notes API in the
// language of the request, so no page carries them. The placeholders :n, :max and :time are filled in by the browser.

return [
    'title' => 'Заметки',
    'new' => 'Новая заметка',
    'empty' => 'Заметок пока нет',
    'nothing_found' => 'Ничего не найдено',
    'filter' => 'Поиск по заметкам',
    'list' => 'Ваши заметки',
    'text' => 'Заметка',
    'text_hint' => 'Первая строка это заголовок. Пожалуйста, не храните здесь пароли.',
    'counter' => ':n из :max знаков',
    'count' => ':n из :max заметок',
    'remind' => 'Напомнить',
    'remind_clear' => 'Убрать напоминание',
    'remind_at' => 'Напоминание: :time',
    'time_passed' => 'Время прошло',
    'save' => 'Сохранить',
    'cancel' => 'Отмена',
    'delete' => 'Удалить',
    'delete_confirm' => 'Удалить эту заметку?',
    'close' => 'Закрыть',
    'unreadable' => 'Эту заметку не удаётся прочитать: изменился ключ приложения.',
    'footer' => 'Напоминания работают, пока панель открыта.',
    'reminder' => [
        'title' => 'Напоминание',
        'snooze_10' => 'Через 10 минут',
        'snooze_hour' => 'Через час',
        'snooze_tomorrow' => 'До завтра',
        'open' => 'Открыть заметку',
        'close' => 'Закрыть',
    ],
    'missed' => [
        'text' => 'Пропущено напоминаний: :n',
        'open' => 'Открыть заметки',
        'close' => 'Закрыть',
    ],
    'error' => [
        'save' => 'Не получилось сохранить заметку.',
        'load' => 'Не получилось загрузить заметки.',
        'throttle' => 'Слишком много запросов, попробуйте позже.',
    ],
];
