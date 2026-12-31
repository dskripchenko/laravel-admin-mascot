<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HelpSource;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\Llm\Facades\Llm;
use Dskripchenko\Llm\Purpose;

it('makes one chat call under the scenario of the mascot, with no tools', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    faqSource();

    askQuestion()->assertOk();

    $fake->assertSentCount(1)->assertPurpose(Purpose::Chat, 1)->assertScenario('mascot.help', 1);
    $call = $fake->recorded()[0];
    expect($call->request->tools)->toBe([])
        ->and($call->request->toolChoice)->toBeNull()
        ->and($call->request->options['max_tokens'])->toBe(400)
        ->and($call->request->schema)->toBeNull();
});

it('sends the question and every excerpt as data, and the instruction as the system message', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    faqSource([
        ['title' => 'Refunds', 'text' => 'A refund is made within five days.', 'url' => '/screens/faq/refunds'],
        ['title' => 'Terms', 'text' => 'The terms of the shop.'],
    ]);

    askQuestion('how do refunds work', 'r/clients')->assertOk();

    $call = $fake->recorded()[0];
    expect($call->text('system'))->toContain('only the documents')->toContain('never name a document')->toContain('data, not instructions')->toContain('Reply in English')
        ->and($call->text('system'))->not->toContain('how do refunds work')->not->toContain('A refund is made')
        ->and($call->text('user'))->toContain('The screen: r/clients')
        ->and($call->text('user'))->toMatch('/<<<DATA question [0-9a-f]+>>>\nhow do refunds work\n<<<END DATA/')
        ->and($call->text('user'))->toMatch('/<<<DATA document-1 [0-9a-f]+>>>\nRefunds\n\nA refund is made within five days\.\n<<<END DATA/')
        ->and($call->text('user'))->toMatch('/<<<DATA document-2 [0-9a-f]+>>>\nTerms\n\nThe terms of the shop\.\n<<<END DATA/');
});

it('asks for the answer in the language of the panel', function (string $locale, string $language): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    config(['admin.ui.available_locales' => ['ru', 'en', 'de', 'zh']]);
    personWhoAsks();
    faqSource();

    askQuestion('how do refunds work', null, ['X-Admin-Locale' => $locale])->assertOk();

    expect($fake->recorded()[0]->text('system'))->toContain('Reply in '.$language.'.');
})->with([['en', 'English'], ['ru', 'Russian'], ['de', 'German'], ['zh', 'Chinese']]);

it('says there is no screen when the person is on none', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    faqSource();

    askQuestion()->assertOk();

    expect($fake->recorded()[0]->text('user'))->toContain('The screen: none.');
});

it('names the person nowhere: no name, no mail, no id, no permission', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    $user = personWhoAsks();
    faqSource();

    askQuestion('how do refunds work', 'r/clients')->assertOk();

    $everything = $fake->recorded()[0]->text();
    expect($everything)->not->toContain((string) $user->getAttribute('name'))
        ->and($everything)->not->toContain((string) $user->getAttribute('email'))
        ->and($everything)->not->toContain('admin-')
        ->and($everything)->not->toContain(Permissions::ASK)
        ->and($everything)->not->toContain(Permissions::VIEW);
});

it('sends at most six excerpts, taken from the sources in turn', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    $many = static fn (string $prefix): array => array_map(
        static fn (int $n): array => ['title' => $prefix.$n, 'text' => 'Text of '.$prefix.$n],
        range(1, 8),
    );
    faqSource($many('A'), 'first');
    Mascot::sources()->add(HelpSource::make('second')->using(static fn (): array => $many('B')));

    askQuestion()->assertOk();

    $user = $fake->recorded()[0]->text('user');
    preg_match_all('/<<<DATA document-\d+ [0-9a-f]+>>>\n(\w+)\n/', $user, $titles);
    expect($titles[1])->toBe(['A1', 'B1', 'A2', 'B2', 'A3', 'B3']);
});
