<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Panel\PanelRegistry;
use Dskripchenko\LaravelAdmin\Plugin\FrontendExtensions;
use Dskripchenko\LaravelAdmin\Settings\SettingsRegistry;
use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Tests\Fixtures\ClientMascotScreen;
use Dskripchenko\LaravelAdminMascot\Tests\Fixtures\ClientMascotSettings;
use Dskripchenko\LaravelAdminMascot\Tests\Fixtures\ClientUser;
use Illuminate\Support\Facades\File;

function clientPerson(string ...$permissions): ClientUser
{
    ClientUser::$granted = array_values($permissions);
    $user = ClientUser::query()->create(['name' => 'Client', 'email' => 'c-'.uniqid().'@example.test', 'password' => 'secret']);
    test()->actingAs($user, 'client');

    return $user;
}

/**
 * A person of the default panel. Outside a request the core takes the panel from the API version
 * of the request before, which a test must not depend on: the panel is named here.
 */
function adminPerson(string ...$permissions): void
{
    $registry = app(PanelRegistry::class);
    $registry->setCurrent('admin');

    try {
        test()->actingAsAdmin(permissions: array_values($permissions));
    } finally {
        $registry->setCurrent(null);
    }
}

/** @return array<string, mixed> */
function panelMascot(string $panel): array
{
    return test()->getJson('/api/'.$panel.'/system/bootstrap')->assertOk()->json('payload.extensions') ?? [];
}

afterEach(function (): void {
    File::delete(public_path('vendor/admin-mascot/mascot.js'));
});

it('puts the plugin of each panel under its own name', function (): void {
    expect(array_keys(panelMascot('admin')))->toContain('mascot')->not->toContain('mascot-client')
        ->and(array_keys(panelMascot('client')))->toContain('mascot-client')->not->toContain('mascot');
});

it('registers a settings page and a screen for each panel, apart from the other', function (): void {
    $settings = app(SettingsRegistry::class);

    expect($settings->all('admin'))->toHaveKey('mascot')->not->toHaveKey('mascot-client')
        ->and($settings->all('client'))->toHaveKey('mascot-client')->not->toHaveKey('mascot')
        ->and($settings->all('client')['mascot-client'])->toBe(ClientMascotSettings::class)
        ->and(app(MascotConfig::class)->settingsSlug('client'))->toBe('mascot-client')
        ->and(app(MascotConfig::class)->settingsSlug('admin'))->toBe('mascot');

    adminPerson(Permissions::VIEW);
    $this->getJson('/api/admin/mascot/state')->assertOk();
    $this->getJson('/api/admin/mascot-client/state')->assertStatus(404);
});

it('keeps the settings of the two panels apart', function (): void {
    app(SettingsStorage::class)->save('mascot', ['corner' => 'top-left', 'quiet' => true]);
    app(SettingsStorage::class)->save('mascot-client', ['size' => 'l', 'show_on_login' => true]);

    $admin = panelMascot('admin')['mascot'];
    $client = panelMascot('client')['mascot-client'];

    expect($admin)->toMatchArray(['corner' => 'top-left', 'quiet' => true, 'size' => 'm', 'show_on_login' => false])
        ->and($client)->toMatchArray(['corner' => 'bottom-right', 'quiet' => false, 'size' => 'l', 'show_on_login' => true]);
});

it('reads the config of each panel on its own', function (): void {
    config(['admin-mascot.corner' => 'top-right', 'admin-mascot.panels.client' => ['corner' => 'bottom-left', 'quiet' => true]]);

    expect(panelMascot('admin')['mascot'])->toMatchArray(['corner' => 'top-right', 'quiet' => false])
        ->and(panelMascot('client')['mascot-client'])->toMatchArray(['corner' => 'bottom-left', 'quiet' => true]);
});

it('switches the mascot off in one panel and leaves the other as it is', function (): void {
    config(['admin-mascot.panels.client' => ['enabled' => false]]);

    expect(panelMascot('client')['mascot-client'])->toBe(['enabled' => false])
        ->and(panelMascot('admin')['mascot']['enabled'])->toBeTrue();
});

it('gives each panel its own address for the personal settings', function (): void {
    clientPerson(Permissions::VIEW);

    expect(panelMascot('client')['mascot-client']['api'])->toBe('/api/client/mascot_prefs');
});

it('stores a person\'s choices per panel', function (): void {
    $user = clientPerson(Permissions::VIEW);

    $this->putJson('/api/client/mascot_prefs/update', ['corner' => 'top-left'])->assertOk()->assertJsonPath('payload.prefs.corner', 'top-left');

    expect(MascotPreference::existing($user, 'client')?->corner)->toBe('top-left')
        ->and(MascotPreference::existing($user, 'admin'))->toBeNull()
        ->and(panelMascot('client')['mascot-client']['corner'])->toBe('top-left');
});

it('does not let a person of one panel into the API of the other', function (): void {
    clientPerson(Permissions::VIEW);

    $this->getJson('/api/admin/mascot_prefs/show')->assertUnauthorized();
});

it('asks the person\'s own permission in each panel', function (): void {
    clientPerson();

    $this->getJson('/api/client/mascot_prefs/show')->assertForbidden();
    expect(panelMascot('client')['mascot-client'])->toBe(['enabled' => false]);
});

it('tells the script which plugin it is, in the address, only when it is not the default one', function (): void {
    File::ensureDirectoryExists(public_path('vendor/admin-mascot'));
    File::put(public_path('vendor/admin-mascot/mascot.js'), '/* test */');
    $extensions = app(FrontendExtensions::class);
    $registry = app(PanelRegistry::class);

    $registry->setCurrent('admin');
    $admin = $extensions->assets('admin')['js'];
    $registry->setCurrent('client');
    $client = $extensions->assets('client')['js'];

    expect($admin)->toHaveCount(1)->and($admin[0])->not->toContain('plugin=')
        ->and($client)->toHaveCount(1)->and($client[0])->toEndWith('&plugin=mascot-client');
});

it('has a screen in the second panel under its own slug', function (): void {
    clientPerson(Permissions::VIEW);

    expect(ClientMascotScreen::slug())->toBe('mascot-client');
    $this->getJson('/api/client/mascot-client/state')->assertOk()->assertJsonPath('payload.state.corner', 'bottom-right');
    $this->postJson('/api/client/mascot-client/runMethod', [
        'method' => 'save',
        'payload' => ['corner' => 'top-right', 'size' => 'm', 'dnd' => 'off', 'quiet' => false, 'paused' => false, 'enabled' => true],
    ])->assertOk();

    expect(panelMascot('client')['mascot-client']['corner'])->toBe('top-right');
});
