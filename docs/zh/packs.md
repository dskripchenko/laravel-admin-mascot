---
title: 自定义角色
audience: developer
status: stable
locale: zh
translated_from: en/packs.md
translated_at: 2026-12-31
---

# 自定义角色

项目可以把自己的吉祥物作为一组文件（角色包）接入，不需要 PHP，也不需要 JavaScript。吉祥物决定展示什么，您的 CSS 决定它长什么样。自 1.2 起，软件包会从您的文件夹和 Composer 软件包读取角色包，`php artisan mascot:validate` 用来检查角色包。不计划支持通过面板上传角色包：角色包是项目文件的一部分。

## 五步做出第一个角色包

1. 把仓库中的文件夹 [`docs/examples/pebble`](../examples/pebble/) 复制到您的项目里，例如复制到 `resources/mascot/my-pack`。
2. 在 `mascot.json` 中修改 `id`、`name`、`author` 和 `license`。给 SVG 和 CSS 文件改名，并相应修改 `files`。
3. 在 SVG 中绘制，在 CSS 中设计样式。具体写法见[绘制](#绘制)和[允许什么](#允许什么)。
4. 运行 `php artisan mascot:validate resources/mascot/my-pack`，直到命令提示角色包有效。
5. 把上级文件夹写进 `config/admin-mascot.php`：`'packs' => [resource_path('mascot')]`。打开吉祥物的设置页，在“角色包”下选择您的角色包并保存。

## 角色包是什么

```text
pebble/
  mascot.json     清单，必需
  pebble.svg      图形，必需
  pebble.css      动画和样式，必需
  README.md       说明、作者、许可证（推荐）
```

只会用到这三个必需文件。文件夹最多包含 64 个文件、4 层嵌套，不能有符号链接，整个角色包要在[限制](#限制)之内。内置角色包 `ball` 也是按同样的方式构建的。

## 在哪里找到角色包

软件包按以下顺序在三处查找：

1. 内置角色包 `ball`；
2. `config('admin-mascot.packs')` 中的路径。一个路径可以是一个角色包（含 `mascot.json` 的文件夹），也可以是装着多个角色包的文件夹。相对路径从应用根目录算起；
3. 在 `composer.json` 中声明了角色包的已安装 Composer 软件包。路径相对于该软件包，且不能超出它：

```json
{
  "extra": {
    "admin-mascot": { "packs": ["packs"] }
  }
}
```

第一个使用某个 id 的角色包保留该 id。第二个同 id 的角色包会被跳过并报告，任何声称使用 id `ball` 的角色包也一样。被跳过的角色包会列在吉祥物的设置页上，并附上各自的第一个错误。

检查结果会被缓存，并跟随您的文件变化（名称、大小和时间），所以修改文件后，下一次请求会重新检查该角色包。无需清除缓存。

## 清单

```json
{
  "schema": 1,
  "id": "ball",
  "name": { "en": "Ball", "ru": "Шарик" },
  "version": "1.0.0",
  "author": "Denis Skripchenko",
  "license": "MIT",
  "renderer": "svg",
  "files": { "image": "ball.svg", "styles": "ball.css" },
  "size": { "width": 96, "height": 96 },
  "look": { "group": "eyes", "radius": 3 },
  "states": {
    "idle": {},
    "thinking": {},
    "success": { "duration": 1200 },
    "privacy": {}
  },
  "fallbacks": { "danger": ["thinking", "idle"] },
  "variables": {
    "light": { "--mascot-body": "#4f46e5", "--mascot-accent": "#ffffff" },
    "dark": { "--mascot-body": "#818cf8", "--mascot-accent": "#1e1b4b" }
  }
}
```

| 字段 | 类型 | 必需 | 含义 |
| --- | --- | --- | --- |
| `schema` | integer | 是 | Schema 版本，目前是 `1` |
| `id` | string | 是 | `^[a-z0-9][a-z0-9-]{1,31}$`，在各角色包中唯一。`ball` 属于内置角色包 |
| `name` | object | 是 | 各语言的名称，1 到 64 个字符，键 `en` 是必需的 |
| `version` | string | 是 | 角色包的版本（semver） |
| `author` | string | 是 | 作者，最多 100 个字符 |
| `license` | string | 是 | 图形许可证的 SPDX id（`MIT`、`CC-BY-4.0`） |
| `renderer` | string | 是 | 在 Schema 1 中只有 `svg`。`rive`、`lottie` 和 `sprite` 为保留值 |
| `files` | object | 是 | `image`（`.svg` 文件）和 `styles`（`.css` 文件），路径相对于角色包的文件夹 |
| `size` | object | 是 | 基础尺寸的 `width` 和 `height`，单位 px，16 到 1024 的整数 |
| `anchor` | object | 否 | `x` 和 `y`，范围 0 到 1：气泡和指针所附着的点 |
| `look` | object | 否 | `group`（瞳孔所在分组的 id，必须存在于 SVG 中）和 `radius`（0 到 32 px）：开启跟随光标的注视 |
| `states` | object | 是 | 角色包绘制的状态，其中必须有 `idle` |
| `fallbacks` | object | 否 | 您自己的回退链，用于角色包没有绘制的状态 |
| `moves` | object | 否 | 角色包能做的姿态（自 1.1 起）：`yawn`、`stretch`、`squint`、`huff`、`nod`。每个姿态有 `duration`，单位毫秒，不超过 2000 |
| `variables` | object | 否 | 用于 `light` 和 `dark` 的样式变量 |
| `phrases` | object | 否 | 替换内置台词的台词，按语言给出 |

清单中任何位置的未知字段都会被拒绝。这样既能防止拼写错误，也能让代码进不了清单。

## 状态与回退

只有 `idle` 是必需的。没有列在 `states` 中的状态，会由它的回退链代替。`states` 中的每个状态都是一个对象，它唯一的字段是 `duration`，即一个瞬间的长度，单位是毫秒（100 到 10000）。在某个条件成立期间一直保持的状态不需要它。

词汇表 v1 的状态：

| 状态 | 类型 | 含义 |
| --- | --- | --- |
| `idle` | 基础 | 静息：呼吸、眨眼，也可以跟随光标 |
| `sleep` | 基础 | 5 分钟没有输入 |
| `welcome` | 瞬时 | 问候 |
| `thinking` | 持续 | 等待时间超过阈值 |
| `long-wait` | 持续 | 等待被拖得很长 |
| `search` | 持续 | 搜索面板已打开 |
| `shrug` | 瞬时 | 搜索没有找到结果 |
| `success` | 瞬时 | 操作成功 |
| `celebrate` | 瞬时 | 一项大操作完成（少见） |
| `error` | 瞬时 | 操作失败 |
| `danger` | 持续 | 破坏性操作正在等待确认 |
| `privacy` | 持续 | 正在输入机密，或正在显示一次性的值 |
| `blocked` | 瞬时 | 无权访问，403 页面 |
| `lost` | 瞬时 | 404 页面 |
| `offline` | 持续 | 与服务器断开连接 |
| `point-at` | 瞬时 | 指向某个元素（自 1.4 起） |

默认回退链：

| 状态 | 回退链 |
| --- | --- |
| `sleep`、`welcome`、`thinking`、`search`、`success`、`error`、`danger`、`privacy`、`point-at` | `idle` |
| `long-wait` | `thinking`、`idle` |
| `shrug` | `search`、`idle` |
| `celebrate` | `success`、`idle` |
| `blocked`、`offline` | `error`、`idle` |
| `lost` | `shrug`、`search`、`idle` |

要改变角色包没有绘制的某个状态的替代，请在 `fallbacks` 中写出它：

```json
"fallbacks": { "danger": ["error", "idle"], "privacy": ["sleep", "idle"] }
```

您自己的回退链会取代该状态的默认回退链，所以如果不想让吉祥物在链中没有任何状态被绘制时保持原样，请以 `idle` 结尾。一条回退链包含 1 到 8 个状态。验证器会拒绝未知的状态、替代自身的状态、重复列出的状态、绕回到自己状态的回退链，以及为角色包已经绘制的状态给出的回退链（它永远用不上）。

修饰符可以与任何状态组合：`disguise`、`paused`、`reduced`（减少动态效果）、`dark`、`concern`（顶部栏的某个指示器处于 `warning` 或 `error`，需要核心 1.85），以及自 1.1 起的 `life`。

吉祥物会在任何角色包之上为 `concern` 画一个徽标，颜色为警告色或错误色。想要自己的画法的角色包，可以在 `svg[data-modifiers~="concern"]` 上添加，例如一盏灯或一条挑起的眉毛。吉祥物自己的徽标仍会保留。

## 绘制

吉祥物会把角色包的 SVG 放入 Shadow Root，并在根元素 `<svg>` 上设置：

- `data-state`，当前状态（`idle`、`thinking`、`privacy` 等）；
- `data-modifiers`，用空格分隔的修饰符；
- `data-move`，正在播放的姿态（自 1.1 起），仅在播放期间存在；
- `--life-a` 和 `--life-b`，两个以秒为单位的随机延迟（0 到 60），用于待机小动作（自 1.1 起）；
- `--look-x` 和 `--look-y`，范围 -1 到 1，表示注视的方向，在清单设置了 `look` 时提供；
- 样式变量。

您基于这些属性编写 CSS：

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <rect class="body" x="16" y="20" width="64" height="64" rx="16"/>
  <g id="eyes">
    <circle class="eye" cx="38" cy="48" r="6"/>
    <circle class="eye" cx="58" cy="48" r="6"/>
  </g>
  <rect class="lids" x="28" y="40" width="40" height="16" rx="8"/>
</svg>
```

```css
.body { fill: var(--mascot-body); }
.eye { fill: var(--mascot-accent); transform-box: fill-box; transform-origin: center; }
.lids { fill: var(--mascot-body); opacity: 0; }

#eyes { transform: translate(calc(var(--look-x, 0) * 3px), calc(var(--look-y, 0) * 3px)); }

svg[data-state="idle"] .eye { animation: blink 4s infinite; }
svg[data-state="privacy"] .lids { opacity: 1; }

@keyframes blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(0.1); } }
```

给作者的规则：

1. **没有动画时，状态也必须能看懂。** 在减少动效的情况下，吉祥物会关闭动画和过渡。请用属性（`opacity`、`transform`、颜色）来体现状态之间的差异，不要只靠 `@keyframes`。
2. **只移动 `transform` 和 `opacity`。** 它们在合成器上运行，不会重新计算布局。颜色变化可以使用 `fill`。
3. **每秒闪烁不要超过三次。**
4. **循环播放的动画要能暂停。** 有 `data-modifiers~="paused"` 时，吉祥物会设置 `animation-play-state: paused`。不要依赖 JavaScript。
5. **颜色取自变量。** 写死的颜色会破坏深色主题。
6. **留意不停运动的代价。** 一直不停的运动会让浏览器逐帧重绘。在演示应用中的一次测量里，内置小球静息时，页面在小球无休止呼吸的情况下占用约 7% 的单个核心；把呼吸限制为三次后约占 3%；没有吉祥物时约占 1.5%。请给持续的运动设置有限的重复次数。只占长周期百分之几的动作（如待机小动作）几乎没有代价。

## 待机小动作与姿态

自 1.1 起，角色可以自己“活动”。角色包有两种参与方式，两种都是可选的：两者都不实现的角色包会像以前一样工作。

**待机小动作**是空闲时的缓慢动作。当性格配置档为 `calm` 或 `lively`，并且 `life` 反应开启时，吉祥物会设置修饰符 `life`。它还会在启动时设置一次 `--life-a` 和 `--life-b`，让每个人在自己的时间点看到动作。动作由您的 CSS 绘制。给每个动作一个独立的分组，避免它们争抢同一个 `transform`，并设置很长的周期，让动作只占周期的百分之几：

```css
svg[data-state="idle"][data-modifiers~="life"]:not([data-modifiers~="paused"]):not([data-modifiers~="reduced"]):not([data-move]) .eyes {
  animation: glance 29s ease-in-out calc(var(--life-a, 0) * 1s) infinite;
}

