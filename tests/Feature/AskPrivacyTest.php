<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\Llm\Facades\Llm;

it('takes no key of a record, a query or an address: the id of a record never gets to the model', function (string $key): void {
    $fake = Llm::fake(['mascot.help' => 'Should never be said.']);
    personWhoAsks();
    faqSource();

    askQuestion('how do refunds work', $key)->assertStatus(422);
    $fake->assertNothingSent();
})->with([
    'a record' => ['r/clients/42'],
    'a form of a record' => ['r/clients/42/edit'],
    'a query' => ['r/clients?name=Ivanov'],
    'a fragment' => ['r/clients#top'],
    'an address' => ['https://evil.test/r/clients'],
    'a way up' => ['../r/clients'],
    'a blank' => ['r/ clients'],
]);

it('sends no name and no mail of the person, and nothing but the question, the screen and the excerpts', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    config(['admin-mascot.help.ask' => true]);
    $this->actingAsAdmin(
        attributes: ['name' => 'Quokka Ivanov', 'email' => 'quokka.ivanov@example.test'],
        permissions: [Permissions::VIEW, Permissions::ASK],
    );
    faqSource();

    askQuestion('how do refunds work', 'r/clients')->assertOk();

    $everything = $fake->recorded()[0]->text();
    expect($everything)->not->toContain('Quokka')->not->toContain('Ivanov')->not->toContain('example.test')
        ->and($fake->recorded()[0]->request->meta->scenario)->toBe('mascot.help');
});

describe('the hint of the screen', function (): void {
    it('is an excerpt only when the person may see its card', function (): void {
        $fake = Llm::fake(['mascot.help' => 'Yes.']);
        personWhoAsks();
        Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'The cards of the clients.')->permission('clients.view'));

        askQuestion('how do I add a client', 'r/clients')->assertOk()->assertExactJson([
            'success' => true,
            'payload' => ['answer' => null, 'reason' => 'no_sources'],
        ]);
        $fake->assertNothingSent();
    });

    it('goes to the model, and to the sources of the card, when the person may see it', function (): void {
        $fake = Llm::fake(['mascot.help' => 'Open the clients.']);
        personWhoAsks(['clients.view']);
        Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'The cards of the clients.')->url('/docs/clients')->permission('clients.view'));

        askQuestion('how do I add a client', 'r/clients')->assertOk()
            ->assertJsonPath('payload.answer', 'Open the clients.')
            ->assertJsonPath('payload.sources', [['title' => 'Clients', 'url' => '/docs/clients']]);
        expect($fake->recorded()[0]->text('user'))->toContain('The cards of the clients.');
    });

    it('is left out when a rule of the code closes it', function (): void {
        $fake = Llm::fake();
        personWhoAsks();
        Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'The cards.')->visible(static fn (): bool => false));

        askQuestion('how do I add a client', 'r/clients')->assertOk()->assertJsonPath('payload.reason', 'no_sources');
        $fake->assertNothingSent();
    });

    it('is the hint of the screen the person is on, and of no other screen', function (): void {
        $fake = Llm::fake();
        personWhoAsks();
        Mascot::hints()->add(MascotHint::make('r/orders', 'Orders', 'The orders.'));

        askQuestion('how do I add a client', 'r/clients')->assertOk()->assertJsonPath('payload.reason', 'no_sources');
        askQuestion('how do I add a client')->assertOk()->assertJsonPath('payload.reason', 'no_sources');
        $fake->assertNothingSent();
    });
});
