<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Help\HelpSource;
use Dskripchenko\LaravelAdminMascot\Help\Passage;
use Dskripchenko\LaravelAdminMascot\Help\SourceRegistry;
use Dskripchenko\LaravelAdminMascot\Support\SafeUrl;
use Illuminate\Support\Facades\Exceptions;

/** @param  list<array<string, mixed>|Passage>  $passages */
function sourceOf(string $key, array $passages): HelpSource
{
    return HelpSource::make($key)->using(static fn (): array => $passages);
}

/** @return list<string> */
function titlesOf(mixed ...$arguments): array
{
    return array_map(static fn (Passage $passage): string => $passage->title, app(SourceRegistry::class)->passages(...$arguments));
}

it('starts with the hint of the screen and the wiki', function (): void {
    expect(array_map(static fn (HelpSource $source): string => $source->key(), app(SourceRegistry::class)->all()))->toBe(['screen', 'wiki']);
});

it('adds sources in order, and several at once', function (): void {
    $registry = app(SourceRegistry::class)->add(sourceOf('faq', []), sourceOf('rules', []));

    expect(array_map(static fn (HelpSource $source): string => $source->key(), $registry->all()))->toBe(['screen', 'wiki', 'faq', 'rules']);
});

it('refuses a second source with a key that is taken', function (): void {
    app(SourceRegistry::class)->add(sourceOf('faq', []));

    expect(fn () => app(SourceRegistry::class)->add(sourceOf('faq', [])))->toThrow(InvalidArgumentException::class, '[faq]')
        ->and(fn () => app(SourceRegistry::class)->add(sourceOf('wiki', [])))->toThrow(InvalidArgumentException::class);
});

it('refuses a key that is not a key', function (string $key): void {
    expect(fn () => HelpSource::make($key))->toThrow(InvalidArgumentException::class);
})->with(['empty' => [''], 'upper case' => ['Faq'], 'a blank' => ['my faq'], 'a slash' => ['a/b'], 'a dash first' => ['-faq'], 'too long' => [str_repeat('a', 49)], 'not ascii' => ['вопросы']]);

it('leaves out a source without a callback', function (): void {
    app(SourceRegistry::class)->add(HelpSource::make('empty'));

    expect(titlesOf('q', null, 'en', null))->toBe([]);
});

describe('the addresses', function (): void {
    it('drops an excerpt with an address the mascot would not follow, whole, and keeps the rest of the source', function (string $url): void {
        app(SourceRegistry::class)->add(sourceOf('faq', [
            ['title' => 'Bad', 'text' => 'Text.', 'url' => $url],
            ['title' => 'Good', 'text' => 'Text.', 'url' => '/screens/faq/good'],
        ]));

        expect(titlesOf('q', null, 'en', null))->toBe(['Good']);
    })->with([
        'a script' => ['javascript:alert(1)'],
        'data' => ['data:text/html,<b>x</b>'],
        'a protocol-relative address' => ['//evil.test/x'],
        'a backslash' => ['/\\evil.test'],
        'ftp' => ['ftp://files.example.test/x'],
        'a relative path' => ['screens/faq'],
        'a line break' => ["/screens/faq\n"],
    ]);

    it('keeps a path of the site, an http address and an https address, and an excerpt without an address', function (): void {
        app(SourceRegistry::class)->add(sourceOf('faq', [
            ['title' => 'Path', 'text' => 'Text.', 'url' => '/screens/faq/a'],
            ['title' => 'Plain', 'text' => 'Text.', 'url' => 'http://docs.example.test/a'],
            ['title' => 'Secure', 'text' => 'Text.', 'url' => 'https://docs.example.test/a?x=1'],
            ['title' => 'Nowhere', 'text' => 'Text.'],
            ['title' => 'Empty', 'text' => 'Text.', 'url' => ''],
        ]));

        expect(titlesOf('q', null, 'en', null))->toBe(['Path', 'Plain', 'Secure', 'Nowhere', 'Empty'])
            ->and(SafeUrl::isSafe('/screens/faq/a'))->toBeTrue();
    });
});

describe('a source that fails', function (): void {
    it('is reported, and the others still answer', function (): void {
        Exceptions::fake();
        $registry = app(SourceRegistry::class);
        $registry->add(
            HelpSource::make('broken')->using(static fn (): array => throw new RuntimeException('The index is down.')),
            sourceOf('faq', [['title' => 'Refunds', 'text' => 'Five days.']]),
        );

        expect(titlesOf('q', null, 'en', null))->toBe(['Refunds']);
        Exceptions::assertReported(static fn (RuntimeException $e): bool => $e->getMessage() === 'The index is down.');
    });

    it('is reported once for each question, not for good', function (): void {
        Exceptions::fake();
        app(SourceRegistry::class)->add(HelpSource::make('broken')->using(static fn (): array => throw new RuntimeException('Down.')));

        titlesOf('first', null, 'en', null);
        titlesOf('second', null, 'en', null);

        Exceptions::assertReportedCount(2);
    });
});

