# Требования к laravel-admin

Что нужно изменить в ядре `dskripchenko/laravel-admin`, чтобы пакет маскота (и другие пакеты) мог поставлять свой фронтенд и слушать события панели. Это предпосылка кода пакета ([ADR-001](../adr/ADR-001-core-frontend-extension.md)). Требования: группа `EXT` в [requirements.md](requirements.md).

- **Целевой выпуск:** `1.83.0`, минорный, только добавления. Без плагинов поведение ядра не меняется (допущение, номер уточняется, вопрос O-07).
- **Не цель:** общий магазин плагинов фронтенда, изменение готовых экранов, замена `createAdminApp`.
- **Состояние на 2026-12-29:** пункты разделов 2.1 до 2.8 и каталог событий реализованы (кроме двух, названных ниже) и влиты в `main` репозитория ядра: PR #158, merge-коммит `4d4f67d`, CI зелёный (15 проверок). Релиз `1.83.0` вышел 2026-12-29: PR #159 (версия и CHANGELOG), тег `v1.83.0`, `@dskripchenko/laravel-admin@1.83.0` в npm (`latest`), GitHub Release, Packagist. Не сделано в ядре: `import:progress` и `EXT-07`.

## 1. Что уже есть в ядре

Проверено чтением кода рабочей копии `core` на версии `1.81.1` 2026-12-29. Сравнение тегов `v1.81.1` и `v1.82.1` показало, что каталоги и файлы из таблицы в выпусках `1.82.0` и `1.82.1` не менялись, кроме `src/Field/Field.php` и `src/Field/Number.php` (в `Field.php` добавлен `visibleWhenParent()`, к теме документа это не относится). Поиск по `src/Field/Field.php` на `v1.82.1` не находит ни `sensitive`, ни `masked`, ни `secret`, то есть пометки секретного поля в базовом классе нет. Выводы верны для `1.82.1`.

| Возможность | Где | Вывод |
|---|---|---|
| PHP-плагины, жизненный цикл `register()` и `boot()`, привязка к панели | `src/Plugin/AdminPlugin.php`, `src/Plugin/PluginRegistry.php` | Контракта для фронтенда у плагина нет |
| Ассеты оболочки | `config('admin.assets')` (`css`, `js`, `vite_*`), `Http/Controllers/ShellController::resolveAssets()`, `resources/views/shell.blade.php` | Оболочка подключает `<script type="module" nonce>`. Списки задаёт хост на всю панель, плагин их не расширяет |
| Данные начальной загрузки | `Support/BootstrapBuilder`, `window.__ADMIN_BOOTSTRAP__`, тип `AdminBootstrap` с полем `plugins: string[]` (`resources/ts/types/bootstrap.ts`) | В `bootstrap` есть имена плагинов, но нет места для их конфигурации |
| Точка входа готового бандла | `resources/ts/app.ts`: `createAdminApp(window.__ADMIN_BOOTSTRAP__)`, `app.mount('#admin-app')` | По точке входа ничего не выставляется в `window` |
| Хук хоста | `createAdminApp(bootstrap, { onAppCreated })` | Работает только в своей сборке (`admin:install --custom-build`) |
| Корневые оверлеи | `components/AdminApp.vue`: `NotificationsDrawer`, `UidToastProvider`, `AdminConfirmDialog`, `AdminRevealDialog` | Они вне оболочки, поэтому есть и на странице входа и на 403 |
| Счётчик ожидания и хуки роутера | `stores/navigation.ts` (`pending`), `router.beforeEach/afterEach/onError` в `createAdminApp.ts` | Есть источник для `navigation:*` |
| Клиент API и ошибки | `api/client.ts`, `client.raw.interceptors.response.use(...)`, подклассы `ApiError` (`ValidationError`, `ForbiddenError`, `UnauthenticatedError`, `NotFoundError`, `NetworkError`) | Есть источник для `request:*`. Перехватчик запросов не использовался |
| Тосты | `stores/toast.ts`: `adminToast.success/error/warning/info` | Есть источник для `toast` |
| Подтверждения | `composables/useConfirm.ts`: реактивное `confirmState` с флагом `destructive`. У действий ресурса свой диалог в `composables/useActionRunner.ts` | Источников два (`EXT-06`) |
| Одноразовые значения | `composables/useReveal.ts`: `revealState`, `revealOnce`, `closeReveal` | Есть источник для `reveal:*` |
| Палитра поиска | `components/shell/GlobalSearch.vue` (⌘K, запросы к `/system/search`) | Есть источник для `search:*` |
| Поля паролей | PHP `Field/Password.php` (`fieldType() = 'password'`), `TextField.vue` (`inputType`), `auth/LoginForm.vue`, `ResetPasswordPage.vue`, `profile/TwoFactorSetup.vue`, `fields/GeneratedField.vue` | Секретные поля есть, общей пометки нет (`EXT-05`) |
| Шина событий | Поиск по `CustomEvent`, `dispatchEvent`, `mitt`, `EventTarget`, `emitter`, `eventBus` в `resources/ts` нашёл только флаги `submitting` | Шины нет |
| Импорт | `composables/importFlow.ts` | Есть источник для `import:progress` |
| Настройки панели | `src/Settings/SettingsResource.php`, `SettingsRegistry.php`, таблица `admin_settings` | Подходят для глобальных настроек пакета |
| Личное состояние | таблица `admin_navigation_states` (миграция `2026_11_13_000001`) | Прецедент личных настроек |
| CSP | `Http/Middleware/AdminCspNonce.php` кладёт nonce в атрибуты запроса. Заголовок CSP хост задаёт сам | Ассеты плагина обязаны подключаться с nonce |
| Несколько панелей | `config('admin.panels')`, плагины по панелям | Плагин должен учитывать панель |
| Публикация бандла | `php artisan admin:publish` копирует бандл в `public/vendor/admin`, оболочка показывает предупреждение `assets.stale` | Ассеты плагина публикуются тем же путём |
| Тесты `data-testid` | `components/testIds.test.ts` | Ядро проверяет идентификаторы тестом |
| Профиль и меню пользователя | `components/profile/ProfilePage.vue`, `components/shell/widgets/UserMenu.vue`, `Plugin/AdminPlugin.php`, `Admin::screen()`, `Admin::menu()`, `Menu/MenuNode.php` | Вкладки профиля и меню пользователя для плагинов закрыты. Плагин может зарегистрировать экран и пункт боковой навигации (O-10) |

