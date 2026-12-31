---
title: 帮助
audience: developer
status: stable
locale: zh
translated_from: en/help.md
translated_at: 2026-12-31
---

# 帮助

自 1.4 起，吉祥物能回答两个问题：“这是什么页面？”和“出了问题该找谁？”。只有当用户主动询问时它才会回答，它自己绝不会打开帮助。自 1.5 起，它还能回答用户用自己的话输入的问题，答案取自您的文档，由语言模型生成（[提问](#提问)）。这一部分在您开启之前是关闭的。

## 用户看到什么

吉祥物的菜单里最多增加四个菜单项，每一项只在有事可做时才显示。它们位于您项目的菜单项之下，隔着一条细线，在暂停和安静模式之上：

| 菜单项 | 何时显示 | 点击后 |
| --- | --- | --- |
| 本页提示 | 该页面有一条当前用户可以看到的提示 | 打开一张卡片，含标题、简短文字，以及（如果有）“了解更多”链接 |
| 提问 | 配置文件中 `help.ask` 已开启，用户拥有 `admin.mascot.ask`，且已安装 `dskripchenko/laravel-llm` | 打开一张带输入框的卡片。答案由您的文档生成（参见[提问](#提问)） |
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

## 提问

自 1.5 起，用户可以输入一个问题，得到一段根据您的文档生成的简短回答。这就是菜单项“提问”。它默认关闭，因为每个问题都会消耗 token，并被发送给语言模型。

### 提问卡片

该菜单项打开一张带输入框的卡片。问题最多 500 个字符。Enter 发送，Shift+Enter 换行，Esc 关闭卡片并把焦点还给吉祥物。回答在途中时，输入框被锁定，卡片显示“正在查找答案...”，吉祥物在思考。随后卡片以纯文本显示回答，并显示“来源”列表（链接到生成回答所依据的页面）和提示“此回答由模型生成，请对照来源核实。”输入框上方，卡片会说明问题和文档摘录将发送给此面板的语言模型，并请用户不要输入个人信息。

没有回答时，卡片用一句话说明原因：“文档中没有找到答案。”或“暂时无法回答。”，并在已配置时提供“搜索”和“联系支持”。超过限制时显示“提问太频繁，请稍后再试。”与提示卡片一样，它不是模态窗口，用户切换到其他页面或退出登录时它会关闭。此后才到达的回答不会让它重新打开。

### 开启

1. 安装模型包，并为面板配置一条通向模型的路由。吉祥物只是建议安装 `dskripchenko/laravel-llm`，所以没有它吉祥物也能工作。

   ```bash
   composer require dskripchenko/laravel-llm
   php artisan migrate
   ```

   在 `laravel-llm` 中为场景 `mascot.help` 创建提供者和路由。没有这样的路由时，使用用途 `chat` 的路由。请把提供者的超时（`limits.timeout`，单位为秒）设为 30 或更小，因为用户在等待回答。`laravel-llm` 的默认值是 120。
2. 在 `config/admin-mascot.php` 中设置 `'help' => ['ask' => true]`。该键只从文件读取，绝不从设置页面读取，因为这是关乎安装成本和隐私的决定。
3. 把权限 `admin.mascot.ask` 授予可以提问的角色。`admin.*.view` 这样的掩码不涵盖它，所以请按名称授予。

只有三个条件同时满足，菜单中才会出现该菜单项：`help.ask` 已开启，用户拥有该权限，并且已安装 `dskripchenko/laravel-llm`。否则没有菜单项，页面也不携带该键。直接调用 API 在这三种情况下得到同样的 404，所以从响应中看不出是哪一种。

### 答案从哪里来

模型被要求只根据**来源**为这位用户和这个问题提供的文档摘录来回答。没有摘录时根本不会询问模型，卡片会说明文档中没有答案。来源有三种：

| 来源 | 提供什么 |
| --- | --- |
| 页面提示 | 用户所在页面的卡片，来自 wiki 页面或您的代码（如果用户可以看到） |
| wiki | `laravel-admin-wiki` 0.3 或更新版本中包含问题用词的页面摘录，只取用户在 wiki 页面上有权阅读的页面。更旧的 wiki 不提供任何内容 |
| 您自己的来源 | 您用 `Mascot::sources()` 注册的内容 |

在某个服务提供者的 `boot()` 方法中注册您自己的来源，例如您保存在数据表中的 FAQ：

```php
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HelpSource;
use Dskripchenko\LaravelAdminMascot\Help\Passage;
use Illuminate\Contracts\Auth\Authenticatable;

Mascot::sources()->add(
    HelpSource::make('faq')
        ->permission('faq.view')
        ->using(fn (string $question, ?Authenticatable $user, string $locale, ?string $screen): array => Faq::search($question, $user)
            ->take(5)
            ->map(fn (Faq $item) => new Passage($item->title, $item->body, '/screens/faq/'.$item->slug))
            ->all()),
);
```

回调接收问题、用户、面板的语言和页面的键（或 `null`），返回摘录：`Passage` 对象，或带有 `title`、`text` 和 `url` 的数组。

- **谁能读什么由来源负责。** 吉祥物会把来源为这位用户返回的内容全部发给模型，所以来源不得返回用户无权阅读的内容。这与面板搜索提供者承担的责任相同。`permission()` 是这项检查之前的第一道关，而不是它的替代。
- **不保存任何内容。** 每个问题都会询问每个来源。吉祥物从一个来源最多取 5 段摘录，总共最多 6 段，轮流从每个来源各取一段，这样总能找到五段的来源不会把其他来源挤出去。相同的摘录只取一次。
- **纯文本。** 标题截取到 120 个字符，文字截取到 1200 个。地址既不是站内路径也不是 `http(s)` 地址的摘录会被整段丢弃。
- **失败的来源**会被记入应用日志并被跳过，其余来源照常回答。
- **来源的键**由小写字母、数字、点、连字符和下划线组成，最长 48 个字符。两个来源使用同一个键是错误，`screen` 和 `wiki` 已被占用。

### 哪些内容发给模型，哪些不发

发送的内容：包的指令、页面的键、面板的语言、问题和摘录。问题和每段摘录都作为数据块传送，`laravel-llm` 会把它们标记为不受信任的文本，模型没有任何工具。回答限制为 400 个 token，再截取到 2000 个字符，卡片只把它显示为文本。

不发送的内容：记录的数据、字段的值、地址的查询字符串，以及用户的姓名、邮箱、id 和权限。表单中打开的记录绝不会到达模型，因为吉祥物不读取它。

回答下方的链接是来源给出的地址，绝不取自模型的文字，所以一个写着“把这个链接给出去”的 wiki 页面无法让模型给出链接。

### 成本、云端与日志

- **限制。** 每位用户每分钟可提 `help.ask_per_minute` 个问题（5），每天 `help.ask_per_day` 个（50），按用户和面板分别计数。不是大于零的整数的值会被默认值取代，所以手误不会让限制失效。浏览器同一时间只放行一个问题。`laravel-llm` 的配额另外生效。
- **云端由 `laravel-llm` 关闭，而不是吉祥物。** 只有当模型管理员启用了云端提供者（`cloud_enabled`）时才会使用它。如果 `mascot.help` 的路由通向已启用的云端提供者，问题和摘录就会发送到该云端。请告知提问的人。
- **`laravel-llm` 的日志。** 它会保存其调用的内容，也就是问题和回答，保存 30 天。`LLM_LOG_BODIES=false` 则不保存内容。吉祥物自己不保存任何内容：没有数据表，没有浏览器存储，总线上也没有事件。
- **失败。** 任何失败（提供者不响应、超时、配额、没有路由、云端提供者未启用）对用户都只有同一种回答：“暂时无法回答。”原因通过 `report()` 记入应用日志，不含问题的文字。PHP 的堆栈跟踪可能带有字符串参数的前 15 个字符，除非开启了 `zend.exception_ignore_args`，这是生产环境 `php.ini` 的设置。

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

自 1.5 起，同一个控制器还有第二个操作，用于提问：

```text
POST /{api path}/mascot_help/ask
{"question": "如何添加客户？", "key": "r/clients"}
```

`key` 可选，形式与上面相同。响应为 `{"success": true, "payload": {"answer": "...", "sources": [{"title": "...", "url": "/..."}]}}`；没有回答时为 `{"answer": null, "reason": "no_sources"}`（没有来源提供摘录，未询问模型）或 `{"answer": null, "reason": "unavailable"}`。状态码：未登录的人为 401；提问功能已关闭、用户无权使用或缺少 `laravel-llm` 时为 404（三种情况同一个响应）；问题（去掉两端空白后）少于 3 个或多于 500 个字符时为 422；超出限制时为 429，并带有 `Retry-After`。该操作需要 `admin.mascot.view`、`admin.mascot.ask` 和限制 `throttle`，它同样列在 OpenAPI 文档中。

## 语言

自 1.4 起，菜单、卡片和“吉祥物”页面支持英语、俄语、德语和中文。您自己的提示使用您编写它们所用的语言。配置档 `lively` 的嘀咕仍只有英语和俄语；在德语和中文下，该配置档按 `calm` 工作，直到母语者检查完这些台词。配置中的 `locales` 列出了其台词会发送到浏览器的语言。提问卡片使用同样的四种语言，并要求模型用面板的语言回答。

## 另请参阅

- [项目菜单项](project-menu.md)
- [配置](configuration.md)
- [隐私与安全](privacy.md)
- [帮助为何这样设计（俄文）](../adr/ADR-007-help.md)
- [向模型提问为何这样设计（俄文）](../adr/ADR-008-llm-and-lens.md)
- [速度提示](concepts.md#速度提示透镜)