describe('the excerpts', function (): void {
    it('are taken once, however many sources have them', function (): void {
        $same = [['title' => 'Refunds', 'text' => 'Five days.']];
        app(SourceRegistry::class)->add(sourceOf('first', $same), sourceOf('second', $same));

        expect(titlesOf('q', null, 'en', null))->toBe(['Refunds']);
    });

    it('of one address from two sources are one page, with the longer text, where the first stood', function (): void {
        app(SourceRegistry::class)->add(
            sourceOf('head', [
                ['title' => 'Orders', 'text' => 'The first paragraph.', 'url' => '/wiki/orders'],
                ['title' => 'Other', 'text' => 'Something else.', 'url' => '/wiki/other'],
            ]),
            sourceOf('page', [
                ['title' => 'Orders', 'text' => "The first paragraph.\nAnd the rest of the page.", 'url' => '/wiki/orders'],
                ['title' => 'Orders (short)', 'text' => 'Short.', 'url' => '/wiki/other'],
            ]),
        );

        $passages = app(SourceRegistry::class)->passages('q', null, 'en', null);

        expect(array_map(static fn (Passage $p): string => $p->title, $passages))->toBe(['Orders', 'Other'])
            ->and($passages[0]->text)->toBe("The first paragraph.\nAnd the rest of the page.")
            ->and($passages[1]->text)->toBe('Something else.');
    });

    it('of one address from one source are all kept', function (): void {
        app(SourceRegistry::class)->add(sourceOf('faq', [
            ['title' => 'Refunds', 'text' => 'Five days.', 'url' => '/faq'],
            ['title' => 'Delivery', 'text' => 'Two days.', 'url' => '/faq'],
        ]));

        expect(titlesOf('q', null, 'en', null))->toBe(['Refunds', 'Delivery']);
    });

    it('are at most five from a source', function (): void {
        app(SourceRegistry::class)->add(sourceOf('faq', array_map(
            static fn (int $n): array => ['title' => 'T'.$n, 'text' => 'Text '.$n],
            range(1, 9),
        )));

        expect(titlesOf('q', null, 'en', null))->toBe(['T1', 'T2', 'T3', 'T4', 'T5']);
    });

    it('are at most six in all, one from each source in turn, so that one source does not push the others out', function (): void {
        $many = static fn (string $prefix): array => array_map(
            static fn (int $n): array => ['title' => $prefix.$n, 'text' => 'Text '.$prefix.$n],
            range(1, 9),
        );
        app(SourceRegistry::class)->add(sourceOf('first', $many('A')), sourceOf('second', $many('B')));

        expect(titlesOf('q', null, 'en', null))->toBe(['A1', 'B1', 'A2', 'B2', 'A3', 'B3']);
    });

    it('are asked for on every question: nothing is kept', function (): void {
        $answer = [['title' => 'Old', 'text' => 'Old text.']];
        app(SourceRegistry::class)->add(HelpSource::make('faq')->using(static function () use (&$answer): array {
            return $answer;
        }));

        expect(titlesOf('q', null, 'en', null))->toBe(['Old']);
        $answer = [['title' => 'New', 'text' => 'New text.']];
        expect(titlesOf('q', null, 'en', null))->toBe(['New']);
    });

    it('are cleaned: line breaks kept, control characters gone, lengths cut', function (): void {
        app(SourceRegistry::class)->add(sourceOf('faq', [[
            'title' => "A\u{0000} long\n   title ".str_repeat('t', 200),
            'text' => "First\r\nline.\x07\n\n\n\nSecond ".str_repeat('x', 2000),
        ]]));

        $passage = app(SourceRegistry::class)->passages('q', null, 'en', null)[0];

        expect($passage->title)->toStartWith('A long title ttt')->toEndWith('…')->and(mb_strlen($passage->title))->toBe(120)
            ->and($passage->text)->toStartWith("First\nline.\n\nSecond xxx")->toEndWith('…')->and(mb_strlen($passage->text))->toBe(1200);
    });
});

describe('the access', function (): void {
    it('is the permission of the source and then the rule of its own', function (): void {
        $allowed = $this->actingAsAdmin(permissions: ['faq.view']);
        $other = $this->actingAsAdmin(permissions: ['orders.view']);
        app(SourceRegistry::class)->add(HelpSource::make('faq')->permission('faq.view')->using(
            static fn (string $q, $user): array => $user === null ? [] : [['title' => 'Refunds', 'text' => 'Five days.']],
        ));

        $registry = app(SourceRegistry::class);
        expect(array_map(static fn (Passage $p): string => $p->title, $registry->passages('q', $allowed, 'en', null)))->toBe(['Refunds'])
            ->and($registry->passages('q', $other, 'en', null))->toBe([])
            ->and($registry->passages('q', null, 'en', null))->toBe([]);
    });

    it('is not asked at all when the permission of the source is missing', function (): void {
        $called = false;
        $user = $this->actingAsAdmin(permissions: ['orders.view']);
        app(SourceRegistry::class)->add(HelpSource::make('faq')->permission('faq.view')->using(static function () use (&$called): array {
            $called = true;

            return [['title' => 'Refunds', 'text' => 'Five days.']];
        }));

        app(SourceRegistry::class)->passages('q', $user, 'en', null);

        expect($called)->toBeFalse();
    });
});

it('takes no excerpt that is not one', function (): void {
    app(SourceRegistry::class)->add(HelpSource::make('odd')->using(static fn (): array => [
        'a string', 7, null, true, [],
        ['title' => 'No text'],
        ['text' => 'No title'],
        ['title' => ['x'], 'text' => 'List title'],
        ['title' => 'Number url', 'text' => 'Text', 'url' => 5],
        new Passage('Object', 'An object.'),
        new Passage('', 'Blank title.'),
    ]));

    expect(titlesOf('q', null, 'en', null))->toBe(['Object']);
});