@keyframes glance {
  0%, 95%, 100% { transform: translateX(0); }
  96.5% { transform: translateX(-3.5px); }
  98.5% { transform: translateX(3.5px); }
}
```

**姿态**是吉祥物在事件触发时播放的短动作：入睡前打哈欠（`yawn`）、唤醒时伸懒腰（`stretch`）、嘀咕时眯眼（`squint`）和呼气（`huff`）、打开安静模式时点头（`nod`）。角色包在 `moves` 中声明它能做的姿态，每个姿态带一个以毫秒为单位的 `duration`（不超过 2000）：

```json
"moves": { "yawn": { "duration": 1500 }, "huff": { "duration": 900 } }
```

吉祥物在根元素 `<svg>` 上设置 `data-move="huff"`，并在 `animationend` 时移除；如果没有动画结束，则在 `duration` 之后移除。您的 CSS 播放一次姿态：

```css
svg[data-move="huff"] .squash { animation: huff 0.9s ease-out 1; }
```

不在 `moves` 中的姿态会被跳过，但与之配套的嘀咕仍会显示。姿态没有回退。

给作者的规则：

1. **待机小动作只有在全部条件满足时才运行：** 状态是 `idle`，修饰符 `life` 已设置，且 `paused` 和 `reduced` 都未设置。上面的示例已经写明，吉祥物不会替您处理。
2. **姿态播放期间不运行其他动作，** 这由 `:not([data-move])` 保证。
3. **动作要缓慢而轻微。** 超过 5 秒的循环动画必须可以停止，吉祥物的暂停通过 `animation-play-state` 做到这一点。
4. **不要依赖 JavaScript 定时器。** 角色包里没有。CSS 的长周期就是完整的日程表。

## 主题

`variables.light` 和 `variables.dark` 包含“变量名与值”的配对。只要清单中有变量，就必须同时有两组，且两组的变量名相同，这样切换主题时不会留下任何残留。变量名以 `--mascot-` 开头。吉祥物在启动时和主题变化时，应用与面板主题相匹配的那一组。值可以是颜色（`#4f46e5`、`rgb()`、`hsl()`、`oklch()` 等）、带单位的数字或关键字，最多 64 个字符，不含 `url()`。推荐的名称是 `--mascot-body`、`--mascot-accent`、`--mascot-outline`、`--mascot-eye` 和 `--mascot-bubble`。Pebble 还添加了自己的变量，例如 `--mascot-moss`。

