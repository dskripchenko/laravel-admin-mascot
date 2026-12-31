<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Menu\MascotItem;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Http\Request;

/** @return array{items: list<array<string, mixed>>, dropped: int} */
function menuOfPerson(): array
{
    return test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.menu');
}

/** @return list<string> */
function menuIds(): array
{
    return array_column(menuOfPerson()['items'], 'id');
}

describe('an item', function (): void {
    it('takes a plain id only', function (string $id): void {
        expect(fn () => MascotItem::make($id, 'Docs'))->toThrow(InvalidArgumentException::class);
    })->with(['empty' => [''], 'capital' => ['Docs'], 'space' => ['my docs'], 'markup' => ['a"><b'], 'too long' => [str_repeat('a', 49)], 'starts with a dash' => ['-docs']]);

    it('takes an id with the allowed characters', function (string $id): void {
        expect(MascotItem::make($id, 'Docs')->id())->toBe($id);
    })->with(['docs', 'report-bug', 'a.b_c-1', '9lives', 'x']);

    it('needs a label', function (string|array $label): void {
        expect(fn () => MascotItem::make('docs', $label))->toThrow(InvalidArgumentException::class);
    })->with(['empty' => [''], 'blank' => ['   '], 'empty map' => [[]], 'map of blanks' => [['en' => ' ']], 'map without a locale' => [['Docs']]]);

    it('takes a link only to an absolute path or an http(s) address', function (string $url): void {
        expect(MascotItem::make('docs', 'Docs')->url($url)->toArray(['en'])['url'])->toBe($url);
    })->with(['/docs', '/', '/a/b?x=1#top', 'https://example.test/a', 'http://example.test', 'HTTPS://example.test/a']);

    it('refuses a script, data or protocol-relative address, and a relative one', function (string $url): void {
        expect(fn () => MascotItem::make('docs', 'Docs')->url($url))->toThrow(InvalidArgumentException::class);
    })->with([
        'javascript' => ['javascript:alert(1)'],
        'javascript upper case' => ['JAVASCRIPT:alert(1)'],
        'data' => ['data:text/html,<script>alert(1)</script>'],
        'vbscript' => ['vbscript:x'],
        'protocol-relative' => ['//evil.test/x'],
        'backslash as a slash' => ['/\\evil.test'],
        'backslash after a scheme' => ['https://evil.test\\@good.test'],
        'relative' => ['docs/x'],
        'dot-relative' => ['./docs'],
        'ftp' => ['ftp://example.test/a'],
        'leading space' => [' /docs'],
        'space inside' => ['/do cs'],
        'trailing new line' => ["/docs\n"],
        'tab inside' => ["/do\tcs"],
        'empty' => [''],
        'scheme only' => ['https://'],
    ]);

    it('is an event item until it has a link, and again after event()', function (): void {
        $item = MascotItem::make('report', 'Report');
        expect($item->toArray(['en']))->toBe(['id' => 'report', 'label' => ['en' => 'Report'], 'kind' => 'event']);

        $item->url('/docs', true);
        expect($item->toArray(['en']))->toMatchArray(['kind' => 'link', 'url' => '/docs', 'new_tab' => true]);

        expect($item->event()->toArray(['en']))->not->toHaveKeys(['url', 'new_tab']);
    });

    it('leaves out new_tab for a link in the same tab', function (): void {
        expect(MascotItem::make('docs', 'Docs')->url('/docs')->toArray(['en']))->not->toHaveKey('new_tab');
    });

    it('labels itself from a map of languages, as given', function (): void {
        $item = MascotItem::make('report', ['en' => 'Report a problem', 'ru' => 'Сообщить о проблеме', 'xx' => ' ', 7 => 'numeric']);

        expect($item->toArray(['en', 'ru'])['label'])->toBe(['en' => 'Report a problem', 'ru' => 'Сообщить о проблеме']);
    });

    it('labels itself from a translation key or a plain text', function (): void {
        $item = MascotItem::make('settings', 'admin-mascot::mascot.menu.settings');

        expect($item->toArray(['en', 'ru'])['label'])->toHaveKeys(['en', 'ru'])
            ->and($item->toArray(['en'])['label']['en'])->not->toBe('admin-mascot::mascot.menu.settings');

        // No translation: the text itself, for every language asked.
        expect(MascotItem::make('docs', 'Documentation')->toArray(['en', 'ru'])['label'])->toBe(['en' => 'Documentation', 'ru' => 'Documentation']);
    });

    it('is visible to a person with one of its permissions', function (): void {
        $this->actingAsAdmin(permissions: ['docs.view']);

        expect(MascotItem::make('a', 'A')->permission('docs.view')->isVisible(null))->toBeTrue()
            ->and(MascotItem::make('b', 'B')->permission(['docs.edit', 'docs.view'])->isVisible(null))->toBeTrue()
            ->and(MascotItem::make('c', 'C')->permission('docs.edit')->isVisible(null))->toBeFalse()
            ->and(MascotItem::make('d', 'D')->isVisible(null))->toBeTrue();
    });

    it('asks its closure with the request, and a closure that throws hides it', function (): void {
        $this->actingAsAdmin();
        $request = Request::create('/x');
        $seen = null;

        $open = MascotItem::make('a', 'A')->visible(function (?Request $r) use (&$seen): bool {
            $seen = $r;

            return true;
        });
        expect($open->isVisible($request))->toBeTrue()->and($seen)->toBe($request);

        expect(MascotItem::make('b', 'B')->visible(fn (): bool => false)->isVisible($request))->toBeFalse();

        $this->withoutExceptionHandling();
        expect(MascotItem::make('c', 'C')->visible(fn (): bool => throw new RuntimeException('boom'))->isVisible($request))->toBeFalse();
    });
});

