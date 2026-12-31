<?php

declare(strict_types=1);

// The words of the notes card and of the reminders (ADR-010). They travel with the answers of the notes API in the
// language of the request, so no page carries them. The placeholders :n, :max and :time are filled in by the browser.

return [
    'title' => '笔记',
    'new' => '新笔记',
    'empty' => '还没有笔记',
    'nothing_found' => '没有找到',
    'filter' => '搜索笔记',
    'list' => '你的笔记',
    'text' => '笔记',
    'text_hint' => '第一行是标题。请不要在这里保存密码。',
    'counter' => ':n / :max 个字符',
    'count' => ':n / :max 条笔记',
    'remind' => '提醒我',
    'remind_clear' => '清除提醒',
    'remind_at' => '提醒：:time',
    'time_passed' => '时间已过',
    'save' => '保存',
    'cancel' => '取消',
    'delete' => '删除',
    'delete_confirm' => '删除这条笔记？',
    'close' => '关闭',
    'unreadable' => '无法读取这条笔记：应用密钥已更改。',
    'footer' => '面板打开时提醒才会生效。',
    'reminder' => [
        'title' => '提醒',
        'snooze_10' => '10 分钟后',
        'snooze_hour' => '1 小时后',
        'snooze_tomorrow' => '明天再说',
        'open' => '打开笔记',
        'close' => '关闭',
    ],
    'missed' => [
        'text' => '错过的提醒：:n',
        'open' => '打开笔记',
        'close' => '关闭',
    ],
    'error' => [
        'save' => '无法保存笔记。',
        'load' => '无法加载笔记。',
        'throttle' => '请求过多，请稍后再试。',
    ],
];
