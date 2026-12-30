---
title: 术语表
audience: developer
status: stable
locale: zh
translated_from: en/glossary.md
translated_at: 2026-12-30
---

# 术语表

`dskripchenko/laravel-admin-mascot` 软件包的术语。面板本身的术语请见 `laravel-admin` 的术语表。

## Mascot（吉祥物）

角色的整体：角色包、状态、反应、菜单和台词。

## Pack（角色包）

一个角色的文件集合：`mascot.json`、一个 SVG 图形和一个 CSS 文件。内置角色包 `ball` 在 1.0 中属于 bundle 的一部分，自定义角色包计划在 1.1 中提供。参见[自定义角色](packs.md)。

## State（状态）

词汇表中一个有名字的姿态或动画：`idle`、`thinking`、`privacy` 等。角色包实现它能画的那部分子集。只有 `idle` 是必需的。

## Moment（瞬时状态）

持续一段固定时间的状态，例如 `success` 或 `error`。

## Lasting state（持续状态）

在某个条件为真期间一直保持的状态，例如 `privacy` 或 `danger`。设计文档把它称为“modal”。

## Modifier（修饰符）

可以与任何状态组合的标记：`disguise`、`paused`、`reduced`、`dark`。

## Fallback chain（回退链）

当角色包没有绘制某个状态时，用来代替它的状态列表。例如 `long-wait` 回退到 `thinking`，再回退到 `idle`。

## Reaction（反应）

一条规则：“面板中的一个事件会带来一个状态，也许还有一句台词”。参见[概念](concepts.md)。

## Phrase（台词）

角色旁边气泡里的一小段文字。除了问候中的姓名外，它不包含任何个人数据。

## Bubble（气泡）

显示台词的元素。同一时间最多可见一个，并且从不抢占焦点。

## Director（调度器）

运行时中根据事件选择状态的部分，会考虑优先级和冷却时间。它是事件和时间的纯函数。

## Renderer（渲染器）

运行时中负责显示状态的部分。目前只有一个，即 `svg`。

## Event bus（事件总线）

面板核心的公开事件流，插件可以订阅。吉祥物只获得事件的类型，从不获得其中的值。

## Schema

`mascot.json` 格式的版本。目前是 `1`，该格式将在 1.1 中公开。

## 另请参阅

- [概念](concepts.md)
- [自定义角色](packs.md)
