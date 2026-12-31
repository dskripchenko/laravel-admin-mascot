---
title: 项目菜单项
audience: developer
status: stable
locale: zh
translated_from: en/project-menu.md
translated_at: 2026-12-31
---

# 项目菜单项

点击吉祥物会打开一个小菜单。您的项目可以向其中添加自己的菜单项：指向帮助台的链接、通往某份报表的快捷方式、打开应用中某个对话框的按钮。您用 PHP 注册这些项目，方式与注册面板的菜单节点相同，每个人只会看到自己有权使用的项目。

## 添加一个菜单项

在应用的某个服务提供者的 `boot()` 方法中，一次性注册这些项目：

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Menu\MascotItem;
use Illuminate\Http\Request;

Mascot::menu()->add(
    MascotItem::make('docs', 'app.mascot.docs')
        ->url('https://docs.example.com', newTab: true)
        ->order(10),
    MascotItem::make('report', ['en' => 'Report a problem', 'ru' => 'Сообщить о проблеме'])
        ->permission('tickets.create')
        ->visible(fn (?Request $request): bool => config('app.reports_enabled'))
        ->order(20),
);
```

一个菜单项属于两种类型之一：

| 类型 | 如何创建 | 点击后会怎样 |
| --- | --- | --- |
| 链接 | `->url('/reports')` 或 `->url('https://example.com', newTab: true)` | 打开该地址。使用 `newTab: true` 时，会在新标签页中打开，并带有 `rel="noopener noreferrer"` |
| 事件 | 不调用 `url()`，或调用 `->event()` | 关闭菜单，把焦点还给吉祥物的按钮，并在 `window` 上发送一个名为 `admin-mascot:select` 的 `CustomEvent` |

在页面的任意脚本中监听该事件：

```js
window.addEventListener('admin-mascot:select', (event) => {
  if (event.detail.id === 'report') {
    openReportDialog()
  }
})
```

事件只携带项目的 id，没有别的内容。吉祥物看不到您的页面里有什么，由您的脚本决定要做什么（[隐私与安全](privacy.md)）。

## 标签

标签可以用三种形式给出：

- **翻译键**，例如 `'app.mascot.docs'`。服务器会在配置的 `locales` 所列的每种语言中查找这个键，并把它们全部发送出去，因此该项目无需请求就能跟随面板的语言。
- **纯文本**，例如 `'Documentation'`。如果没有对应的翻译，它会原样用于每种语言。
- **映射**，即语言到文本的对应关系，例如 `['en' => 'Documentation', 'ru' => 'Документация']`。

浏览器会先取面板当前语言的标签，然后是它的基础语言，然后是英文，最后是任何存在的标签。标签以文本形式显示：其中的标记不会被解析。

## 谁能看到一个菜单项

- `->permission('reports.view')` 或一个权限列表，会把该项目显示给至少拥有其中一个权限的人。这是面板侧边菜单的规则。
- `->visible(fn (?Request $request) => ...)` 会添加您自己的规则。它在每次加载页面时运行。抛出异常的闭包会隐藏该项目，并上报这个错误。
- 两者都设置时，必须同时通过。
- 由服务器决定。某人无权查看的项目不在响应中，所以也不是用 CSS 隐藏的。
- 未登录的人得不到任何项目。登录页的源码不能暴露您项目的内部链接。

菜单只隐藏条目。链接背后的页面必须自行检查权限。

## 顺序与上限

- `->order(10)`：数字小的排在前面。默认值是 `0`，数字相同的项目保持注册的顺序。
- 您的项目排在最前面，然后是分隔线，然后是适用的[帮助](help.md)项目（本页提示、提问、搜索、联系支持），再是一条分隔线，最后是内置项目：暂停、安静模式、勿扰（一小时、到当天结束）、设置、隐藏。没有您的项目时，没有第一条分隔线；没有帮助项目时，没有第二条。帮助项目不计入 `menu.max_items`。
- 每个人最多看到 `menu.max_items` 个您的项目（默认 6 个，最多 12 个，`0` 表示关闭）。其余的会被丢弃，浏览器的控制台会说明丢弃了多少个。参见[配置](configuration.md)。
- 当管理员禁止个人设置（`lock_user_prefs`）时，您的项目会保留。

## 服务器检查什么

| 部分 | 规则 |
| --- | --- |
| `id` | 1 至 48 个字符，由 `a-z`、`0-9`、点、连字符和下划线组成，以字母或数字开头。必须唯一。它会出现在事件中和测试 id `mascot-menu-item-<id>` 中 |
| `url` | 以恰好一个 `/` 开头的绝对路径，或以 `http://` 或 `https://` 开头的地址。`javascript:`、`data:`、`//host` 和相对路径会被拒绝 |
| 标签 | 至少在一种语言中不为空 |

