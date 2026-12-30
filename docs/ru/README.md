# dskripchenko/laravel-admin-mascot

> 🌐 [English](../../README.md) · **Русский** · [Deutsch](../de/README.md) · [中文](../zh/README.md)

Анимированный маскот для панелей на [`dskripchenko/laravel-admin`](https://github.com/dskripchenko/laravel-admin):
небольшой персонаж, который реагирует на действия людей в панели, не мешает работать, и которого настраивают
администратор и каждый человек.

[![CI](https://github.com/dskripchenko/laravel-admin-mascot/actions/workflows/ci.yml/badge.svg)](https://github.com/dskripchenko/laravel-admin-mascot/actions/workflows/ci.yml)
[![Packagist](https://img.shields.io/packagist/v/dskripchenko/laravel-admin-mascot)](https://packagist.org/packages/dskripchenko/laravel-admin-mascot)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)

## Установка

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

Затем выдайте право `admin.mascot.view` ролям, которые должны видеть маскота. Пакету нужен
`dskripchenko/laravel-admin` ^1.84, выпуск с расширением фронтенда и рабочей страницей группы настроек. Подробнее:
[Быстрый старт](getting-started.md).

## Что он делает

- **Реакции.** Задумывается на долгих запросах, смотрит на палитру поиска, серьёзнеет перед опасным действием,
  закрывает глаза, пока вводится секрет, реагирует на успех и на ошибки, засыпает, когда никого нет.
- **Тихий по умолчанию.** Без звука, не забирает фокус, говорит редко и не повторяется подряд. У каждого человека
  есть пауза, тихий режим и «не беспокоить», у администратора есть политика.
- **Ваши пункты в его меню.** Проект добавляет ссылки и действия в меню маскота в PHP, с правами
  ([Пункты проекта в меню](project-menu.md)).
- **Настройки на трёх уровнях.** Файл конфигурации, страница настроек панели для администраторов и экран «Маскот» для
  каждого человека. Личные настройки хранятся на сервере и следуют за человеком в другой браузер.
- **Приватность по построению.** Маскот получает только типы событий, но не введённый текст, запросы, записи и
  сообщения. Без телеметрии и запросов к сторонним сервисам. Закрытые глаза на поле пароля это украшение, а не
  защита.
- **Доступность.** Учитывает `prefers-reduced-motion`, ставится на паузу, для экранных дикторов декоративен, скрыт на
  узких экранах и при печати.
- **Лёгкий.** Загрузчик в 1,5 КБ (gzip) решает, нужно ли остальное. Рантайм в 15 КБ загружается только тому, кто
  должен увидеть маскота. CSS и Web Animations, без WASM и встроенных скриптов.
- **По панелям.** У отдельной панели свои настройки ([Настройка](configuration.md#панели)).
- **Локализация.** Английский и русский.

## В планах

- **1.1.** Свой персонаж: пак из файлов SVG и CSS, `php artisan mascot:validate`, перетаскивание маскота.
- **1.2.** Подсказки экранов, поиск по документации, переход в вашу поддержку.
- **1.3.** Ответы языковой модели через `laravel-llm`, только на явный вопрос.
- **1.4.** Адаптеры Rive и Lottie, сезонные облики.

Встроенный персонаж «Шарик» (`ball`) в 1.0 входит в сборку. См. [дорожную карту](roadmap.md).

## Документация

- [Быстрый старт](getting-started.md)
- [Концепции](concepts.md)
- [Настройка](configuration.md)
- [Пункты проекта в меню](project-menu.md)
- [Свой персонаж](packs.md) (запланировано на 1.1)
- [Приватность и безопасность](privacy.md)
- [Дорожная карта](roadmap.md)
- [Глоссарий](glossary.md)

Рабочие документы это внутренние заметки на русском:

- [Индекс проектных документов](../internal/README.md)
- [Требования](../internal/requirements.md)
- [Архитектура](../internal/architecture.md)
- [Решения (ADR)](../adr)

Как устроена документация: [docs/README.md](../README.md).

## Разработка

```bash
composer install
vendor/bin/pint --test && vendor/bin/phpstan analyse --memory-limit=1G && vendor/bin/pest   # PostgreSQL 18, см. phpunit.xml.dist
npm ci
npm run typecheck && npm run lint && npm run coverage
npm run build && npm run check:size                                       # пересобирает public/, он лежит в репозитории
```

Собранные файлы в `public/` лежат в репозитории, потому что пакет ставится без сборки фронтенда. Если они устарели,
CI падает.

## Требования

PHP 8.2 до 8.5, Laravel 11, 12 или 13 и `dskripchenko/laravel-admin` ^1.84.

## Безопасность

О найденных уязвимостях сообщайте закрытым путём, см. [SECURITY.md](../../SECURITY.md) (на английском).

## Лицензия

[MIT](../../LICENSE) © Denis Skripchenko