## 允许什么

服务器按“允许清单”清理角色包。包含清单之外任何内容的角色包不会被加载，检查会指出具体位置，这样图形绝不会在您不知情的情况下被改动。这些清单是第一版，在出现真实需求并通过安全检查后会扩大。

| | 允许 | 禁止 |
| --- | --- | --- |
| **SVG** | `svg`（带 `viewBox`）、`g`、`defs`、`symbol`、`use`（只能是 `href="#id"`，且不能指向内部还有 `use` 的元素）、`path`、`circle`、`ellipse`、`rect`、`line`、`polyline`、`polygon`、`linearGradient`、`radialGradient`、`stop`、`clipPath`、`mask`、`title` 和 `desc`（短文本）。几何和呈现属性、`id`、`class`。`fill`、`stroke` 和 `stop-color` 可取颜色、`none`、`currentColor`、`url(#id)` 或 `var(--name)` | `script`、`style`、`foreignObject`、`image`、`a`、`animate*`、`set`、所有滤镜（`filter`、`fe*`）、任何其他元素和文本、属性 `on*` 和 `style`、外部 `href`、DOCTYPE 或实体、命名空间中的编辑器元数据（Inkscape、Sketch：SVGO 会去掉它们） |
| **CSS** | 按角色包的 SVG 元素、类、id 以及属性 `data-state`、`data-modifiers` 和 `data-move` 编写的选择器，可配合 `:not()`、`:is()`、`:where()`、`:nth-child()`、`:first-child` 等。属性 `transform`、`transform-origin`、`transform-box`、`opacity`、`fill*`、`stroke*`、`stop-color`、`stop-opacity`、`visibility`、`animation*`、`transition*` 以及自定义属性。`@keyframes`。指向 SVG 内部渐变或蒙版的 `url(#id)`。`var()`、`calc()`、`min()`、`max()`、`clamp()`、变换和颜色函数、`cubic-bezier()`、`steps()` | `@import`、`@font-face`、`@media` 以及除 `@keyframes` 之外的所有 at 规则、不是片段的 `url()`、`filter`、`backdrop-filter`、`position`、`content`、`background` 和任何不在清单中的属性、`!important`、反斜杠转义、嵌套规则 |