错误的菜单项会在注册时抛出 `InvalidArgumentException`。浏览器会再检查一遍，并丢弃仍然有问题的项目。

1.0 中没有图标、子菜单和确认对话框。确认应当放在您自己的事件处理程序中。

## 来自其他软件包的菜单项

与面板配合工作的软件包（例如健康检查或队列监控）可以在吉祥物的菜单中放一个快捷入口。软件包不能要求必须安装吉祥物：
并非每个安装你的软件包的人都有它。只有在吉祥物存在时才注册菜单项：

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Menu\MascotItem;
use Illuminate\Support\ServiceProvider;

class HealthServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        if (! class_exists(Mascot::class)) {
            return;
        }

        // 面板自己的前缀：可能是别的前缀，面板挂在根路径时则为空。
        $path = trim((string) config('admin.path', 'admin'), '/');

        Mascot::menu()->add(
            MascotItem::make('health.status', 'health::mascot.status')
                ->url(($path === '' ? '' : '/'.$path).'/r/system-health-results')
                ->permission('admin.health.view')
                ->order(30),
        );
    }
}
```

在软件包的 `composer.json` 中，吉祥物是建议安装项，而不是必需项：

```json
{
    "suggest": {
        "dskripchenko/laravel-admin-mascot": "Adds a shortcut to the system status in the menu of the mascot"
    }
}
```

规则：

- 用 `class_exists(Mascot::class)` 判断。没有吉祥物时，上面的 `use` 行是无害的，因为 PHP 只在代码用到某个类时才加载它。
  不要在这个判断之外使用吉祥物的类，也不要把吉祥物写进 `require`。
- 在 `boot()` 中注册，不要在 `register()` 中。此时所有服务提供者都已注册，无论提供者的顺序如何，吉祥物的菜单都已存在。
- id 以软件包名开头（`health.status`）。id 在整个项目中唯一，包括其他软件包，第二个相同 id 的菜单项会在注册时抛出异常。
- 标签随软件包一起提供：来自自己命名空间的翻译键（`health::mascot.status`，翻译由 `loadTranslationsFrom` 加载），
  或语言映射。服务器找不到的键会原样显示。
- 使用软件包自己的权限（`->permission('admin.health.view')`），这样只有能打开其背后页面的人才会看到这个菜单项。
- 用面板的路径 `config('admin.path')` 拼出地址，如示例所示，不要手写。面板可能挂在其他前缀下，也可能挂在根路径，此时前缀为空。`url()` 只接受绝对路径或 http(s) 地址，所以 `//r/...`（空前缀拼上斜杠）会抛出异常，导致应用无法启动。
- 只添加一个菜单项，不要添加多个。每个人最多看到 `menu.max_items` 个菜单项（默认 6 个），你的菜单项与项目和其他软件包的菜单项共用这些位置。
- 没有吉祥物时，软件包照常工作：没有菜单项，也没有错误。两种情况都要测试：有吉祥物和没有吉祥物。
## 登录之后

在登录表单上打开的页面保存的是访客的设置。不刷新页面就登录后，面板会重新读取插件的设置，吉祥物会立即采用您的项目。退出登录后，这些项目会消失，下一个人看不到上一个人的项目。

## 测试 id

| `data-testid` | 含义 |
| --- | --- |
| `mascot-menu-item-<id>` | 您项目的一个菜单项：链接或按钮 |
| `mascot-menu-separator` | 您的项目下方的分隔线 |
| `mascot-menu-hint`、`mascot-menu-ask`、`mascot-menu-search`、`mascot-menu-support` | [帮助](help.md)的菜单项 |
| `mascot-menu-separator-help` | 帮助项目下方的分隔线 |

内置项目的 id 是 `mascot-menu-pause`、`mascot-menu-quiet`、`mascot-menu-dnd-hour`、`mascot-menu-dnd-day`、`mascot-menu-settings` 和 `mascot-menu-hide`。让被隐藏的吉祥物回来的按钮是 `mascot-restore`。

## 另请参阅

- [配置](configuration.md)
- [隐私与安全](privacy.md)
- [概念](concepts.md)
