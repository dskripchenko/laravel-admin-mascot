---
title: 自定义角色
audience: developer
status: draft
locale: zh
translated_from: en/packs.md
translated_at: 2026-12-30
---

# 自定义角色

> **计划在 1.2 中提供。** 在 1.0 中，唯一的角色是内置的“Ball”（球），它属于 bundle 的一部分：软件包还不会从您的文件夹读取角色包，`php artisan mascot:validate` 也不存在。本页描述的是计划中的格式。Schema 1 在发布之前仍可能变化。

项目可以把自己的吉祥物作为一组文件（角色包）接入，不需要 PHP，也不需要 JavaScript。吉祥物决定展示什么，您的 CSS 决定它长什么样。不计划支持通过面板上传角色包：角色包是项目文件的一部分。

## 角色包是什么

```text
ball/
  mascot.json     清单，必需
  ball.svg        图形，必需
  ball.css        动画和样式，必需
  README.md       说明、作者、许可证（推荐）
```

把这个文件夹放到 `config('admin-mascot.packs')` 所列的某个路径下。通过 Composer 软件包提供的角色包，会根据 `composer.json` 中的标记被发现（计划在 1.2 中提供，键名尚未确定）。内置角色包 `ball` 也是按同样的方式构建的。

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
  "variables": {
    "light": { "--mascot-body": "#4f46e5", "--mascot-accent": "#ffffff" },
    "dark": { "--mascot-body": "#818cf8", "--mascot-accent": "#1e1b4b" }
  }
}
```

| 字段 | 类型 | 必需 | 含义 |
| --- | --- | --- | --- |
| `schema` | integer | 是 | Schema 版本，目前是 `1` |
| `id` | string | 是 | `^[a-z0-9][a-z0-9-]{1,31}$`，在各角色包中唯一 |
| `name` | object | 是 | 各语言的名称，键 `en` 是必需的 |
| `version` | string | 是 | 角色包的版本（semver） |
| `author` | string | 是 | 作者 |
| `license` | string | 是 | 图形许可证的 SPDX id（`MIT`、`CC-BY-4.0`） |
| `renderer` | string | 是 | 在 Schema 1 中只有 `svg`。`rive`、`lottie` 和 `sprite` 为保留值 |
| `files` | object | 是 | `image`（SVG）和 `styles`（CSS），路径相对于角色包的文件夹 |
| `size` | object | 是 | 基础尺寸的 `width` 和 `height`，单位 px |
| `anchor` | object | 否 | `x` 和 `y`，范围 0 到 1：气泡和指针所附着的点 |
| `look` | object | 否 | `group`（瞳孔所在分组的 id）和 `radius`（px）：开启跟随光标的注视 |
| `states` | object | 是 | 角色包实现的状态 |
| `moves` | object | 否 | 角色包能做的姿态（自 1.1 起）：`yawn`、`stretch`、`squint`、`huff`、`nod`。每个姿态有 `duration`，单位毫秒，不超过 2000 |
| `variables` | object | 否 | 用于 `light` 和 `dark` 的样式变量 |
| `phrases` | object | 否 | 替换内置台词的台词，按语言给出 |

未知字段会被拒绝。这样既能防止拼写错误，也能让代码进不了清单。

## 状态与回退

只有 `idle` 是必需的。没有列在 `states` 中的状态，会由它的回退链代替。对于 `states` 中的每个状态，您可以设置 `duration`，即一个瞬间的长度，单位是毫秒（在某个条件成立期间一直保持的状态不需要它），也可以设置 `fallback`，即您自己的回退链。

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
| `celebrate` | 瞬时 | 一个大型操作已完成（很少出现） |
| `error` | 瞬时 | 操作失败 |
| `danger` | 持续 | 破坏性操作正在等待确认 |
| `privacy` | 持续 | 正在输入机密，或显示一次性的值 |
| `blocked` | 瞬时 | 无权访问，403 页面 |
| `lost` | 瞬时 | 404 页面 |
| `offline` | 持续 | 与服务器没有连接 |
| `point-at` | 瞬时 | 指向某个元素（自 1.3 起） |

默认的回退链：

| 状态 | 回退链 |
| --- | --- |
| `sleep`、`welcome`、`thinking`、`search`、`success`、`error`、`danger`、`privacy`、`point-at` | `idle` |
| `long-wait` | `thinking`、`idle` |
| `shrug` | `search`、`idle` |
| `celebrate` | `success`、`idle` |
| `blocked`、`offline` | `error`、`idle` |
| `lost` | `shrug`、`search`、`idle` |

验证器会拒绝循环和未知状态。如果回退链中没有任何状态被实现，吉祥物会停留在当前状态。

修饰符可以与任何状态组合：`disguise`、`paused`、`reduced`（减少动效）、`dark`，以及自 1.1 起的 `life`。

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

`variables.light` 和 `variables.dark` 保存若干“变量名与值”的配对。名称以 `--mascot-` 开头。吉祥物在启动时以及主题变化时，会应用与面板主题相符的那一组。这些值会按颜色、带单位的数字和关键字来检查，不允许 `url()`。推荐的名称是 `--mascot-body`、`--mascot-accent`、`--mascot-outline`、`--mascot-eye` 和 `--mascot-bubble`。

## 允许什么

服务器按“允许清单”来清理角色包。这些清单是第一个版本的方案，等出现真实需求并完成安全检查后会再扩充。

| | 允许 | 禁止 |
| --- | --- | --- |
| **SVG** | `svg`、`g`、`defs`、`symbol`、`use`（只能指向 `#id`）、`path`、`circle`、`ellipse`、`rect`、`line`、`polyline`、`polygon`、`linearGradient`、`radialGradient`、`stop`、`clipPath`、`mask`、`title`、`desc`。几何属性和表现属性、`id`、`class` | `script`、`style`、`foreignObject`、`image`、`a`、`animate*`、`set`、所有滤镜（`filter`、`fe*`）、属性 `on*` 和 `style`、外部 `href` |
| **CSS** | 按类、id 以及属性 `data-state` 和 `data-modifiers` 选择。`transform`、`transform-origin`、`transform-box`、`opacity`、`fill`、`stroke*`、`animation*`、`transition*`、`visibility`、自定义属性、`@keyframes`、指向 SVG 内部渐变或蒙版的 `url(#id)` | `@import`、`@font-face`、不是片段标识的 `url()`、`filter`、`backdrop-filter`、`position`、`content`、`behavior`、`expression()` |

