---
title: 帮助
audience: developer
status: stable
locale: zh
translated_from: en/help.md
translated_at: 2026-12-31
---

# 帮助

自 1.4 起，吉祥物能回答两个问题：“这是什么页面？”和“出了问题该找谁？”。只有当用户主动询问时它才会回答，它自己绝不会打开帮助。

## 用户看到什么

吉祥物的菜单里增加了三个菜单项。它们位于您项目的菜单项之下，隔着一条细线，在暂停和安静模式之上：

| 菜单项 | 何时显示 | 点击后 |
| --- | --- | --- |
| 本页提示 | 该页面有一条当前用户可以看到的提示 | 打开一张卡片，含标题、简短文字，以及（如果有）“了解更多”链接 |
| 搜索 | `help.search` 已开启，且面板能打开自己的命令面板（核心 1.86） | 打开面板的命令面板，⌘K（其他系统为 Ctrl+K），光标已在输入框中 |
| 联系支持 | 已设置 `help.support` | 打开一个窗口，列出可随消息一并发送的信息，并通向您的支持渠道 |

卡片不是模态窗口，它背后的页面仍可操作。卡片带有 `role="dialog"` 和 `aria-modal="false"`，名称取自标题；打开时焦点进入卡片，按 Esc 关闭卡片并把焦点还给吉祥物的按钮。用户切换到其他页面或退出登录时卡片也会关闭，点击“了解更多”后，在跳转链接之后关闭。

提示可以指向页面上的某个元素。这时吉祥物会在该元素周围画一个圆环，而带有状态 `point-at` 的角色包会让角色做出指向它的动作（内置的 `ball` 仍停留在 `idle`）。圆环位于独立的图层，对屏幕阅读器隐藏，也不接收点击。在 `prefers-reduced-motion: reduce` 下它不会脉动。圆环会随卡片、Esc 以及切换页面而消失。如果页面上没有该元素或它被隐藏，卡片照常显示，只是没有圆环，也不会报告任何错误。

## 页面键

提示属于一个命名页面的键。浏览器根据页面地址推出这个键：先去掉面板的基础路径（例如 `/admin`）。记录的 id 和查询字符串永远不属于键，它们的内容也不会被发送到任何地方。

| 页面地址 | 键 |
| --- | --- |
| `/` | `dashboard` |
| `/r/clients`、`/r/clients/create`、`/r/clients/42`、`/r/clients/42/edit` | `r/clients`（列表、表单和记录页面共用一个键） |
| `/screens/reports` | `screens/reports` |
| `/settings/billing` | `settings/billing` |

其他页面没有键，也没有提示：登录和密码页面、个人资料、通知，以及地址为 `/dashboard/{slug}` 的仪表盘。在这些页面上，菜单中没有“本页提示”。slug 由字母、数字、点、连字符和下划线组成，最长 63 个字符。

## 代码中的提示

在某个服务提供者的 `boot()` 方法中一次性注册提示，方式与注册菜单项相同：

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;

