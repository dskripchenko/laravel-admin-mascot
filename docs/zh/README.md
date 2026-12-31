# dskripchenko/laravel-admin-mascot

> 🌐 [English](../../README.md) · [Русский](../ru/README.md) · [Deutsch](../de/README.md) · **中文**

为基于 [`dskripchenko/laravel-admin`](https://github.com/dskripchenko/laravel-admin) 的面板准备的动画吉祥物：一个小角色，会对人们在面板中的操作做出反应，不妨碍工作，管理员和每个人都可以对它进行设置。

[![CI](https://github.com/dskripchenko/laravel-admin-mascot/actions/workflows/ci.yml/badge.svg)](https://github.com/dskripchenko/laravel-admin-mascot/actions/workflows/ci.yml)
[![Packagist](https://img.shields.io/packagist/v/dskripchenko/laravel-admin-mascot)](https://packagist.org/packages/dskripchenko/laravel-admin-mascot)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)

## 安装

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

然后把权限 `admin.mascot.view` 授予应当看到吉祥物的角色。软件包需要 `dskripchenko/laravel-admin` ^1.87，这个版本带有前端扩展 API、可用的设置组页面、插件的 API 控制器、插件可以打开的搜索，以及透镜读取的请求耗时。详情：[快速开始](getting-started.md)。

## 它能做什么

- **反应。** 请求耗时较长时会思考，会看向搜索面板，在破坏性操作之前变得严肃，输入机密时会闭上眼睛，对成功和错误做出反应，没有人在时会睡着。它还会对新通知做出反应，并在顶栏的状态指示器显示警告或错误时戴上一个小徽章。
- **性格。** 空闲时的小动作（看一眼、摇晃、伸懒腰），以及在平静时刻的简短嘀咕：等待时、唤醒时、点击时。三个配置档 `plain`、`calm`、`lively`，上限由管理员设定。默认是 `lively`，`plain` 可以回到 1.0 的安静。
- **节日外观。** 内置的小球在节日临近时有六个外观（新年、程序员节、万圣节、3 月 8 日、2 月 23 日、2 月 14 日），节日当天还会送上祝贺。只有 `lively` 会显示它们，反应 `seasons` 可以关闭（[概念](concepts.md#节日外观和节日台词)）。
- **自己的角色。** 由一个 SVG 和一个 CSS 文件组成的角色包，在服务器和浏览器中都会检查，附带 `php artisan mascot:validate`。其他渲染器（例如 Lottie）通过适配器软件包提供，Lottie 的适配器是 [`laravel-admin-mascot-lottie`](https://github.com/dskripchenko/laravel-admin-mascot-lottie)（[自定义角色](packs.md)）。
- **放在您想要的位置。** 可以把吉祥物拖到四个角落中的任意一个。这个选择只属于您自己，并会跟着您到另一个浏览器。
- **默认安静。** 没有声音，从不抢占焦点，很少说话，也不会连续重复。每个人都有暂停、安静模式和“勿扰”，管理员有统一的策略。
- **您的项目出现在它的菜单里。** 项目用 PHP 向吉祥物的菜单添加链接和动作，并带有权限（[项目菜单项](project-menu.md)）。
- **按需提供帮助。** 针对用户当前所在页面的提示、面板的搜索，以及通往您的支持渠道的入口，只在用户提出时出现。提示用 PHP 编写，或来自 [`laravel-admin-wiki`](https://github.com/dskripchenko/laravel-admin-wiki) 的页面（[帮助](help.md)）。
- **语言模型的回答。** 用户输入问题，得到依据您的文档和 wiki 生成的简短回答，并附来源链接。默认关闭，需要 `laravel-llm` 和权限 `admin.mascot.ask`，每分钟和每天都有次数限制（[帮助](help.md#提问)）。
- **速度提示。** 请求很慢时，吉祥物可以说出耗时多久、服务器把时间花在了哪里。默认关闭，只有拥有权限 `admin.mascot.lens` 的人能听到（[概念](concepts.md#速度提示透镜)）。
- **个人笔记。** 菜单项“笔记”：只有作者本人能读的简短笔记，用应用密钥加密，可附带提醒，面板打开期间会按时出现。默认对所有能看到吉祥物的人开启，用户或管理员都可以关闭（[个人笔记](notes.md)）。
- **三个层级的设置。** 配置文件、供管理员使用的面板设置页面，以及供每个人使用的“Mascot”Screen。个人设置存放在服务器上，会跟着这个人到另一个浏览器。
- **隐私是内在设计。** 各种反应只接收事件类型，从不接收输入的文本、查询、记录或消息。没有遥测，自身不向第三方发请求。例外是用户在“提问”卡片中发送的问题：它会发往 `laravel-llm` 所路由的模型（[隐私](privacy.md#向语言模型提问15)）。笔记的正文只发往面板的服务器（[隐私](privacy.md#个人笔记17)）。密码字段处闭上的眼睛只是装饰，不是保护。
- **无障碍。** 遵循 `prefers-reduced-motion`，可以暂停，对屏幕阅读器是装饰性的，在窄屏幕和打印时隐藏。
- **轻量。** 1.5 KB（gzip）的加载器决定是否需要其余部分；37 KB 的运行时只会为应当看到吉祥物的人获取，5 KB 的笔记模块只在用户打开笔记或有提醒在等待时才获取。CSS 和 Web Animations，没有 WASM，没有内联脚本。
- **按面板。** 独立的面板有自己的设置（[配置](configuration.md#面板)）。
- **本地化。** 界面支持英文、俄文、德文和中文，角色的嘀咕为英文和俄文。

## 计划中

- **1.7。** 带提醒的个人笔记。
- **之后。** 设置页上的角色包预览。它需要核心提供一个能显示图形的字段。

内置角色“Ball”（球，`ball`）在 1.0 中属于 bundle 的一部分。参见[路线图](roadmap.md)。

## 文档

- [快速开始](getting-started.md)
- [概念](concepts.md)
- [配置](configuration.md)
- [项目菜单项](project-menu.md)
- [帮助](help.md)
- [个人笔记](notes.md)
- [自定义角色](packs.md)
- [隐私与安全](privacy.md)
- [路线图](roadmap.md)
- [术语表](glossary.md)

工作文档是内部笔记，使用俄文编写：

- [设计文档索引](../internal/README.md)
- [需求](../internal/requirements.md)
- [架构](../internal/architecture.md)
- [决策（ADR）](../adr)

文档的组织方式：[docs/README.md](../README.md)。

## 开发

```bash
composer install
vendor/bin/pint --test && vendor/bin/phpstan analyse --memory-limit=1G && vendor/bin/pest   # PostgreSQL 18，参见 phpunit.xml.dist
npm ci
npm run typecheck && npm run lint && npm run coverage
npm run build && npm run check:size                                       # 重新构建 public/，它存放在仓库中
```

`public/` 中构建好的文件存放在仓库中，因为软件包安装时不需要构建前端。如果它们已经过期，CI 会失败。

## 要求

PHP 8.2 至 8.5，Laravel 11、12 或 13，以及 `dskripchenko/laravel-admin` ^1.87。

## 安全

请私下报告漏洞，参见 [SECURITY.md](../../SECURITY.md)（英文）。

## 许可证

[MIT](../../LICENSE) © Denis Skripchenko
