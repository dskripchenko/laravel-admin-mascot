<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HelpSource;
use Dskripchenko\Llm\Facades\Llm;
use Dskripchenko\Llm\Testing\FakeResponse;

it('does not ask the model when no source has an excerpt', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Should never be said.']);
    personWhoAsks();
    Mascot::sources()->add(HelpSource::make('empty')->using(static fn (): array => []));

    askQuestion('how do I brew coffee')->assertOk()->assertExactJson([
        'success' => true,
        'payload' => ['answer' => null, 'reason' => 'no_sources'],
    ]);
    $fake->assertNothingSent();
});

it('treats a source that gives only rubbish as a source that finds nothing', function (): void {
    $fake = Llm::fake();
    personWhoAsks();
    faqSource([['title' => '', 'text' => 'No title.'], ['title' => 'No text', 'text' => '   ']]);
    Mascot::sources()->add(HelpSource::make('odd')->using(static fn (): array => ['a string', 42, null, ['title' => ['x'], 'text' => 'y']]));

    askQuestion()->assertOk()->assertJsonPath('payload.reason', 'no_sources');
    $fake->assertNothingSent();
});

it('answers from the excerpts and names where they come from', function (): void {
    $fake = Llm::fake(['mascot.help' => 'A refund is made within five days.']);
    personWhoAsks();
    faqSource();

    askQuestion()->assertOk()->assertExactJson([
        'success' => true,
        'payload' => [
            'answer' => 'A refund is made within five days.',
            'sources' => [['title' => 'Refunds', 'url' => '/screens/faq/refunds']],
        ],
    ]);
    $fake->assertScenario('mascot.help', 1);
});

it('names a page once however many excerpts come from it, and a page without an address with null', function (): void {
    Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    faqSource([
        ['title' => 'Refunds', 'text' => 'First part.', 'url' => '/screens/faq/refunds'],
        ['title' => 'Refunds', 'text' => 'Second part.', 'url' => '/screens/faq/refunds'],
        ['title' => 'Terms', 'text' => 'The terms.'],
    ]);

    askQuestion()->assertOk()->assertJsonPath('payload.sources', [
        ['title' => 'Refunds', 'url' => '/screens/faq/refunds'],
        ['title' => 'Terms', 'url' => null],
    ]);
});

it('hands the sources the question, the person, the language and the screen', function (): void {
    Llm::fake(['mascot.help' => 'Yes.']);
    $user = personWhoAsks();
    $seen = [];
    Mascot::sources()->add(HelpSource::make('spy')->using(static function (string $question, $person, string $locale, ?string $screen) use (&$seen): array {
        $seen = ['question' => $question, 'user' => $person?->getAuthIdentifier(), 'locale' => $locale, 'screen' => $screen];

        return [];
    }));

    askQuestion('  how to add a client  ', 'r/clients', ['X-Admin-Locale' => 'ru'])->assertOk();

    expect($seen)->toBe(['question' => 'how to add a client', 'user' => $user->getAuthIdentifier(), 'locale' => 'ru', 'screen' => 'r/clients']);
});

it('cuts a long answer to 2000 characters and drops control characters from it', function (): void {
    Llm::fake(['mascot.help' => "Start\x00\x07 ".str_repeat('x', 3000)]);
    personWhoAsks();
    faqSource();

    $answer = askQuestion()->assertOk()->json('payload.answer');

    expect(mb_strlen($answer))->toBe(2000)->and($answer)->toStartWith('Start xxx')->toEndWith('…')->not->toContain("\x00");
});

it('says the model is unavailable when it gives no text at all', function (string $text): void {
    Llm::fake(['mascot.help' => FakeResponse::text($text)]);
    personWhoAsks();
    faqSource();

    askQuestion()->assertOk()->assertExactJson(['success' => true, 'payload' => ['answer' => null, 'reason' => 'unavailable']]);
})->with(['an empty text' => [''], 'blanks' => ["  \n\t "], 'control characters' => ["\x00\x01"]]);