describe('the menu', function (): void {
    it('gives a guest nothing, so that the sign-in page does not show the project\'s links', function (): void {
        Mascot::menu()->add(MascotItem::make('docs', 'Docs')->url('/internal/docs'));

        $response = $this->getJson('/api/admin/system/bootstrap')->assertOk();

        expect($response->json('payload.extensions.mascot.menu'))->toBe(['items' => [], 'dropped' => 0])
            ->and($response->getContent())->not->toContain('/internal/docs');
    });

    it('gives a person the items they may see, in order, with equal weights in the order of registration', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW, 'docs.view']);
        Mascot::menu()->add(
            MascotItem::make('last', 'Last')->order(10),
            MascotItem::make('first', 'First')->order(-5),
            MascotItem::make('a', 'A'),
            MascotItem::make('b', 'B'),
            MascotItem::make('secret', 'Secret')->permission('admin.secret'),
            MascotItem::make('hidden', 'Hidden')->visible(fn (): bool => false),
            MascotItem::make('docs', 'Docs')->permission('docs.view'),
        );

        expect(menuIds())->toBe(['first', 'a', 'b', 'docs', 'last']);
    });

    it('cuts the list at the configured number and says how many were dropped', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        config(['admin-mascot.menu.max_items' => 2]);
        Mascot::menu()->add(MascotItem::make('a', 'A'), MascotItem::make('b', 'B'), MascotItem::make('c', 'C'), MascotItem::make('d', 'D'));

        $menu = menuOfPerson();

        expect(array_column($menu['items'], 'id'))->toBe(['a', 'b'])->and($menu['dropped'])->toBe(2);
    });

    it('holds at twelve items whatever the config says, and at none for 0 or less', function (int $max, int $shown): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        config(['admin-mascot.menu.max_items' => $max]);
        foreach (range(1, 15) as $n) {
            Mascot::menu()->add(MascotItem::make('item-'.$n, 'Item '.$n));
        }

        expect(menuOfPerson()['items'])->toHaveCount($shown);
    })->with([[100, 12], [12, 12], [6, 6], [0, 0], [-3, 0]]);

    it('refuses a second item with the same id', function (): void {
        Mascot::menu()->add(MascotItem::make('docs', 'Docs'));

        expect(fn () => Mascot::menu()->add(MascotItem::make('docs', 'Other')))->toThrow(InvalidArgumentException::class);
    });

    it('passes a hostile label on as text, nothing more, and the page source cannot be broken out of', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        $label = '</script><img src=x onerror=alert(1)>';
        Mascot::menu()->add(MascotItem::make('evil', $label)->url('https://example.test/a', true));

        expect(menuOfPerson()['items'][0]['label']['en'])->toBe($label);

        $html = $this->get('/admin')->assertOk()->getContent();
        expect($html)->not->toContain('</script><img')->and($html)->toContain('\u003C\/script\u003E');
    });

    it('gives an event item only its id', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        Mascot::menu()->add(MascotItem::make('report', 'Report a problem'));

        expect(menuOfPerson()['items'])->toBe([
            ['id' => 'report', 'label' => ['en' => 'Report a problem', 'ru' => 'Report a problem', 'de' => 'Report a problem', 'zh' => 'Report a problem'], 'kind' => 'event'],
        ]);
    });
});