排除滤镜，是因为绘制成本高，也因为攻击面大。

## 限制

| 检查项 | 值（起始值） |
| --- | --- |
| SVG | 最大 100 KB |
| CSS | 最大 50 KB |
| 整个角色包 | 最大 300 KB |
| 清单 | Schema `1`，未知字段会被拒绝 |
| 回退链 | 没有循环，没有未知状态 |
| 必需字段 | `schema`、`id`、`name.en`、`version`、`author`、`license`、`renderer`、`files`、`size`、`states.idle` |

## 检查您的角色包

```bash
php artisan mascot:validate path/to/ball
```

该命令会运行所有检查，逐行输出错误，并在出现任何错误时以非零退出码结束。服务器在加载角色包时会运行同样的检查。有错误的角色包不会被加载：改为使用内置角色包，错误会写入日志并显示在设置中。

## 台词、许可证与版本

- 清单中的 `phrases` 按语言替换内置台词，这样角色就可以用自己的声音说话。台词以文本形式显示，绝不会作为 HTML。
- 请在 `license` 中记录图形的许可证。请确认您有权使用和分发这些图形。
- `schema` 是一个整数。新增可选字段不会改变它。删除字段或改变其含义会使它升高。吉祥物会拒绝使用它不支持的 schema 的角色包。

## 另请参阅

- [概念](concepts.md)
- [隐私与安全](privacy.md)
- [角色包格式（俄文）](../internal/mascot-pack.md)
