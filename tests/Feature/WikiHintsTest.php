<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HintResolver;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;
use Dskripchenko\LaravelAdminMascot\Help\WikiHints;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Tests\Fixtures\FakeWikiPageHelp;
use Illuminate\Contracts\Auth\Authenticatable;

/*
 * With the wiki: the service of laravel-admin-wiki is a stand-in (FakeWikiPageHelp) that the test hands to WikiHints.
 * WikiHintsAbsentTest has the case without the service.
 */
const WIKI_HINT = '/api/admin/mascot_help/hint';

beforeEach(function (): void {
    FakeWikiPageHelp::reset();
    app()->singleton(WikiHints::class, static fn (): WikiHints => new WikiHints(FakeWikiPageHelp::class));
    app()->forgetInstance(HintResolver::class);
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);
});

/** @param  (Closure(Authenticatable): bool)|null  $allow */
function wikiPage(string $key, string $title = 'How to keep the clients', string $text = 'First, open the list.', string $url = '/admin/screens/wiki/help/clients', ?Closure $allow = null): void
{
    FakeWikiPageHelp::$pages[$key] = ['title' => $title, 'text' => $text, 'url' => $url] + ($allow === null ? [] : ['allow' => $allow]);
}

/** @return list<string> */
function wikiKeysOfPage(): array
{
    return test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.help.keys');
}

it('sees the wiki through its service', function (): void {
    expect(app(WikiHints::class)->available())->toBeTrue();
});

it('gives the card of a page of the wiki, and the page wins over the hint of the code', function (): void {
    Mascot::hints()->add(MascotHint::make('r/clients', 'From the code', 'Written in PHP.')->url('/docs')->point('topbar-search'));
    wikiPage('r/clients');

    $this->getJson(WIKI_HINT.'?key=r/clients')
        ->assertOk()
        ->assertExactJson(['success' => true, 'payload' => [
            'title' => 'How to keep the clients',
            'text' => 'First, open the list.',
            'url' => '/admin/screens/wiki/help/clients',
            'point' => null,
        ]]);
});

it('keeps the hint of the code where the wiki has no page for the key', function (): void {
    Mascot::hints()->add(MascotHint::make('r/orders', 'From the code', 'Written in PHP.'));
    wikiPage('r/clients');

    $this->getJson(WIKI_HINT.'?key=r/orders')->assertOk()->assertJsonPath('payload.title', 'From the code');
});

it('lets a page the person may not read give way to the hint of the code, and tells nothing of itself', function (): void {
    Mascot::hints()->add(MascotHint::make('r/clients', 'From the code', 'Written in PHP.'));
    wikiPage('r/clients', 'Quokka reorganisation', 'Closed text.', allow: static fn (): bool => false);

    $response = $this->getJson(WIKI_HINT.'?key=r/clients')->assertOk()->assertJsonPath('payload.title', 'From the code');

    expect((string) $response->getContent())->not->toContain('Quokka')
        ->and((string) $this->getJson('/api/admin/system/bootstrap')->getContent())->not->toContain('Quokka')
        ->and(wikiKeysOfPage())->toBe(['r/clients']);
});

it('answers 404 for a closed page with no hint in the code, and does not list its key', function (): void {
    wikiPage('r/clients', 'Quokka reorganisation', allow: static fn (): bool => false);

    $this->getJson(WIKI_HINT.'?key=r/clients')->assertNotFound();
    expect(wikiKeysOfPage())->toBe([]);
});

it('joins the keys of both sources without repeats, in order', function (): void {
    Mascot::hints()->add(MascotHint::make('r/orders', 'O', 'o'), MascotHint::make('r/clients', 'C', 'c'));
    wikiPage('r/clients');
    wikiPage('dashboard');

    expect(wikiKeysOfPage())->toBe(['dashboard', 'r/clients', 'r/orders']);
});

it('shows a new text of the wiki at once: nothing is kept', function (): void {
    wikiPage('r/clients', text: 'The first text.');
    $this->getJson(WIKI_HINT.'?key=r/clients')->assertJsonPath('payload.text', 'The first text.');

    wikiPage('r/clients', text: 'The text after the publication.');
    $this->getJson(WIKI_HINT.'?key=r/clients')->assertJsonPath('payload.text', 'The text after the publication.');
});

it('treats a wiki that fails as a wiki without help', function (): void {
    Mascot::hints()->add(MascotHint::make('r/clients', 'From the code', 'Written in PHP.'));
    wikiPage('r/orders');
    FakeWikiPageHelp::$fails = true;

    $this->getJson(WIKI_HINT.'?key=r/clients')->assertOk()->assertJsonPath('payload.title', 'From the code');
    $this->getJson(WIKI_HINT.'?key=r/orders')->assertNotFound();
    expect(wikiKeysOfPage())->toBe(['r/clients']);
});

it('drops from the card a link the browser must not follow', function (): void {
    wikiPage('r/clients', url: 'javascript:alert(1)');

    $this->getJson(WIKI_HINT.'?key=r/clients')->assertOk()->assertJsonPath('payload.url', null);
});

it('cuts a long card to the limits of the mascot', function (): void {
    wikiPage('r/clients', str_repeat('T', 120), str_repeat('x', 400));

    $card = $this->getJson(WIKI_HINT.'?key=r/clients')->assertOk()->json('payload');

    expect(mb_strlen($card['title']))->toBe(80)->and(mb_strlen($card['text']))->toBe(280);
});

it('gives no card for a page without a title', function (): void {
    wikiPage('r/clients', '   ');

    $this->getJson(WIKI_HINT.'?key=r/clients')->assertNotFound();
});
