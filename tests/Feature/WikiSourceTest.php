<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Help\Asker;
use Dskripchenko\LaravelAdminMascot\Help\SourceRegistry;
use Dskripchenko\LaravelAdminMascot\Help\WikiSource;
use Dskripchenko\LaravelAdminMascot\Tests\Fixtures\FakeWikiPageHelp;
use Dskripchenko\Llm\Facades\Llm;
use Illuminate\Support\Facades\Exceptions;

/*
 * With the wiki: the service of laravel-admin-wiki is a stand-in (FakeWikiPageHelp) that the test hands to WikiSource.
 * What the wiki lets a person read is the wiki's own business (PagePassagesTest in laravel-admin-wiki); here the
 * mascot is shown to ask for the person and to use what it is given.
 */
beforeEach(function (): void {
    FakeWikiPageHelp::reset();
    app()->singleton(WikiSource::class, static fn (): WikiSource => new WikiSource(FakeWikiPageHelp::class));
    app()->forgetInstance(SourceRegistry::class);
    app()->forgetInstance(Asker::class);
});

function wikiPassage(string $title = 'How to keep the clients', string $text = 'First, open the list of the clients.', string $url = '/admin/screens/wiki/help/clients'): void
{
    FakeWikiPageHelp::$passages[] = ['title' => $title, 'text' => $text, 'url' => $url];
}

it('sees the wiki through its service', function (): void {
    expect(app(WikiSource::class)->available())->toBeTrue();
});

it('gives the model the pages of the wiki, and the person the links to them', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Open the list.']);
    personWhoAsks();
    wikiPassage();

    askQuestion('how do I add a client')->assertOk()
        ->assertJsonPath('payload.answer', 'Open the list.')
        ->assertJsonPath('payload.sources', [['title' => 'How to keep the clients', 'url' => '/admin/screens/wiki/help/clients']]);
    expect($fake->recorded()[0]->text('user'))->toContain('First, open the list of the clients.');
});

it('asks the wiki for the question, for this person, five pages at most', function (): void {
    Llm::fake(['mascot.help' => 'Yes.']);
    $user = personWhoAsks();
    wikiPassage();

    askQuestion('  how do I add a client ')->assertOk();

    expect(FakeWikiPageHelp::$asked)->toBe([['question' => 'how do I add a client', 'limit' => 5, 'user' => $user->getAuthIdentifier()]]);
});

it('takes no more than five pages from the wiki', function (): void {
    Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    foreach (range(1, 9) as $n) {
        wikiPassage('Page '.$n, 'Text '.$n, '/admin/screens/wiki/help/p'.$n);
    }

    $sources = askQuestion()->assertOk()->json('payload.sources');

    expect(array_column($sources, 'title'))->toBe(['Page 1', 'Page 2', 'Page 3', 'Page 4', 'Page 5']);
});

it('has no answer when the wiki has no page for the question and nothing else does', function (): void {
    $fake = Llm::fake();
    personWhoAsks();

    askQuestion('how do I brew coffee')->assertOk()->assertJsonPath('payload.reason', 'no_sources');
    $fake->assertNothingSent();
});

it('drops a page of the wiki with an address the mascot would not follow', function (): void {
    Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    wikiPassage('Bad', 'Text.', 'javascript:alert(1)');
    wikiPassage('Good', 'Text.', '/admin/screens/wiki/help/good');

    askQuestion()->assertOk()->assertJsonPath('payload.sources', [['title' => 'Good', 'url' => '/admin/screens/wiki/help/good']]);
});

it('treats a wiki that fails as a wiki without pages: reported, and the other sources answer', function (): void {
    Exceptions::fake();
    Llm::fake(['mascot.help' => 'From the faq.']);
    personWhoAsks();
    faqSource();
    FakeWikiPageHelp::$fails = true;

    askQuestion()->assertOk()->assertJsonPath('payload.answer', 'From the faq.');
    Exceptions::assertReported(RuntimeException::class);
});

it('does not ask the wiki for nobody', function (): void {
    wikiPassage();

    expect(app(WikiSource::class)->passages('how do I add a client', null, 'en', null))->toBe([])
        ->and(FakeWikiPageHelp::$asked)->toBe([]);
});

it('gives nothing, and reports nothing, when the wiki is an older one without the method', function (): void {
    Exceptions::fake();
    $user = $this->actingAsAdmin();
    $old = new WikiSource(stdClass::class);

    expect($old->available())->toBeFalse()
        ->and($old->passages('how do I add a client', $user, 'en', null))->toBe([]);
    Exceptions::assertNothingReported();
});

it('gives nothing when the wiki is not installed', function (): void {
    $user = $this->actingAsAdmin();
    $absent = new WikiSource('Dskripchenko\\LaravelAdminWiki\\Services\\NoSuchService');

    expect($absent->available())->toBeFalse()->and($absent->passages('q', $user, 'en', null))->toBe([]);
});