Скачивание и экспорт в браузере проверены 2026-12-29, см. раздел 2.7. Не проверено: есть ли публичный способ писать в аудит из плагина (O-11).

## 2. Что нужно изменить

### 2.1 Ассеты и конфигурация плагина (`EXT-01`, `EXT-04`)

Необязательный контракт для `AdminPlugin` (эскиз):

```php
interface ProvidesFrontend
{
    /** @return array{js: list<string>, css: list<string>} */
    public function frontendAssets(): array;

    /** JSON-safe data for bootstrap.extensions[<plugin name>]; no secrets. */
    public function frontendConfig(?Request $request): array;
}
```

- Оболочка собирает ассеты плагинов выбранной панели и подключает их после основного бандла, `type="module"`, с nonce. Нет плагинов с фронтендом: выдача не меняется.
- Данные плагина попадают в `bootstrap.extensions[<имя плагина>]`. На странице входа пользователя нет, поэтому метод принимает пустой запрос или `null`, а плагин сам решает, что отдавать (`PRS-05`).
- Ассеты публикуются командой `admin:publish`. Провайдер плагина регистрирует собранные файлы под тегом `ProvidesFrontend::PUBLISH_TAG` (строка `admin-plugin-assets`), и `admin:publish` копирует их рядом с бандлом панели. Каталог плагин выбирает сам (маскот: `public/vendor/admin-mascot`). Файлы плагина публикуются и тогда, когда `public/vendor/admin` это симлинк `admin:link`. Интерфейс `ProvidesFrontend` получил только константу, методы прежние. Предупреждение `assets.stale` на плагины не распространяется: оно про бандл панели. Версию файла в имени или в параметре запроса плагин ставит сам.

### 2.2 Регистрация фронтенд-плагина (`EXT-02`, `EXT-08`)

Проблема: плагин лежит в отдельном файле и не может импортировать модуль ядра из готового бандла.

Предложение (рукопожатие через очередь):