Mascot::hints()->add(
    MascotHint::make('r/clients', '客户', '这里存放客户卡片。归档的卡片会从列表中消失。')
        ->url('/docs/clients')
        ->point('topbar-search')
        ->permission('clients.view'),
    MascotHint::make('dashboard', ['en' => 'The main page', 'ru' => 'Главная страница'], 'app.help.dashboard'),
);
```

`make()` 接收键、标题和文字。标题和文字可以是普通文字、翻译键，或“语言到文字”的映射，与菜单项的标签相同。包会在注册时用 `InvalidArgumentException` 拒绝错误的值，所以错误会在第一次启动时暴露，而不是等用户碰到。

| 部分 | 规则 |
| --- | --- |
| 键 | `dashboard`、`r/{slug}`、`screens/{key}` 或 `settings/{slug}`。同一个键注册两条提示会报错 |
| 标题 | 最多 80 个字符 |
| 文字 | 最多 280 个字符。作为文本显示，不作为 HTML |
| `url()` | 从站点根开始的路径（`/docs/clients`）或 `http(s)` 地址。它就是“了解更多”链接。其他一律拒绝 |
| `point()` | 页面上某元素的 `data-testid` 属性值：1 到 64 个字符，取自 `a-z`、`0-9`、点、冒号、连字符和下划线。其他形式的选择器会被拒绝，所以提示无法让浏览器去查找任意元素 |
| `permission()` | 提示面向至少拥有其中一项权限的用户，规则与菜单相同 |
| `visible()` | 额外的规则，一个接收请求的闭包。返回 `true` 时才显示提示。抛出异常的闭包会隐藏提示并被记录 |

面板元素的 id，例如 `topbar-search`，就是核心的 `data-testid` 值。对您自己页面的 id 也这样使用。

## 来自 wiki 的提示

如果安装了 `dskripchenko/laravel-admin-wiki` 0.2 或更新版本，wiki 的页面可以解释一个面板页面。编辑者打开该页面，选择 **More → Help for a screen**，输入页面的键。键保存在页面的 `help_key` 列中：wiki 只接受上面列出的几种形式的键，并且一个键只给一个页面。这一列需要执行一次 `php artisan migrate`。

- 卡片显示页面的标题、其已发布版本的第一段（去除标记）以及“了解更多”所用的页面地址。文字最多截取到 280 个字符。
- 对同一个键，wiki 页面优先于代码中的提示。代码中的提示作为后备。
- wiki 在每次请求时检查用户的访问权限（空间和页面的限制），不缓存任何内容，所以用户只会看到自己有权阅读的卡片。
- wiki 页面不能指向元素，只有在代码中编写的提示可以。
- wiki 不是必需的。没有它，或在它的迁移尚未执行时，只有代码中的提示在起作用。

## 搜索

“搜索”本身并不搜索。这个菜单项请求面板打开它自己的命令面板，也就是 ⌘K 打开的那个。结果来自面板的搜索提供者：wiki 的页面（`laravel-admin-wiki` 0.2）和您项目注册的任何提供者，包括基于 `laravel-hybrid-search` 的提供者。吉祥物看不到用户输入了什么，也不显示自己的结果（参见[隐私与安全](privacy.md)）。

设置 `'help' => ['search' => false]` 即可去掉这个菜单项。

## 联系支持

在 `config/admin-mascot.php` 中设置支持渠道所在：

```php
'help' => [
    'support' => [
        'type' => 'mail',                      // 'link' 或 'mail'
        'target' => 'support@example.com',
        'label' => ['en' => 'Write to us', 'ru' => 'Написать нам'],   // 可选
    ],
],
```

| 键 | 含义 |
| --- | --- |
| `type` | `link`：`target` 是 `http(s)` 地址。`mail`：`target` 是邮箱地址 |
| `target` | 菜单项通向哪里。在 `link` 中，`{screen}`、`{locale}` 和 `{version}` 这几处会被替换为页面的键、语言和面板版本（经过编码） |
| `label` | 菜单项的文字：翻译键、普通文字或“语言到文字”的映射。留空：以面板的语言显示“联系支持” |

点击后不会立刻离开面板。一个小窗口会列出可随消息发送的信息，即页面、语言和面板版本，并提供两个按钮：

- **附上并继续。** 对 `link`，`target` 中的占位处会填入这些值。对 `mail`，会打开邮件程序，带有主题，正文中是同样的三行。
- **不附信息。** `link` 的占位处留空。`mail` 只有主题。

用户做出选择之前不会发送任何内容，而且完全不会向包的服务器发送任何内容：由浏览器构造地址并打开它。因此包没有支持用的路由、没有密钥，也没有可被伪造成指向内部地址的请求。`link` 在新标签页中打开。如果 `type` 或 `target` 有误，菜单中不会出现这个菜单项，应用日志中写入一行，而不是每次加载页面写一行。1.4 没有 webhook。

## 背后的 API

浏览器使用面板自己的会话请求卡片，这是面板 API 的控制器 `mascot_help`。它的操作列在面板的 OpenAPI 文档（`/api/doc`）中，并通过 `api:lint`：

```text
GET /{api path}/mascot_help/hint?key=r/clients
```

响应为 `{"success": true, "payload": {"title": "...", "text": "...", "url": null, "point": null}}`。需要权限 `admin.mascot.view` 和限制 `throttle`。没有卡片的键，与用户无权查看的键，得到相同的响应，状态码 404，因此从响应中看不出哪些页面有帮助。未登录的人得不到卡片。

页面本身只携带“该用户有卡片的键”的列表（最多 200 个），不带任何文字。文字在用户选择“本页提示”时才请求。

## 语言

自 1.4 起，菜单、卡片和“吉祥物”页面支持英语、俄语、德语和中文。您自己的提示使用您编写它们所用的语言。配置档 `lively` 的嘀咕仍只有英语和俄语；在德语和中文下，该配置档按 `calm` 工作，直到母语者检查完这些台词。配置中的 `locales` 列出了其台词会发送到浏览器的语言。

## 另请参阅

- [项目菜单项](project-menu.md)
- [配置](configuration.md)
- [隐私与安全](privacy.md)
- [帮助为何这样设计（俄文）](../adr/ADR-007-help.md)
