<?php

declare(strict_types=1);

// A phrase that is a list has variants: the browser picks one at random and does not repeat the last one.
return [
    'welcome' => [
        'Hello, :name',
        'Welcome back, :name',
        'Good to see you, :name',
    ],
    'long-wait' => [
        'Still working on it',
        'One moment more',
        'Hang on, it is still running',
    ],
    'error' => 'Something went wrong',
    'danger' => 'Check once more before you confirm',
    'hint' => [
        'search' => 'Press :key to search. Click me for the menu',
    ],
    'notification' => 'New notification',
    'concern' => 'There is a warning in the top bar',
    'grumble' => [
        'wait' => [
            'The server is thinking. So am I.',
            'This one is slow.',
            'I will wait with you.',
            'Waiting is not my best skill.',
        ],
        'wait-long' => [
            'This is a long one.',
            'Still here. Not going anywhere.',
            'I would make tea, but I am a ball.',
        ],
        'relief' => [
            'There it is.',
            'Worth the wait. Probably.',
            'Done. I can breathe again.',
        ],
        'wake' => [
            'Five more minutes...',
            'I was not asleep. Resting my eyes.',
            'Oh, you are back.',
            'Morning. Or whatever time it is.',
        ],
        'poke' => [
            1 => [
                'Hey, that tickles.',
                'Yes? I am here.',
            ],
            2 => [
                'Okay, okay, I am awake.',
                'I felt that.',
            ],
            3 => [
                'There is a menu for that.',
                'Try the menu. It is nicer.',
            ],
        ],
        'quiet' => [
            'Quiet mode. Not a word.',
            'Understood. Silence.',
        ],
    ],
    // Holiday remarks (R-28): the greeting on the day itself and the replies to a series of clicks inside the season.
    'season' => [
        'new-year' => [
            'greeting' => ['Happy New Year.', 'New year, same ball. Happy holidays.'],
            'poke' => ['Careful, the pompom.', 'Happy holidays to you too.'],
        ],
        'valentines-day' => [
            'greeting' => ['Happy Valentine’s Day.', 'Be kind to someone today.'],
            'poke' => ['Aw, thank you.', 'I am blushing. Honest.'],
        ],
        'defenders-day' => [
            'greeting' => ['Happy Defender of the Fatherland Day.', 'Congratulations on February 23.'],
            'poke' => ['Cap on. Reporting for duty.', 'At ease. It is only a click.'],
        ],
        'womens-day' => [
            'greeting' => ['Happy International Women’s Day.', 'Congratulations on March 8.'],
            'poke' => ['Mimosa for you.', 'Spring is coming. Almost.'],
        ],
        'programmers-day' => [
            'greeting' => ['Happy Programmer’s Day.', 'It is day 256. Happy Programmer’s Day.'],
            'poke' => ['A click is not a commit.', 'No bugs today. Probably.'],
        ],
        'halloween' => [
            'greeting' => ['Happy Halloween.', 'Boo. Just kidding, happy Halloween.'],
            'poke' => ['Boo. Did I scare you?', 'The bat is shy. Do not poke it.'],
        ],
    ],
    'menu' => [
        'open' => 'Mascot menu',
        'pause' => 'Pause animation',
        'quiet' => 'Quiet mode',
        'dnd-hour' => 'Do not disturb for an hour',
        'dnd-day' => 'Do not disturb until the end of the day',
        'hide' => 'Hide',
        'show' => 'Show the mascot',
        'settings' => 'Settings',
        'hint' => 'Hint for this screen',
        'ask' => 'Ask a question',
        'search' => 'Search',
        'support' => 'Contact support',
        'notes' => 'Notes',
        'notes-unavailable' => 'Notes are not available right now',
    ],
    // The labels of the cards of the help. The panel's own, like the menu: a pack cannot replace them.
    'help' => [
        'more' => 'More',
        'close' => 'Close',
        'none' => 'There is no hint for this screen',
        'support-title' => 'Contact support',
        'support-text' => 'These details can go with your message:',
        'screen' => 'Screen',
        'language' => 'Language',
        'version' => 'Panel version',
        'attach' => 'Attach and continue',
        'plain' => 'Without details',
        'subject' => 'Question about the admin panel',
    ],
    'ask' => [
        'title' => 'Ask a question',
        'label' => 'Your question',
        'placeholder' => 'For example: how do I add a client?',
        'send' => 'Send',
        'sending' => 'Looking for an answer...',
        'privacy' => 'Your question and excerpts of the documentation go to the language model of this panel. Do not type personal data.',
        'note' => 'A model wrote this answer. Check it against the source.',
        'sources' => 'Sources',
        'none' => 'The documentation has no answer to this.',
        'unavailable' => 'Cannot answer right now.',
        'limit' => 'Too many questions, try again later.',
    ],
    'lens' => [
        'line' => 'It took :total. The server answered in :server: :parts',
        'short' => 'It took :total, the server answered in :server',
        'db' => 'database :time',
        'db-count' => 'database :time, queries: :count',
        'http' => 'outgoing calls :time',
        'seconds' => ':n s',
        'millis' => ':n ms',
    ],
];