还有两条规则。类名 `bubble`、`menu`、`item`、`root`、`restore`、`trigger`、`character`、`separator`、`badge`、`card`、`point-ring` 以及所有以 `card-` 开头的名称，属于吉祥物自己的气泡、菜单和卡片，它们与图形共用同一个 shadow root，所以角色包不能使用这些名称。`!important` 被排除，因为它会覆盖吉祥物的暂停规则和减少动态效果的规则。

滤镜被排除，是因为绘制成本和攻击面。

## 限制

| 检查 | 数值（起始值） |
| --- | --- |
| SVG | 最大 100 KB，嵌套最多 32 层 |
| CSS | 最大 50 KB |
| 清单 | 最大 64 KB，Schema `1`，未知字段会被拒绝 |
| 整个角色包 | 最大 300 KB，64 个文件 |
| 回退链 | 1 到 8 个状态，无环，无未知状态 |
| 台词 | 最多 8 个变体，每个最多 160 个字符 |
| 必需字段 | `schema`、`id`、`name.en`、`version`、`author`、`license`、`renderer`、`files`、`size`、`states.idle` |

## 检查您的角色包

```bash
php artisan mascot:validate path/to/pebble
```

该命令会运行所有检查，遇到任何错误都以非零代码退出。对于没有问题的角色包，它会这样说：

