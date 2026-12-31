<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Help\Asker;
use Dskripchenko\LaravelAdminMascot\Help\LlmBridge;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\Llm\Facades\Llm;

/** The call is not taken when the item "Ask" is not offered, and the answer tells nothing of the reason. */
beforeEach(function (): void {
    faqSource();
});

it('answers a guest with 401', function (): void {
    config(['admin-mascot.help.ask' => true]);

    askQuestion()->assertUnauthorized();
});

it('refuses a person who may not see the mascot at all', function (): void {
    config(['admin-mascot.help.ask' => true]);
    $this->actingAsAdmin(permissions: [Permissions::ASK]);

    askQuestion()->assertForbidden();
});

it('offers the question and takes it when the switch, the right and laravel-llm are all there', function (): void {
    $fake = Llm::fake(['mascot.help' => 'Within five days.']);
    personWhoAsks();

    expect(askIsOffered())->toBeTrue();
    askQuestion()->assertOk()->assertJsonPath('payload.answer', 'Within five days.');
    $fake->assertSentCount(1);
});

it('answers the same 404 when the question is switched off, not allowed, or laravel-llm is missing', function (Closure $setUp): void {
    $fake = Llm::fake(['mascot.help' => 'Should never be said.']);
    $setUp();

    expect(askIsOffered())->toBeFalse();
    askQuestion()->assertNotFound()->assertExactJson([
        'success' => false,
        'payload' => ['errorKey' => 'not_found', 'message' => 'Not found'],
    ]);
    $fake->assertNothingSent();
})->with([
    'switched off' => [function (): void {
        config(['admin-mascot.help.ask' => false]);
        test()->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::ASK]);
    }],
    'no right' => [function (): void {
        config(['admin-mascot.help.ask' => true]);
        test()->actingAsAdmin(permissions: [Permissions::VIEW]);
    }],
    'no package' => [function (): void {
        personWhoAsks();
        app()->forgetInstance(Asker::class);
        app()->singleton(LlmBridge::class, static fn (): LlmBridge => new LlmBridge('Dskripchenko\\Llm\\Facades\\NotInstalled'));
    }],
]);

it('does not give the right to ask to an observer of the whole panel', function (): void {
    $fake = Llm::fake();
    config(['admin-mascot.help.ask' => true]);
    $this->actingAsAdmin(permissions: ['admin.*.view']);

    expect(askIsOffered())->toBeFalse();
    askQuestion()->assertNotFound();
    $fake->assertNothingSent();
});

it('takes the switch from the file only, not from the settings page', function (): void {
    config(['admin-mascot.help.ask' => 'yes']);
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::ASK]);

    expect(askIsOffered())->toBeFalse();
    askQuestion()->assertNotFound();
});

it('is listed in the OpenAPI document of the panel', function (): void {
    Dskripchenko\LaravelAdmin\Http\AdminApi::clearCache();
    $spec = json_decode(json_encode(Dskripchenko\LaravelAdmin\Http\AdminApi::getOpenApiConfig('admin'), JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
    $path = $spec['paths']['/admin/mascot_help/ask'] ?? null;

    expect($path)->toBeArray()->toHaveKey('post')
        ->and($path['post']['security'])->toBe([['AdminSession' => []]]);
});
