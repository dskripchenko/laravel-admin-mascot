<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Help\MascotHint;
use Illuminate\Http\Request;

describe('the key', function (): void {
    it('names a screen the way the browser derives it from the address', function (string $key): void {
        expect(MascotHint::make($key, 'Title', 'Text')->key())->toBe($key);
    })->with(['dashboard', 'r/clients', 'r/Client_Orders.v2', 'screens/mascot', 'settings/mascot']);

    it('may be 63 characters after the prefix and no more', function (): void {
        expect(MascotHint::isKey('r/'.str_repeat('a', 63)))->toBeTrue()->and(MascotHint::isKey('r/'.str_repeat('a', 64)))->toBeFalse();
    });

    it('refuses anything else', function (string $key): void {
        expect(fn () => MascotHint::make($key, 'Title', 'Text'))->toThrow(InvalidArgumentException::class);
    })->with([
        'empty' => [''],
        'a bare resource' => ['r'],
        'an id of a record' => ['r/clients/42'],
        'a query string' => ['r/clients?page=2'],
        'a leading slash' => ['/r/clients'],
        'the panel base' => ['admin/r/clients'],
        'an unknown prefix' => ['pages/clients'],
        'a capital dashboard' => ['Dashboard'],
        'a trailing line break' => ["r/clients\n"],
        'markup' => ['r/<b>'],
    ]);
});

describe('the texts', function (): void {
    it('need a title and a text', function (string|array $title, string|array $text): void {
        expect(fn () => MascotHint::make('r/clients', $title, $text))->toThrow(InvalidArgumentException::class);
    })->with([
        'no title' => ['', 'Text'],
        'blank title' => ['  ', 'Text'],
        'no text' => ['Title', ''],
        'an empty map' => [[], 'Text'],
        'a map of blanks' => ['Title', ['en' => ' ']],
    ]);

    it('keep to 80 characters for the title and 280 for the text, in every language', function (): void {
        expect(MascotHint::make('r/clients', str_repeat('a', 80), str_repeat('b', 280)))->toBeInstanceOf(MascotHint::class);
        expect(fn () => MascotHint::make('r/clients', str_repeat('a', 81), 'Text'))->toThrow(InvalidArgumentException::class);
        expect(fn () => MascotHint::make('r/clients', 'Title', str_repeat('b', 281)))->toThrow(InvalidArgumentException::class);
        expect(fn () => MascotHint::make('r/clients', 'Title', ['en' => 'Fine', 'ru' => str_repeat('я', 281)]))->toThrow(InvalidArgumentException::class);
    });

    it('count characters, not bytes', function (): void {
        expect(MascotHint::make('r/clients', str_repeat('я', 80), str_repeat('我', 280))->card()['title'])->toBe(str_repeat('я', 80));
    });

    it('come in the language of the request, then its base language, then English', function (): void {
        $hint = MascotHint::make('r/clients', ['en' => 'Clients', 'ru' => 'Клиенты'], ['en' => 'The cards of the clients.', 'ru' => 'Карточки клиентов.']);

        app()->setLocale('ru');
        expect($hint->card()['title'])->toBe('Клиенты');

        app()->setLocale('ru_RU');
        expect($hint->card()['title'])->toBe('Клиенты');

        app()->setLocale('de');
        expect($hint->card()['title'])->toBe('Clients')->and($hint->card()['text'])->toBe('The cards of the clients.');
    });

    it('can be a plain text or a translation key', function (): void {
        $hint = MascotHint::make('r/clients', 'Clients', 'admin-mascot::mascot.menu.settings');

        expect($hint->card()['title'])->toBe('Clients')
            ->and($hint->card()['text'])->toBe('Settings');
    });
});

describe('the link', function (): void {
    it('takes a path of the site or an http(s) address', function (string $url): void {
        expect(MascotHint::make('r/clients', 'T', 'X')->url($url)->card()['url'])->toBe($url);
    })->with(['/docs/clients', '/docs?x=1#top', 'https://example.test/docs']);

    it('refuses what the menu refuses', function (string $url): void {
        expect(fn () => MascotHint::make('r/clients', 'T', 'X')->url($url))->toThrow(InvalidArgumentException::class);
    })->with([
        'javascript' => ['javascript:alert(1)'],
        'data' => ['data:text/html,x'],
        'protocol-relative' => ['//evil.test/x'],
        'a backslash' => ['/\\evil.test'],
        'relative' => ['docs/clients'],
        'a line break' => ["/docs\n"],
        'empty' => [''],
    ]);

    it('is empty without one', function (): void {
        expect(MascotHint::make('r/clients', 'T', 'X')->card())->toBe(['title' => 'T', 'text' => 'X', 'url' => null, 'point' => null]);
    });
});

describe('the point', function (): void {
    it('is the value of a data-testid', function (string $testId): void {
        expect(MascotHint::make('r/clients', 'T', 'X')->point($testId)->pointsAt())->toBe($testId);
    })->with(['topbar-search', 'a', 'form.save:primary', 'x_1']);

    it('is nothing else: no selector, no markup, no quote', function (string $testId): void {
        expect(fn () => MascotHint::make('r/clients', 'T', 'X')->point($testId))->toThrow(InvalidArgumentException::class);
    })->with([
        'a child selector' => ['a > b'],
        'a quote' => ['x"]'],
        'a class' => ['.menu'],
        'an id' => ['#menu'],
        'a space' => ['a b'],
        'a capital' => ['Topbar'],
        'a bracket' => ['a[b]'],
        'empty' => [''],
        'too long' => [str_repeat('a', 65)],
        'a line break' => ["a\n"],
    ]);
});

describe('who sees it', function (): void {
    it('is for everybody until it is given a rule', function (): void {
        $this->actingAsAdmin();

        expect(MascotHint::make('r/clients', 'T', 'X')->isVisible(null))->toBeTrue();
    });

    it('follows the permissions: one of them is enough', function (): void {
        $this->actingAsAdmin(permissions: ['clients.view']);

        expect(MascotHint::make('r/a', 'T', 'X')->permission('clients.view')->isVisible(null))->toBeTrue()
            ->and(MascotHint::make('r/b', 'T', 'X')->permission(['clients.edit', 'clients.view'])->isVisible(null))->toBeTrue()
            ->and(MascotHint::make('r/c', 'T', 'X')->permission('clients.edit')->isVisible(null))->toBeFalse();
    });

    it('asks its closure with the request, and a closure that throws hides it', function (): void {
        $this->actingAsAdmin();
        $request = Request::create('/x');
        $seen = null;

        $hint = MascotHint::make('r/a', 'T', 'X')->visible(function (?Request $r) use (&$seen): bool {
            $seen = $r;

            return true;
        });
        expect($hint->isVisible($request))->toBeTrue()->and($seen)->toBe($request);

        expect(MascotHint::make('r/b', 'T', 'X')->visible(fn (): bool => false)->isVisible($request))->toBeFalse();

        $this->withoutExceptionHandling();
        expect(MascotHint::make('r/c', 'T', 'X')->visible(fn (): bool => throw new RuntimeException('boom'))->isVisible($request))->toBeFalse();
    });
});