```text
The pack "pebble" 1.0.0 is valid: 5 states, 7.7 KB.
```

对于有问题的角色包，它每个问题输出一行，并带上文件和行号：

```text
pebble.svg:3: event handler attributes (onclick) are not allowed
pebble.svg:3: <script> is not allowed
pebble.css:115: the property filter is not allowed, a pack changes transform, opacity, fill, stroke, animation and transition
pebble.css:116: the rule @import is not allowed, only @keyframes
4 problems
```

该命令的消息是英文的。服务器在加载角色包时运行同样的检查。有错误的角色包不会被加载：改用内置角色包，错误写入日志，设置页会指出该角色包及其第一个错误。

## 角色包如何到达浏览器

管理员在吉祥物的设置页选择角色包。之后面板页面只携带 id、版本和一个带文件哈希的地址 `…/mascot/pack/{id}/{hash}`。浏览器不带会话、不带 cookie 地获取该地址，响应会缓存一年，因为文件一变，哈希就会变。浏览器会再检查一次角色包（无脚本、无 `foreignObject`、无事件处理器、有大小上限），然后绘制它，并且只在角色包到达后才启动吉祥物。如果角色包在 5 秒内没有到达，或没有通过检查，就显示内置的“Ball”，同时浏览器控制台会出现一条警告。

## 台词

清单中的 `phrases` 按语言替换内置台词，让角色用自己的声音说话。键是台词的 id：`welcome`（文本可用 `:name`）、`long-wait`、`error`、`danger`、`hint.search`（可用 `:key`）、`notification`、`concern`（这两条仅在管理员打开 `signal_phrases` 时才会说）、`grumble.wait`、`grumble.wait-long`、`grumble.relief`、`grumble.wake`、`grumble.poke.1`、`grumble.poke.2`、`grumble.poke.3` 和 `grumble.quiet`。值可以是一段文本，或最多 8 个变体的列表，每个 1 到 160 个字符，吉祥物随机选一个，并且不重复上一个。菜单和帮助卡片中的文字不能替换。对于角色包没有提供台词的语言，使用该语言的内置台词。台词按文本显示，绝不当作 HTML。

## 许可证与版本

- 把图形的许可证写入 `license`。请确认您有权使用和分发这些图形。
- `schema` 是整数。新增可选字段不会改变它。删除字段或改变含义会提高它。吉祥物会拒绝其不支持的 Schema 版本的角色包。

## 另请参阅

- [概念](concepts.md)
- [隐私与安全](privacy.md)
- [示例 Pebble](../examples/pebble/)
- [角色包格式（俄文）](../internal/mascot-pack.md)
