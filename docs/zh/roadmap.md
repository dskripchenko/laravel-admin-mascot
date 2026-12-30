---
title: 路线图
audience: developer
status: stable
locale: zh
translated_from: en/roadmap.md
translated_at: 2026-12-30
---

# 路线图

本页遵循俄文的工作路线图 [docs/internal/roadmap.md](../internal/roadmap.md)，那里还有完成标准和风险。软件包从 1.0 开始，后续功能通过次要版本发布。

| 版本 | 内容 | 状态 |
| --- | --- | --- |
| 1.0 | 软件包、全局设置和个人设置、内置角色包 `ball`、必需的反应、带有您的项目的菜单、气泡、英文和俄文、文档 | 已发布 |
| 1.1 | 更有性格：空闲时的小动作、在平静时刻的嘀咕（等待时、长时间睡眠后、点击吉祥物时、打开安静模式时），以及配置档选项（`plain`、`calm`、`lively`），上限由管理员设定。默认是 `lively`。台词提供英文和俄文 | 已完成，等待发布 |
| 1.2 | 自己的角色：角色包格式 v1、SVG 和 CSS 的清理、`php artisan mascot:validate`、来自 Composer 软件包的角色包、作者指南（已完成）。拖动并吸附到角落（计划中） | 进行中 |
| 1.3 | 帮助：屏幕提示、文档搜索、指向您的支持的链接、指向界面元素。德文和中文界面 | 计划中 |
| 1.4 | 通过 `laravel-llm` 提供语言模型的回答，针对明确的提问 | 计划中 |
| 1.5 | Rive 和 Lottie 的可选适配器、季节性外观 | 计划中 |

面板核心在版本 `1.83.0`（2026-12-29）中获得了前端扩展 API，在 `1.84.0` 中获得了可用的设置组页面。吉祥物两者都需要，所以它需要 `dskripchenko/laravel-admin` ^1.84。

## 不在计划内

- 通过面板上传角色包。
- 声音和语音。
- 成就和积分。
- 对人们行为的分析。
- 软件包中的 3D 和重量级动画运行时。
- 没有 `laravel-admin` 的宿主。

## 另请参阅

- [快速开始](getting-started.md)
- [需求（俄文）](../internal/requirements.md)
