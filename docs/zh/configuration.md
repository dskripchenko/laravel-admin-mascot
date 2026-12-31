---
title: 配置
audience: developer
status: stable
locale: zh
translated_from: en/configuration.md
translated_at: 2026-12-31
---

# 配置

吉祥物有三个层级的设置，后一层会覆盖前一层：

1. **配置文件** `config/admin-mascot.php`，由开发者设置；其中的 `panels.<id>` 用于单个面板。
2. **面板的设置页面**，由管理员设置。这些值存放在 `admin_settings` 中，分组为 `mascot`（第一个面板之外的面板有各自的分组）。
3. **个人设置**，由每个人在“Mascot”Screen 或吉祥物的菜单中设置。它们存放在服务器上，因此会跟着这个人从一台设备到另一台设备。

`enabled` 是个例外。配置文件中的 `false`，无论写在顶层还是 `panels.<id>` 之下，都是一个设置页面无法重新打开的开关。只有当管理员没有锁定时，个人自己的设置才会生效。

管理员可以用 `lock_user_prefs` 禁止个人层级。此时只保留暂停和隐藏，因为循环播放的动画必须可以停止（WCAG 2.2.2），而且它们只保存在浏览器中。其余功能都不可用：安静模式、“勿扰”、拖动吉祥物、设置，以及一切需要服务器的功能。您的项目添加到菜单中的项目会保留。

## config/admin-mascot.php

