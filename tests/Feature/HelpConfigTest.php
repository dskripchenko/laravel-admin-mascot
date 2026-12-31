<?php

declare(strict_types=1);

use Composer\InstalledVersions;
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Support\Facades\Log;

/** @return array<string, mixed> */
function helpOfPerson(): array
{
    return test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.help');
}

/** @param  array<string, mixed>  $support */
function supportIs(array $support): void
{
    config(['admin-mascot.help.support' => $support]);
}

it('gives a guest nothing, so that the page of the sign-in does not tell which screens have help', function (): void {
    Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'The cards.'));
    supportIs(['type' => 'mail', 'target' => 'support@example.test']);

    $response = $this->getJson('/api/admin/system/bootstrap')->assertOk();

    expect($response->json('payload.extensions.mascot.help'))->toBe([
        'api' => null, 'keys' => [], 'search' => false, 'ask' => false, 'support' => null, 'version' => null,
    ])->and($response->getContent())->not->toContain('r\/clients')->and($response->getContent())->not->toContain('support@example.test');
});

it('tells a person where to ask for a card and which screens have one', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, 'clients.view']);
    Mascot::hints()->add(
        MascotHint::make('r/orders', 'O', 'o'),
        MascotHint::make('r/clients', 'C', 'c')->permission('clients.view'),
        MascotHint::make('r/secret', 'S', 's')->permission('admin.secret'),
        MascotHint::make('dashboard', 'D', 'd')->visible(fn (): bool => false),
    );

    $help = helpOfPerson();

    expect($help['api'])->toBe('/api/admin/mascot_help')
        ->and($help['keys'])->toBe(['r/clients', 'r/orders'])
        ->and($help['search'])->toBeTrue()
        ->and($help['ask'])->toBeFalse()
        ->and($help['support'])->toBeNull()
        ->and($help['version'])->toBeNull();
});

it('tells at most 200 keys', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    foreach (range(1, 250) as $n) {
        Mascot::hints()->add(MascotHint::make(sprintf('r/item-%03d', $n), 'T', 'X'));
    }

    expect(helpOfPerson()['keys'])->toHaveCount(200);
});

it('leaves the search out when the config says so', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    config(['admin-mascot.help.search' => false]);

    expect(helpOfPerson()['search'])->toBeFalse();
});

describe('the support', function (): void {
    it('is a link or a mail address, with the label in every language', function (array $support, string $type, string $target): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        supportIs($support);

        $help = helpOfPerson();

        expect($help['support']['type'])->toBe($type)
            ->and($help['support']['target'])->toBe($target)
            ->and($help['version'])->toBe(InstalledVersions::getPrettyVersion('dskripchenko/laravel-admin'));
    })->with([
        'a link with a placeholder' => [['type' => 'link', 'target' => 'https://support.example.test/new?screen={screen}'], 'link', 'https://support.example.test/new?screen={screen}'],
        'a plain http link' => [['type' => 'link', 'target' => 'http://support.example.test'], 'link', 'http://support.example.test'],
        'a mail address' => [['type' => 'mail', 'target' => 'support@example.test'], 'mail', 'support@example.test'],
        'a mail address with a tag' => [['type' => 'mail', 'target' => 'first.last+tag@sub.example.test'], 'mail', 'first.last+tag@sub.example.test'],
    ]);

    it('takes the label as a map, a text or a translation key', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        supportIs(['type' => 'mail', 'target' => 'support@example.test', 'label' => ['en' => 'Write to us', 'ru' => 'Напишите нам']]);
        expect(helpOfPerson()['support']['label'])->toBe(['en' => 'Write to us', 'ru' => 'Напишите нам']);

        supportIs(['type' => 'mail', 'target' => 'support@example.test', 'label' => 'Ask the desk']);
        expect(helpOfPerson()['support']['label'])->toBe(['en' => 'Ask the desk', 'ru' => 'Ask the desk', 'de' => 'Ask the desk', 'zh' => 'Ask the desk']);

        supportIs(['type' => 'mail', 'target' => 'support@example.test']);
        expect(helpOfPerson()['support']['label'])->toBe([]);
    });

    it('is not offered when it is not set up', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        Log::spy();

        expect(helpOfPerson()['support'])->toBeNull();
        Log::shouldNotHaveReceived('error');
    });

    it('is not offered with a wrong target, and the log says so once', function (array $support): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        Log::spy();
        supportIs($support);

        expect(helpOfPerson()['support'])->toBeNull()->and(helpOfPerson()['version'])->toBeNull();
        // Two page loads, one line.
        Log::shouldHaveReceived('error')->once();
    })->with([
        'a script' => [['type' => 'link', 'target' => 'javascript:alert(1)']],
        'a path of the site' => [['type' => 'link', 'target' => '/support']],
        'a protocol-relative address' => [['type' => 'link', 'target' => '//evil.test/x']],
        'a link without a target' => [['type' => 'link']],
        'not an address' => [['type' => 'mail', 'target' => 'not-an-address']],
        'an address with a query' => [['type' => 'mail', 'target' => 'a?cc=x@example.test']],
        'a list of addresses' => [['type' => 'mail', 'target' => 'a@example.test,b@example.test']],
        'a webhook' => [['type' => 'webhook', 'target' => 'https://hooks.example.test/x']],
    ]);

    it('keeps the panel working when the setting is not even an array', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        config(['admin-mascot.help.support' => 'support@example.test']);

        expect(helpOfPerson()['support'])->toBeNull();
    });
});
