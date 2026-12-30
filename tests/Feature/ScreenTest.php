<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Permissions;

const SCREEN = '/api/admin/mascot';

/** @param array<string, mixed> $state */
function saveScreen(array $state)
{
    return test()->postJson(SCREEN.'/runMethod', ['method' => 'save', 'payload' => $state]);
}

/** @return array<string, mixed> */
function screenForm(array $over = []): array
{
    return [...[
        'enabled' => true, 'quiet' => false, 'paused' => false, 'corner' => 'bottom-right', 'size' => 'm',
        'dnd' => 'off', 'disabled_reactions' => [],
    ], ...$over];
}

it('keeps the screen from a person without the permission', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);

    $this->getJson(SCREEN.'/state')->assertForbidden();
    saveScreen(screenForm())->assertForbidden();
});

it('shows the person\'s own values, the administrator\'s where they have none', function (): void {
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    app(SettingsStorage::class)->save('mascot', ['corner' => 'top-left']);
    MascotPreference::for($me, 'admin')->fill(['size' => 'l', 'quiet' => true])->save();

    $state = $this->getJson(SCREEN.'/state')->assertOk()->json('payload.state');

    expect($state)->toMatchArray([
        'enabled' => true, 'quiet' => true, 'corner' => 'top-left', 'size' => 'l', 'dnd' => 'off', 'locked' => false,
    ]);
});

it('has the fields a person can change, and the reset button', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $meta = $this->getJson(SCREEN.'/state')->assertOk()->json();
    $encoded = json_encode($meta, JSON_THROW_ON_ERROR);

    foreach (['enabled', 'corner', 'size', 'quiet', 'paused', 'dnd', 'disabled_reactions'] as $name) {
        expect($encoded)->toContain('"name":"'.$name.'"');
    }
    // The test id of the button is built from the name, so it is set and does not follow the label.
    expect($encoded)->toContain('"method":"reset"')->toContain('"name":"reset"');
});

it('saves the form', function (): void {
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    saveScreen(screenForm(['corner' => 'top-left', 'size' => 's', 'quiet' => true, 'disabled_reactions' => ['success', 'error']]))
        ->assertOk()
        ->assertJsonPath('payload.refresh', true);

    $row = MascotPreference::existing($me, 'admin');
    expect($row?->corner)->toBe('top-left')
        ->and($row?->size)->toBe('s')
        ->and($row?->quiet)->toBeTrue()
        ->and($row?->disabled_reactions)->toEqualCanonicalizing(['success', 'error']);
});

it('stores nothing for a value the administrator has already chosen', function (): void {
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    saveScreen(screenForm())->assertOk();

    $row = MascotPreference::existing($me, 'admin');
    expect($row?->corner)->toBeNull()->and($row?->size)->toBeNull();
});

it('starts do not disturb for an hour and for the rest of the day, and keeps or ends it', function (): void {
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    saveScreen(screenForm(['dnd' => 'hour']))->assertOk();
    $until = MascotPreference::existing($me, 'admin')?->dnd_until;
    expect($until?->isFuture())->toBeTrue()->and($until?->diffInMinutes(now()))->toBeLessThanOrEqual(60);

    // "keep" leaves it as it is, while the form shows the option only when it is running.
    saveScreen(screenForm(['dnd' => 'keep']))->assertOk();
    expect(MascotPreference::existing($me, 'admin')?->dnd_until?->getTimestamp())->toBe($until?->getTimestamp());

    saveScreen(screenForm(['dnd' => 'off']))->assertOk();
    expect(MascotPreference::existing($me, 'admin')?->dnd_until)->toBeNull();

    saveScreen(screenForm(['dnd' => 'day']))->assertOk();
    expect(MascotPreference::existing($me, 'admin')?->dnd_until?->isFuture())->toBeTrue();
});

it('refuses values outside the allowed ones', function (array $over): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    saveScreen(screenForm($over))->assertStatus(422);
})->with([
    'corner' => [['corner' => 'middle']],
    'size' => [['size' => 'xl']],
    'dnd' => [['dnd' => 'week']],
    'reaction' => [['disabled_reactions' => ['dance']]],
]);

it('resets to the administrator\'s values', function (): void {
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    MascotPreference::for($me, 'admin')->fill(['corner' => 'top-left', 'quiet' => true, 'seen' => ['search']])->save();

    $this->postJson(SCREEN.'/runMethod', ['method' => 'reset'])->assertOk()->assertJsonPath('payload.refresh', true);

    $row = MascotPreference::existing($me, 'admin');
    expect($row?->corner)->toBeNull()->and($row?->quiet)->toBeNull()->and($row?->seen)->toBe(['search']);
});

it('is read-only while the administrator has locked the settings', function (): void {
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    app(SettingsStorage::class)->save('mascot', ['lock_user_prefs' => true]);

    $locked = $this->getJson(SCREEN.'/state')->assertOk()->assertJsonPath('payload.state.locked', true)->json();
    expect(json_encode($locked, JSON_THROW_ON_ERROR))->not->toContain('"method":"reset"')->toContain('"disabled":true');
    saveScreen(screenForm(['corner' => 'top-left']))->assertStatus(422)->assertJsonPath('payload.errorKey', 'action_failed');
    $this->postJson(SCREEN.'/runMethod', ['method' => 'reset'])->assertStatus(422);
    expect(MascotPreference::existing($me, 'admin'))->toBeNull();
});

it('writes nothing in the demo\'s read-only mode, as the API does', function (): void {
    config(['admin.demo.enabled' => true, 'admin.demo.readonly' => true]);
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson(SCREEN.'/state')->assertOk();
    saveScreen(screenForm(['corner' => 'top-left']))->assertStatus(422)->assertJsonPath('payload.errorKey', 'action_failed');
    $this->postJson(SCREEN.'/runMethod', ['method' => 'reset'])->assertStatus(422);
    expect(MascotPreference::existing($me, 'admin'))->toBeNull();
});

it('is in the sidebar for a person who may see the mascot', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    $item = collect($this->getJson('/api/admin/system/menu')->assertOk()->json('payload.items'))->firstWhere('key', 'screen.mascot');

    expect($item)->toMatchArray(['url' => '/screens/mascot', 'icon' => 'smile', 'permissions' => [Permissions::VIEW]]);
});

it('is not in the sidebar of a person without the permission', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);
    $items = $this->getJson('/api/admin/system/menu')->assertOk()->json('payload.items');

    expect(collect($items)->pluck('key')->all())->not->toContain('screen.mascot');
});
