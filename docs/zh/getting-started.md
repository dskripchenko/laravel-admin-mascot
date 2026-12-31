---
title: 快速开始
audience: developer
status: stable
locale: zh
translated_from: en/getting-started.md
translated_at: 2026-12-31
---

# 快速开始

`laravel-admin-mascot` 会在您的面板角落放置一个会动的小角色。它留意面板里发生的事并做出反应，同时不打扰人。软件包内置一个角色。

## 前置条件

- PHP 8.2 至 8.5
- Laravel 11、12 或 13
- `dskripchenko/laravel-admin` ^1.87：该版本带有软件包所需的前端扩展 API、可用的设置组页面（吉祥物的面板设置就在这个页面里编辑）、插件的 API 控制器（个人设置通过它们传输），插件可以打开的搜索（用于菜单项“搜索”），以及透镜读取的请求耗时（参见[路线图](roadmap.md)）
- PostgreSQL，用于存放个人设置的数据表，与面板本身使用的数据库相同

## 安装

```bash
composer require dskripchenko/laravel-admin-mascot
php artisan migrate
php artisan admin:publish
```

服务提供者会自动注册，并把插件添加到面板。`migrate` 会创建个人设置表（`admin_mascot_preferences`）和笔记表（`admin_mascot_notes`）。`admin:publish` 会把 `mascot.js`、`mascot-runtime.js` 和 `mascot-notes.js` 三个文件复制到 `public/vendor/admin-mascot`，与面板的 bundle 放在一起。您不需要自己构建前端：吉祥物既可以配合面板预构建的 bundle 使用，也可以配合自定义构建使用。

每次更新软件包后，请再次运行 `php artisan admin:publish`，让这三个文件一起被替换。

如需修改默认值，请发布配置文件：

```bash
php artisan vendor:publish --tag=admin-mascot-config
```

## 权限

把权限 `admin.mascot.view` 授予应当看到吉祥物的角色，把 `admin.mascot.settings.view` 和 `admin.mascot.settings.update` 授予可以打开并修改面板设置的角色。这些权限位于角色页面的“Mascot”分组中。参见[配置](configuration.md#权限)。

没有 `admin.mascot.view` 的人不会看到吉祥物，也看不到菜单项，不会加载脚本。

## 您会看到什么

- 窗口角落里有一个小角色：在面板内显示；当 `show_on_login` 开启时，登录页上也会显示。屏幕宽度小于 768 px 时以及打印时，它会被隐藏。
- 点击它会打开一个小菜单：暂停、安静模式、“勿扰”（一小时或到当天结束）、设置、隐藏。您的项目可以在这些项目上方添加自己的菜单项（[项目菜单项](project-menu.md)）。
- 如果项目或其 wiki 有帮助内容，菜单里还会出现“本页提示”“搜索”和“联系支持”，以及（在您开启后）“提问”。它们只在被询问时才回答（[帮助](help.md)）。
- 可以把它拖到另一个角落。它会落入最近的角落，这个选择只属于您自己（[拖动吉祥物](configuration.md#拖动吉祥物)）。
- 登录后第一个页面上的问候，以及一条只出现一次的 ⌘K 搜索提示（其他系统上是 Ctrl+K）。
- 对[概念](concepts.md#它会对什么做出反应)中列出的事件做出反应。
- 空闲时的小动作，以及偶尔在平静时刻（等待时、唤醒时、点击时）说出的一句简短嘀咕。这是默认配置档 `lively`，参见[概念](concepts.md#性格)。除此之外不会有别的。
- 侧边导航中的“Mascot”项：个人设置（[配置](configuration.md#个人设置)）。
- 菜单项“笔记”（1.7）：只有作者本人能读的简短笔记，面板打开期间会按时提醒（[个人笔记](notes.md)）。

## 关闭它

- **个人：** 打开菜单，选择“隐藏”。角落里会留下一个小按钮，用来重新显示吉祥物。刷新页面后，在服务器上隐藏了吉祥物的人可以在“Mascot”Screen 上把它找回来。被隐藏的吉祥物只会加载那个小加载器。
- **管理员：** 在 `config/admin-mascot.php` 中设置 `'enabled' => false` 对所有人关闭；在面板设置页面中关闭“显示吉祥物”；或者对单个面板设置 `panels.<id>.enabled`。配置文件中的 `false` 无法在设置页面中重新打开。
- **只关闭嘀咕和动作：** 使用配置档。在 `config/admin-mascot.php` 中设置 `'personality' => 'plain'` 可以回到 1.0 的安静，`calm` 保留动作并去掉嘀咕。参见[配置](configuration.md#性格)。

## 下一步

- [概念](concepts.md)：它对什么做出反应，以及它绝不会做什么
- [配置](configuration.md)：设置的各个层级、配置键、权限、多个面板
- [项目菜单项](project-menu.md)：向吉祥物的菜单添加自己的链接和动作
- [帮助](help.md)：页面提示、搜索，以及通往您的支持渠道的入口
- [个人笔记](notes.md)：带提醒的笔记、应用密钥和您的日志
- [隐私与安全](privacy.md)：吉祥物能看到什么，不能看到什么
- [自定义角色](packs.md)：由 SVG 和 CSS 文件组成的角色包，以及如何检查它
