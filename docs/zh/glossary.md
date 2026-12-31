---
title: 术语表
audience: developer
status: stable
locale: zh
translated_from: en/glossary.md
translated_at: 2026-12-31
---

# 术语表

`dskripchenko/laravel-admin-mascot` 软件包的术语。面板本身的术语请见 `laravel-admin` 的术语表。

## Mascot（吉祥物）

角色的整体：角色包、状态、反应、菜单和台词。

## Pack（角色包）

一个角色的文件集合：`mascot.json`、一个 SVG 图形和一个 CSS 文件。内置角色包 `ball` 在 1.0 中属于 bundle 的一部分，自定义角色包自 1.2 起可用。参见[自定义角色](packs.md)。

## State（状态）

词汇表中一个有名字的姿态或动画：`idle`、`thinking`、`privacy` 等。角色包实现它能画的那部分子集。只有 `idle` 是必需的。

## Moment（瞬时状态）

持续一段固定时间的状态，例如 `success` 或 `error`。

## Lasting state（持续状态）

在某个条件为真期间一直保持的状态，例如 `privacy` 或 `danger`。设计文档把它称为“modal”。

## Modifier（修饰符）

可以与任何状态组合的标记：`disguise`、`paused`、`reduced`、`dark`、`concern`（系统状态），以及自 1.1 起的 `life`。

## Fallback chain（回退链）

当角色包没有绘制某个状态时，用来代替它的状态列表。例如 `long-wait` 回退到 `thinking`，再回退到 `idle`。

## Profile（配置档）

吉祥物的性格：`plain`、`calm` 或 `lively`。管理员设置默认值和上限，个人在不超过上限的范围内选择自己的配置档。参见[概念](concepts.md#性格)。

## 待机小动作

空闲时的缓慢动作（看一眼、摇晃、伸懒腰、抖动），由角色包用长周期 CSS 动画绘制。需要 `calm` 或 `lively` 配置档。

## Pose（姿态）

吉祥物在事件触发时播放的短动作：`yawn`、`stretch`、`squint`、`huff` 或 `nod`。角色包在 `moves` 中声明它能做的姿态。参见[自定义角色](packs.md#待机小动作与姿态)。

## 嘀咕

`lively` 配置档在平静情境中说出的一句简短台词，配一个姿态：等待时、唤醒时、点击时，以及打开安静模式时。设计文档称之为“grumbling”。

## Reaction（反应）

一条规则：“面板中的一个事件会带来一个状态，也许还有一句台词”。参见[概念](concepts.md)。

## Phrase（台词）

角色旁边气泡里的一小段文字。除了问候中的姓名外，它不包含任何个人数据。

## Bubble（气泡）

显示台词的元素。同一时间最多可见一个，并且从不抢占焦点。

## Hint（提示）

针对某一个页面的简短帮助：标题、文字，以及（如果需要）一个链接和一个要指向的元素。提示用 `Mascot::hints()` 在代码中编写，或来自 wiki 的页面。参见[帮助](help.md)。

## Screen key（页面键）

浏览器根据地址推出的页面名称：`dashboard`、`r/{slug}`、`screens/{key}` 或 `settings/{slug}`。提示属于一个键。参见[帮助](help.md#页面键)。

## Card（卡片）

显示提示的元素，或联系支持前征求同意的窗口。与气泡不同，卡片带有链接、会获得焦点，并可用 Esc 关闭。

## Ring（圆环）

吉祥物围绕提示所指向的元素画出的圆环。它不接收点击，对屏幕阅读器隐藏。

## Source（来源）

吉祥物为回答问题而查阅文档的地方（自 1.5 起）：页面提示、wiki 的页面，或您的项目用 `Mascot::sources()` 注册的来源。来源为这位用户提供摘录，不提供用户无权阅读的内容。参见[帮助](help.md#提问)。

## Lens（透镜）

由服务器在 `Server-Timing` 中报告的数字组成的、关于慢请求的台词（自 1.5 起）。默认关闭。参见[概念](concepts.md#速度提示透镜)。

## Director（调度器）

运行时中根据事件选择状态的部分，会考虑优先级和冷却时间。它是事件和时间的纯函数。

## Renderer（渲染器）

运行时中负责显示状态的部分。内置的叫 `svg`。自 1.6 起，适配器软件包可以带来另一个，例如 Lottie。参见[自定义角色](packs.md#其他渲染器)。

## Event bus（事件总线）

面板核心的公开事件流，插件可以订阅。吉祥物只获得事件的类型，从不获得其中的值。

## Schema

`mascot.json` 格式的版本。目前是 `1`。该格式在[自定义角色](packs.md)中说明。

## 节日外观（Seasonal look）

内置的小球和一些角色包在节日临近时穿上的外观（自 1.6 起）。节日期间，吉祥物会在图形上设置 `data-season`，由角色包的 CSS 绘制外观。参见[概念](concepts.md#节日外观和节日台词)。

## 笔记（Note）

用户写下的简短个人文字，可以附带提醒（自 1.7 起）。只有作者本人能读，正文在表 `admin_mascot_notes` 中加密保存。参见[个人笔记](notes.md)。

## 提醒（Reminder）

吉祥物把某条笔记告诉用户的时刻。它只出现一次，并且只在面板打开时出现，用户可以推迟。参见[个人笔记](notes.md#提醒)。

## 另请参阅

- [概念](concepts.md)
- [自定义角色](packs.md)