1. Оболочка до всех скриптов печатает `window.__ADMIN_PLUGINS__ = []` (с nonce).
2. Скрипт плагина добавляет в очередь описание: `{ name, api, install }`.
3. `createAdminApp` забирает очередь, проверяет версии и вызывает `install(ctx)`. После этого очередь заменяется объектом с методом `push`, чтобы плагин, загруженный позже, тоже установился.

Альтернативы: глобальный объект `window.LaravelAdmin.registerFrontendPlugin()`, карта импортов (`importmap`). Выбор подтверждается прототипом и записывается в ADR-001.

```ts
export interface AdminFrontendPlugin {
  name: string
  /** The frontend API major the plugin was written for. */
  api: number
  /** Returns a teardown function so the plugin can be switched off without a reload. */
  install(ctx: AdminPluginContext): void | (() => void)
}

export interface AdminPluginContext {
  readonly config: unknown                    // bootstrap.extensions[name], живое значение (раздел 2.8)
  readonly events: AdminEvents                // the typed bus, section 3
  readonly user: Readonly<{ name: string; locale: string }> | null
  readonly theme: 'light' | 'dark'
  readonly base: string                       // the panel's mount path
  t(key: string): string                      // the panel's i18n
  warn(message: string): void
}
```

- `api` целое число. Несовпадение мажорной версии: плагин не вызывается, в консоль выводится предупреждение, панель работает (`EXT-08`).
- `install` вызывается один раз на странице, в том числе на странице входа (`user === null`). Возвращённая функция снимает плагин (`PRF-06`).
- Доступ к Vue и компонентам кита в контексте не обещается: плагин маскота пишется без них (вопрос O-01). Если прототип покажет, что это нужно, добавляется `ctx.runtime` отдельным решением.

### 2.3 Шина событий (`EXT-03`)

- Типизированная шина: `events.on(name, handler)` возвращает функцию отписки.
- Доставка синхронная. Исключение в обработчике ловится и пишется в консоль, ядро не прерывается.
- Без подписчиков `emit` ничего не стоит.
- Полезная нагрузка не содержит значений ([ADR-004](../adr/ADR-004-events-without-values.md)). Тест ядра проверяет, что в типах событий нет полей со строками пользователя.

### 2.4 Секретные поля (`EXT-05`)

