<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Http\AdminApi;
use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;
use Dskripchenko\LaravelAdminMascot\MascotPlugin;
use Dskripchenko\LaravelAdminMascot\Permissions;

const HELP_HINT = '/api/admin/mascot_help/hint';

function registerClientsHint(): void
{
    Mascot::hints()->add(
        MascotHint::make('r/clients', ['en' => 'Clients', 'ru' => 'Клиенты'], ['en' => 'The cards of the clients.', 'ru' => 'Здесь ведут карточки клиентов.'])
            ->url('/docs/clients')
            ->point('topbar-search')
            ->permission('clients.view'),
    );
}

it('hands the panel the controller of the cards of the help', function (): void {
    $controllers = (new MascotPlugin)->apiControllers();

    expect(array_keys($controllers))->toBe(['mascot_prefs', 'mascot_help', 'mascot_notes'])
        ->and(array_keys($controllers['mascot_help']['actions']))->toBe(['hint', 'ask'])
        ->and($controllers['mascot_help']['actions']['hint']['method'])->toBe(['get'])
        ->and($controllers['mascot_help']['actions']['ask']['method'])->toBe(['post']);
    expect(AdminApi::getPreparedMethods()['controllers'])->toHaveKey('mascot_help');
});

it('answers a guest with 401', function (): void {
    registerClientsHint();

    $this->getJson(HELP_HINT.'?key=r/clients')->assertUnauthorized();
});

it('refuses a person without the permission to see the mascot', function (): void {
    registerClientsHint();
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, 'clients.view']);

    $this->getJson(HELP_HINT.'?key=r/clients')->assertForbidden();
});

it('gives the card of a hint in the language of the request', function (): void {
    registerClientsHint();
    $this->actingAsAdmin(permissions: [Permissions::VIEW, 'clients.view']);

    $this->getJson(HELP_HINT.'?key=r/clients')
        ->assertOk()
        ->assertExactJson(['success' => true, 'payload' => [
            'title' => 'Clients', 'text' => 'The cards of the clients.', 'url' => '/docs/clients', 'point' => 'topbar-search',
        ]]);

    $this->getJson(HELP_HINT.'?key=r/clients', ['X-Admin-Locale' => 'ru'])
        ->assertOk()
        ->assertJsonPath('payload.title', 'Клиенты')
        ->assertJsonPath('payload.text', 'Здесь ведут карточки клиентов.');
});

it('answers the same 404 for a missing hint, a hint without the right and a key that is not a key', function (string $query): void {
    registerClientsHint();
    Mascot::hints()->add(MascotHint::make('r/orders', 'Orders', 'The orders.')->visible(fn (): bool => false));
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $response = $this->getJson(HELP_HINT.$query)->assertNotFound();
    $missing = $this->getJson(HELP_HINT.'?key=r/nothing')->assertNotFound();

    expect($response->json())->toBe($missing->json())
        ->and($response->json('payload.errorKey'))->toBe('not_found');
})->with([
    'no right' => ['?key=r/clients'],
    'closed by a rule' => ['?key=r/orders'],
    'an unknown key' => ['?key=r/unknown'],
    'a key of a record' => ['?key=r/clients/42'],
    'a query inside' => ['?key=r/clients%3Fx%3D1'],
    'no key' => [''],
    'an empty key' => ['?key='],
    'a list as the key' => ['?key[]=r/clients'],
]);

it('asks the rule on every request: the card is not kept', function (): void {
    $open = true;
    Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'The cards.')->visible(function () use (&$open): bool {
        return $open;
    }));
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson(HELP_HINT.'?key=r/clients')->assertOk();
    $open = false;
    $this->getJson(HELP_HINT.'?key=r/clients')->assertNotFound();
});

it('sends the text as it is, markup and all, for the browser to set as text', function (): void {
    Mascot::hints()->add(MascotHint::make('r/clients', '<b>Clients</b>', '<img src=x onerror=alert(1)>'));
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson(HELP_HINT.'?key=r/clients')
        ->assertOk()
        ->assertJsonPath('payload.title', '<b>Clients</b>')
        ->assertJsonPath('payload.text', '<img src=x onerror=alert(1)>');
});

it('keeps to the request limit of the mascot', function (): void {
    config(['admin-mascot.throttle' => '2,1']);
    registerClientsHint();
    $this->actingAsAdmin(permissions: [Permissions::VIEW, 'clients.view']);

    $this->getJson(HELP_HINT.'?key=r/clients')->assertOk();
    $this->getJson(HELP_HINT.'?key=r/clients')->assertOk();
    $this->getJson(HELP_HINT.'?key=r/clients')->assertStatus(429);
});

it('is listed in the OpenAPI document of the panel', function (): void {
    AdminApi::clearCache();
    $spec = json_decode(json_encode(AdminApi::getOpenApiConfig('admin'), JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
    $path = $spec['paths']['/admin/mascot_help/hint'] ?? null;

    expect($path)->toBeArray()->toHaveKey('get')
        ->and($path['get']['security'])->toBe([['AdminSession' => []]])
        ->and(json_encode($path['get']['parameters'] ?? []))->toContain('"key"');
});
