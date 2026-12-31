<?php

declare(strict_types=1);

// The remarks of the character (grumble.*) are not here yet: they come after a native speaker has read them, and until then the lively profile works as the calm one.
return [
    'welcome' => [
        '你好，:name',
        '欢迎回来，:name',
        '很高兴见到你，:name',
    ],
    'long-wait' => [
        '还在处理中',
        '请再等一会儿',
        '请稍候，仍在运行',
    ],
    'error' => '出错了',
    'danger' => '确认前请再检查一遍',
    'hint' => [
        'search' => '按 :key 搜索。点我打开菜单',
    ],
    'notification' => '有新通知',
    'concern' => '顶部栏有一条警告',
    'menu' => [
        'open' => '吉祥物菜单',
        'pause' => '暂停动画',
        'quiet' => '安静模式',
        'dnd-hour' => '一小时内勿扰',
        'dnd-day' => '今天内勿扰',
        'hide' => '隐藏',
        'show' => '显示吉祥物',
        'settings' => '设置',
        'hint' => '本页提示',
        'ask' => '提问',
        'search' => '搜索',
        'support' => '联系支持',
    ],
    'help' => [
        'more' => '了解更多',
        'close' => '关闭',
        'none' => '本页没有提示',
        'support-title' => '联系支持',
        'support-text' => '以下信息可随消息一并发送：',
        'screen' => '页面',
        'language' => '语言',
        'version' => '面板版本',
        'attach' => '附上并继续',
        'plain' => '不附信息',
        'subject' => '关于管理面板的问题',
    ],
    'ask' => [
        'title' => '提问',
        'label' => '你的问题',
        'placeholder' => '例如：如何添加客户？',
        'send' => '发送',
        'sending' => '正在查找答案...',
        'privacy' => '你的问题和文档摘录会发送给此面板的语言模型。请勿输入个人信息。',
        'note' => '此回答由模型生成，请对照来源核实。',
        'sources' => '来源',
        'none' => '文档中没有找到答案。',
        'unavailable' => '暂时无法回答。',
        'limit' => '提问太频繁，请稍后再试。',
    ],
    'lens' => [
        'line' => '用了 :total。服务器响应用时 :server：:parts',
        'short' => '用了 :total，服务器响应用时 :server',
        'db' => '数据库 :time',
        'db-count' => '数据库 :time，查询数：:count',
        'http' => '外部调用 :time',
        'seconds' => ':n 秒',
        'millis' => ':n 毫秒',
    ],
];