- PHP: `Field::sensitive(bool $sensitive = true)`. Признак уходит в манифест поля.
- DOM: поле получает `data-sensitive="true"`. Поле типа `password` считается секретным всегда.
- Одиночный делегированный слушатель `focusin` и `focusout` в ядре читает только `type` и `data-sensitive` и отправляет `field:focus` и `field:blur`. Значение поля не читается.
- **Сделано в ядре (PR #158).** Признак лежит в манифесте как `attributes.sensitive`, а `data-sensitive="true"` ставит обёртка поля `admin-field-slot` в `FieldRenderer.vue`, поэтому метка работает для любого типа поля. На сам элемент признак не попадает. Проверено в браузере на стенде пробным плагином: обычное поле дало `sensitive: false`, помеченное `true`. Реакцию маскота на такое поле отдельно не снимали.

### 2.5 Единое подтверждение (`EXT-06`)

И `confirmDialog`, и диалог `useActionRunner` отправляют `confirm:open` и `confirm:close` с одинаковым содержимым. Источник указан в поле `origin`.

### 2.6 Слот для оверлея (`EXT-07`, необязательно)

Если прототип покажет, что плагину нужен корневой слот внутри приложения, ядро предоставляет `ctx.mountOverlay(component)`. Пока плагин создаёт свой элемент в `document.body`, слот не нужен.

### 2.7 Скачивания (`EXT-10`)

Изучено 2026-12-29 по коду ядра. Единственная выгрузка, которую панель сама запрашивает у сервера и сохраняет, это экспорт списка ресурса (`ResourceIndexPage.vue`, `POST /{slug}/export`, ответ `blob`, сохранение через `<a download>`). Остальное устроено иначе: ссылка с `download` у действия отдаётся браузеру, а JSON-выгрузка дашборда собирается на странице мгновенно. Импорт идёт запросами (`request:*`).

Сделано в ядре (PR #158): функция `saveFetchedFile()` делает то же сохранение и шлёт `download:start` и `download:end` с `ok`. Событие не несёт ни имени файла, ни адреса, ни размера. Ссылку с `download` и снимок дашборда не сообщаем. Проверено в браузере на стенде: экспорт CSV дал `download:start` и `download:end { ok: true }`. Что считать скачиванием, записано как предложение в вопросе O-08, ждёт решения владельца.

### 2.9 Стопка тостов

Плавающий плагин делит нижний угол с тостами. Маскот находит стопку по классу кита `uid-toast-list`. Договор с ядром: тест ядра `resources/ts/plugins/toastStack.test.ts` держит этот класс и порядок «событие `toast`, на следующем такте стопка в документе». Обновление кита, которое переименует класс, ломает тест ядра, а не только маскота. События или CSS-переменной с высотой стопки нет. Документация ядра об этом говорит на странице «Плагины фронтенда».

Так же маскот находит нижнюю панель несохранённых изменений (`PRS-11`): `[data-testid="screen-savebar"]` у экрана и `[data-testid="form-savebar"]` у формы записи и страницы настроек. Договор с ядром: `testIds.test.ts` держит оба идентификатора (с `1.84.0`). События о панели нет, маскот следит за документом сам (`MutationObserver`, `ResizeObserver`).

### 2.8 Конфигурация после входа (`EXT-11`)

Страница, открытая на форме входа, несёт `bootstrap` гостя, и `bootstrap.extensions` в нём собран без пользователя. Плагин, который читает `ctx.config` один раз, после входа без перезагрузки видит данные гостя. Так нашлось на меню маскота: пунктов проекта не было до перезагрузки страницы. Поэтому:

- `ctx.config` читается на лету, а не копируется при установке плагина.
- На `auth:change` с `authenticated: true` панель, если установлен хотя бы один плагин, заново читает `system/bootstrap` фоновым запросом (`background: true`), подменяет `extensions` и шлёт `config:change`. Пока плагинов нет, чтение откладывается до первого установленного.
- Выход конфигурацию не меняет и события не шлёт, но отменяет ожидающее чтение. Ответ, пришедший после выхода, после более нового запроса или после остановки плагинов, отбрасывается.
- Ошибка чтения оставляет прежнюю конфигурацию, пишет предупреждение и события не шлёт.
- Что взять из новой конфигурации, решает плагин. Маскот перечитывает только пункты меню, а при выходе сразу убирает пункты прежнего человека.

## 3. Каталог событий v1

Полезная нагрузка исключает любые значения пользователя. `id` и `ms` технические.

| Событие | Полезная нагрузка | Источник в ядре |
|---|---|---|
| `navigation:start` | `{}` | `router.beforeEach` в `createAdminApp.ts` |
| `navigation:end` | `{}` | `router.afterEach`, `router.onError` |
| `page:enter` | `{ kind: 'resource' \| 'screen' \| 'dashboard' \| 'settings' \| 'profile' \| 'login' \| 'forbidden' \| 'notFound' \| 'other' }` | `router.afterEach`, `route.meta.kind`, имя маршрута |
| `request:start` | `{ id: number, background: boolean }` | новый перехватчик запросов клиента API |
| `request:end` | `{ id: number, ms: number, ok: boolean, error?: 'network' \| 'unauthenticated' \| 'forbidden' \| 'notFound' \| 'validation' \| 'server' }` | перехватчик ответов, подклассы `ApiError` |
| `toast` | `{ level: 'success' \| 'error' \| 'warning' \| 'info' }` | `adminToast` |
| `confirm:open` | `{ destructive: boolean, origin: 'dialog' \| 'action' }` | `confirmDialog`, диалог `useActionRunner` |
| `confirm:close` | `{ accepted: boolean }` | `resolveConfirmDialog` и закрытие диалога действий |
| `reveal:open`, `reveal:close` | `{}` | `revealOnce`, `closeReveal` |
| `search:open`, `search:close` | `{}` | `GlobalSearch.vue` |
| `search:results` | `{ count: number, empty: boolean }` | `GlobalSearch.vue` после ответа сервера. Текст запроса не передаётся |
| `field:focus` | `{ sensitive: boolean, kind: 'text' \| 'password' \| 'other' }` | делегированный слушатель (раздел 2.4) |
| `field:blur` | `{}` | делегированный слушатель |
| `auth:change` | `{ authenticated: boolean, impersonating: boolean, rolePreview: boolean }` | `stores/auth.ts` |
| `theme:change` | `{ theme: 'light' \| 'dark' }` | `stores/theme.ts` |
| `locale:change` | `{ locale: string }` | `stores/locale.ts` |
| `config:change` | `{}` | перечитывание `ctx.config` после входа (раздел 2.8) |
| `import:progress` | `{ state: 'running' \| 'done' \| 'failed' }` | `composables/importFlow.ts`. В ядре не сделано, импорт виден как `request:*` |
| `download:start` | `{}` | `saveFetchedFile()` (раздел 2.7) |
| `download:end` | `{ ok: boolean }` | `saveFetchedFile()`, `ok: false`, если запрос или сохранение не удались |

Флаг `background` ставится для опросов по расписанию (счётчики меню, уведомления): маскот их не учитывает как ожидание. Какие запросы считаются фоновыми, ядро определяет по месту вызова (допущение, нужно изучить при реализации).

## 4. Совместимость и версии

- Версия API фронтенд-плагинов целое число, начинается с `1`. Добавление события или поля контекста не повышает версию. Удаление или смена смысла повышает её.
- Выпуск ядра минорный. Хосты без плагинов фронтенда получают прежнее поведение.
- Пакет маскота требует ядро `^1.84`: расширение фронтенда вышло в `1.83.0`, а страница группы настроек, без которой настройки панели не отредактировать, заработала в `1.84.0`. См. `CMP-02`.

## 5. Безопасность

- Ассеты плагина это код из пакета Composer, доверие к нему такое же, как к PHP-коду этого пакета. Ядро подключает их только у плагинов выбранной панели.
- Ассеты подключаются с nonce. Ни `eval`, ни inline-скриптов в самой оболочке для плагинов не добавляется, кроме одной строки инициализации очереди (с nonce).
- События не несут значений. Это проверяет тест ядра.
- Данные в `bootstrap.extensions` попадают в HTML страницы входа. Плагин не кладёт туда ничего, что нельзя показать неаутентифицированному посетителю (в документации ядра об этом предупреждение). Данные, зависящие от человека, плагин отдаёт только вошедшему: `frontendConfig(?Request)` проверяет, кто спрашивает, а после входа панель читает конфигурацию заново (раздел 2.8). Так устроены пункты меню маскота.

## 6. Тесты и документация в ядре (`EXT-09`)

- **PHPUnit:** сбор ассетов плагинов по панелям, отсутствие изменений без плагинов, `bootstrap.extensions`, `Field::sensitive()` в манифесте, nonce на подключении.
- **Vitest:** рукопожатие (плагин до и после запуска приложения), несовпадение версии API, изоляция ошибок обработчиков, снятие подписок, делегированный слушатель полей (значение не читается), каждый источник события, перечитывание конфигурации после входа.
- **Документация:** страница «Плагины фронтенда» (`frontend-plugins.md`) на en, ru, de, zh: контракт, публикация ассетов, очередь, контекст, живой `ctx.config`, каталог событий, чувствительные поля, стопка тостов, пример плагина. Ссылки с индексов, со страницы расширения фронтенда и из раздела «Фронтенд» руководства по интеграции, записи в CHANGELOG ядра.
- **Демо:** фикстурный плагин `dev-logger`, который печатает все события, и сценарий, вызывающий каждое событие каталога.

## 7. Риски

| Риск | Смягчение |
|---|---|
| Плагин не получает Vue и кит (вопрос O-01) | Рантайм маскота пишется без Vue. При необходимости отдельное решение о `ctx.runtime` |
| Много точек вставки событий, риск регрессий в ядре | Тест на каждый источник, события только добавляют `emit` без изменения логики |
| Фоновые запросы трудно отличить от остальных | Флаг `background` по месту вызова, список проверяется тестом |
| Диалог действий `useActionRunner` устроен иначе, чем `confirmDialog` | Выделить общий слой событий, а не переписывать диалоги (`EXT-06`) |
| Рост готового бандла | Шина и загрузчик маленькие, замер в PR ядра |

## 8. Приёмка выпуска ядра

- Фикстурный плагин в демо получает все события каталога в сценарии, который это проверяет.
- Плагин, подключённый ассетом, устанавливается один раз и на странице входа.
- Плагин с неподдерживаемой версией API не вызывается, панель работает.
- Помеченное в PHP поле даёт `field:focus` с `sensitive: true`, значение в событии отсутствует.
- Тесты и документация на четырёх языках входят в выпуск.