| 键 | 默认值 | 含义 |
| --- | --- | --- |
| `enabled` | `true`（`ADMIN_MASCOT_ENABLED`） | 全局开关。关闭后，插件不会向浏览器发送任何内容 |
| `corner` | `bottom-right` | `bottom-right`、`bottom-left`、`top-right` 或 `top-left` |
| `size` | `m` | `s`（56 px）、`m`（72 px）或 `l`（96 px） |
| `show_on_login` | `false` | 在登录页上显示吉祥物，此时还没有人登录 |
| `quiet` | `false` | 对所有人都不显示带台词的气泡。角色仍然会做出反应，个人无法重新打开台词 |
| `personality` | `lively` | 人们在选择自己之前的性格配置档：`plain`、`calm` 或 `lively`，参见[性格](#性格) |
| `personality_max` | `lively` | 任何人可以选择的最活泼的配置档。更高的 `personality` 或更高的个人选择会被降低到它 |
| `signal_phrases` | `false` | 关于其他包信号的台词：等级为 `warning` 的通知到来时说 “New notification”，顶部栏的指示器变为 `error` 时说一句台词。默认关闭：画面有反应，吉祥物不说话。安静模式以及 `notifications`、`concern` 这两个反应也会关闭这些台词。只能在配置文件中设置，设置页面上没有 |
| `lens` | `false` | 关于慢请求的台词：请求用了多长时间，以及服务器把时间花在哪里（3 秒或更久）。需要核心 1.87 和权限 `admin.mascot.lens`。设置页面上也有。参见[概念](concepts.md#速度提示透镜) |
| `notes` | `true` | 菜单项“笔记”：带提醒的简短个人笔记（1.7）。只从配置文件读取，也可按面板设置。需要 `php artisan migrate` 创建的表。用户或管理员也可以关闭反应 `notes`。参见[个人笔记](notes.md) |
| `pack` | `ball` | 绘制角色的角色包的 id。`ball` 随软件包提供。找不到或未通过检查的角色包会被 `ball` 取代。参见[自定义角色](packs.md) |
| `packs` | `[]` | 存放您自己的角色包的文件夹：指向一个角色包（含有 `mascot.json` 的文件夹）或一个装有多个角色包的文件夹的路径。相对路径从 `base_path()` 开始。Composer 软件包中的角色包通过 `extra.admin-mascot.packs` 找到。不能按面板单独设置 |
| `thresholds.thinking_ms` | `1200` | 请求持续这么久之后，吉祥物开始思考（100 至 60000） |
| `thresholds.long_wait_ms` | `8000` | 请求持续这么久之后，进入长时间等待（1000 至 600000） |
| `thresholds.sleep_ms` | `300000` | 没有输入这么久之后，吉祥物进入睡眠（10000 至 86400000） |
| `lock_user_prefs` | `false` | 禁止个人设置 |
| `disabled_reactions` | `[]` | 对所有人关闭的反应（见下文） |
| `throttle` | `'60,1'` | 吉祥物自身 API 的请求限制，格式为 `次数,分钟`，与面板的限制分开计算（面板的总体限制也会计入这些调用） |
| `panels` | `[]` | 针对单个面板的上述键，以面板的 id 为索引：`'panels' => ['client' => ['enabled' => false]]` |
| `menu.max_items` | `6` | 菜单最多显示多少个项目菜单项，从 0（不显示）到 12。这些项目在代码中添加，参见[项目菜单项](project-menu.md) |
| `help.search` | `true` | 菜单项“搜索”，它会打开面板的命令面板。参见[帮助](help.md#搜索) |
| `help.ask` | `false` | 菜单项“提问”：通过 `laravel-llm` 向语言模型提问，根据您的文档回答。只从配置文件读取。需要权限 `admin.mascot.ask`。参见[帮助](help.md#提问) |
| `help.ask_per_minute` | `5` | 每位用户每分钟最多可提的问题数。不是大于零的整数的值会被默认值取代 |
| `help.ask_per_day` | `50` | 每位用户每天最多可提的问题数。规则相同 |
| `help.support` | 未设置 | 菜单项“联系支持”：`type`（`link` 或 `mail`）、`target` 和 `label`。未设置则没有这个菜单项。参见[帮助](help.md#联系支持) |
| `locales` | `['en', 'ru', 'de', 'zh']` | 发送到浏览器的台词所使用的语言 |

环境变量只在配置文件内部读取。超出范围的值会被调整回范围之内。

## 可以关闭的反应

`blocked`、`concern`、`danger`、`error`、`grumble`、`lens`、`life`、`long-wait`、`lost`、`notes`、`notifications`、`offline`、`poke`、`privacy`、`search`、`seasons`、`shrug`、`success`、`thinking` 和 `welcome`。这份列表就是常量 `Dskripchenko\LaravelAdminMascot\Reactions::ALL`。被关闭的反应不会改变角色，也不会说话。管理员可以为所有人关闭，个人可以为自己关闭。其中五个与角色本身及其台词有关：

| 反应 | 关闭的是什么 |
| --- | --- |
| `life` | 待机小动作（左右看、摇晃、伸懒腰、抖动），以及姿态中的打哈欠和伸懒腰 |
| `grumble` | 等待时、唤醒时和打开安静模式时的嘀咕 |
| `poke` | 对点击角色的回应 |
| `lens` | 关于慢请求的台词（1.5） |
| `seasons` | 角色的节日外观和节日台词（1.6）。只有 `lively` 档案会显示它们 |

另外两个回应其他包的信号，需要核心 1.85：

| 反应 | 关闭的是什么 |
| --- | --- |
| `notifications` | 对新通知的反应：按其等级给出 `success` 或 `error`，以及 `warning` 的台词 |
| `concern` | 顶部栏的指示器处于 `warning` 或 `error` 时角色身上的徽标，以及相关的台词 |

还有一个不是对吉祥物所见之物的反应，它关闭的是一项功能：

| 反应 | 它关闭什么 |
| --- | --- |
| `notes` | 个人笔记及其提醒（1.7）：没有菜单项和定时器，API 返回 404。笔记仍留在表中。参见[个人笔记](notes.md#如何关闭) |

## 性格

配置档决定吉祥物在多大程度上自己“活着”。三个配置档及各自的行为见[概念](concepts.md#性格)。

- **`personality`** 是人们在选择自己之前得到的配置档。默认值是 `lively`。
- **`personality_max`** 是上限，即任何人可以拥有的最活泼的配置档。顺序为 `plain`、`calm`、`lively`。高于上限的默认值会被降低到上限，个人选择也一样。上限的默认值是 `lively`。
- 这两个键都在 `config/admin-mascot.php`、`panels.<id>` 和面板的设置页面中。
- 个人在“Mascot”Screen 上从不超过上限的配置档中选择。选择存放在服务器上，即 `admin_mascot_preferences` 表的 `personality` 列。如果管理员后来降低了上限，则按较低的配置档执行，而已保存的选择不会被删除：上限恢复后它会再次生效。
- 使用 `lock_user_prefs` 时，所有人都使用管理员的配置档。
- 服务器会以状态码 422 拒绝写入高于上限的配置档。读取时始终返回实际生效的、已被上限限制的配置档。
- 默认值 `lively` 比 1.0 的安静更活泼。要让所有人保持 1.0 的行为，请设置 `'personality' => 'plain'`，或在设置页面上降低性格。该更改对没有选择自己配置档的人生效。
- `lively` 的台词有英语和俄语版本。在其他语言中，`lively` 表现得像 `calm`。

## 默认值

| 参数 | 值 |
| --- | --- |
| `thinking` 阈值 | 1.2 秒 |
| `long-wait` 阈值 | 8 秒 |
| 睡眠 | 5 分钟没有输入 |
| 台词冷却时间 | 20 秒 |
| `success` 冷却时间 | 30 秒 |
| `error` 冷却时间 | 10 秒 |
| 问候 | 登录后的第一个页面，8 小时内最多一次 |
| 搜索提示 | 第一个页面之后 6 秒，每人一次 |

三个阈值是可以修改的。冷却时间是固定的：它们让吉祥物保持安静。

## 面板的设置页面

它是面板设置中的“Mascot”页面，地址为 `/settings/mascot`。打开它需要 `admin.mascot.settings.view`，保存需要 `admin.mascot.settings.update`；只有第一个权限时，表单是只读的。该页面需要 `dskripchenko/laravel-admin` 1.84 或更新版本：在 1.83 中，设置组的页面只是一个占位。侧边栏中没有它的入口，所以如果希望管理员能在那里找到它，请自行添加一个链接：`MenuNode::make('mascot-settings', 'Mascot 设置')->url('/settings/mascot')->permissions('admin.mascot.settings.view')`。管理员可以设置：

- 为面板开启或关闭“显示吉祥物”，以及“在登录页显示”；
- 角落和大小；
- 绘制角色的角色包（“Character pack”）；
- 性格配置档，以及个人选择的上限；
- “对所有人启用安静模式”；
- “慢请求提示”（透镜，默认关闭）；
- “禁止个人设置”；
- 三个阈值；
- 被关闭的反应。

每次更改都会写入面板的审计日志，记为事件 `mascot.settings.updated`，包含面板、更改前后的值以及更改人。

## 个人设置

每个人可以在“Mascot”Screen 上（面板的 `/screens/mascot`）为自己设置：

- 开启或关闭；
- 角落和大小。角落也可以通过[拖动吉祥物](#拖动吉祥物)来设置；
- 性格配置档，从不超过管理员上限的选项中选择；
- 安静模式（不显示台词）；
- 暂停动画；
- “勿扰”：吉祥物会隐藏一小时或到当天结束，然后自动回来。点击小按钮“显示吉祥物”或在这个 Screen 上可以提前结束。如果在此期间刷新页面，在结束之前不会加载任何内容，并且只有这个 Screen 可以结束它；
- 要关闭的反应。

“重置为管理员的值”按钮会删除这个人自己的选择。即使吉祥物被隐藏，这个 Screen 也能打开，因为可以从这里把被隐藏的吉祥物找回来。吉祥物的菜单提供暂停、安静模式、“勿扰”和隐藏的快捷版本，以及指向这个 Screen 的链接。保存这个 Screen 后，页面上的吉祥物会立即采用新的值，无需刷新。

核心的用户资料页由宿主的标签页构成，插件不会向其中添加任何内容。

当面板拒绝菜单的写入时（暂停、安静模式、“勿扰”、隐藏），例如在只读的演示模式下，这个选择会保存在浏览器的存储中，用户看不到任何错误。在该模式下，Screen 本身不会写入任何内容，并以演示模式的提示信息作答。

### 拖动吉祥物

每个人都可以把吉祥物拖到另一个角落。按住角色并移动：它会跟随指针，松开后落入最近的角落，也就是其中心所在的窗口四分之一区域。鼠标、手指和触控笔的效果相同。小于 6 px 的移动仍然算作点击，会打开菜单。拖动会关闭已打开的菜单和气泡，而结束拖动的那一次点击不会打开任何东西。

新的角落与“Mascot”Screen 上的“Corner”字段是同一个个人选择。它会写入服务器，并跟随这个人到另一个浏览器。如果面板拒绝写入，例如在只读的演示模式下，角落会保存在浏览器的存储中，之后在“Mascot”Screen 上保存的角落会取代它。“重置为管理员的值”会恢复管理员设定的角落。

使用 `lock_user_prefs` 时，吉祥物不能被拖动，始终待在管理员设定的角落。设置了 `prefers-reduced-motion: reduce` 时，它会直接跳到角落，没有滑动。拖动从来不是唯一的方式：也可以在“Mascot”Screen 上设置角落，用键盘同样可以。

### 背后的 API

脚本通过面板自己的会话读取和写入个人设置。它们是面板 API 中的控制器 `mascot_prefs`，因此其操作会列在面板的 OpenAPI 文档（`/api/doc`）中，并通过 `api:lint`：

```text
GET    /{api path}/mascot_prefs/show
PUT    /{api path}/mascot_prefs/update
DELETE /{api path}/mascot_prefs/reset
```

响应是 `{"success": true, "payload": {"prefs": {...}}}`。`update` 接受 `enabled`、`quiet`、`paused`、`corner`、`size`、`personality`、`dnd_until`（纪元毫秒，最多提前 48 小时）、`disabled_reactions` 和 `seen`。在 `enabled`、`quiet`、`paused`、`corner`、`size` 或 `personality` 中传 `null` 会删除该项个人选择。超出允许范围的值，例如高于上限的 `personality`，会得到面板格式的状态码 422（`payload.errorKey` 为 `validation`）。`reset` 会撤销所有个人选择。

这些操作需要 `admin.mascot.view` 和限制 `throttle`。当设置被锁定时，`update` 和 `reset` 会返回 403（`prefs_locked`），脚本也不会调用它们。在只读演示模式下它们同样返回 403（`demo_readonly`）。

前几个版本的地址 `/{api path}/mascot/me/prefs` 已在 1.4 中移除：请使用上面的三个地址。帮助卡片同样由控制器 `mascot_help` 提供，参见[帮助](help.md#背后的-api)。

## 权限

| 键 | 允许 |
| --- | --- |
| `admin.mascot.view` | 看到吉祥物并保存个人设置 |
| `admin.mascot.ask` | 在 `help.ask` 开启时向语言模型提问（1.5）。`admin.*.view` 这样的掩码不涵盖它 |
| `admin.mascot.lens` | 在管理员开启后听到关于慢请求的台词（1.5）。`admin.*.view` 这样的掩码不涵盖它 |
| `admin.mascot.settings.view` | 打开面板的设置页面 |
| `admin.mascot.settings.update` | 修改面板的设置 |

服务器会检查所有这些权限。个人设置只对其所有者可用。

## 浏览器存储的内容

`localStorage` 中的两个键，不包含这个人做过什么的数据：

| 键 | 内容 |
| --- | --- |
| `admin-mascot:welcome-at:v1` | 上一次问候的时间 |
| `admin-mascot:prefs:v1` | 服务器无法保存的选择：访客的选择、被锁定面板的选择，以及服务器拒绝的写入。还有暂停、安静模式、隐藏，以及已经显示过的提示 |

## 面板

一个插件服务一个面板。在有多个面板的应用中，第一个面板无需额外代码即可工作。对于之后的每个面板，请注册一个子类，给它自己的名称、设置页面和 Screen，这样已保存的值就不会混在一起：

```php
use Dskripchenko\LaravelAdminMascot\MascotPlugin;

final class ClientMascotPlugin extends MascotPlugin
{
    public function name(): string
    {
        return 'mascot-client';          // 字母、数字、连字符和下划线，以 "mascot" 开头
    }

    protected function settingsClass(): string
    {
        return ClientMascotSettings::class;   // 继承 MascotSettings，有自己的 slug()
    }

    protected function screenClass(): string
    {
        return ClientMascotScreen::class;     // 继承 MascotScreen，有自己的 slug()
    }
}
```

按照注册面板其他插件的方式，为该面板注册这个子类。随后脚本会以名称 `mascot-client` 安装自己：它的资源 URL 带有 `?plugin=mascot-client`，这是插件自己添加的。配置中的 `panels.<id>` 键用来设置该面板的默认值。

## 登录页

那里没有人登录，所以个人设置不适用：使用的是全局设置和保存在浏览器中的选择。只有当 `show_on_login` 开启时，登录页才会显示吉祥物。在那里，吉祥物没有您项目的菜单项，没有指向设置的链接，也没有“勿扰”。`privacy` 反应在密码字段上仍然有效。

## 内容安全策略

吉祥物不需要 `unsafe-eval`、`wasm-unsafe-eval` 或内联脚本。小加载器（`mascot.js`）是外壳页面输出的唯一脚本。它通过动态 `import()` 从同一个文件夹获取 `mascot-runtime.js`，因此策略必须允许来自面板来源的脚本（`script-src 'self'`，或者带有 `'strict-dynamic'` 的 nonce）。角色的样式位于它自己的 Shadow Root 内，不需要 `style-src` 例外。

## 另请参阅

- [帮助](help.md)
- [快速开始](getting-started.md)
- [概念](concepts.md)
- [隐私与安全](privacy.md)
