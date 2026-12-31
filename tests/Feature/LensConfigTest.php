<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Permissions;

function lensIsOn(): bool
{
    return test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.lens') === true;
}

function lensSetting(bool $on): void
{
    app(SettingsStorage::class)->save('mascot', ['lens' => $on]);
}

it('is off by default, even for a person who has the right', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::LENS]);

    expect(lensIsOn())->toBeFalse();
});

it('is on for a person who has the right when the administrator has switched it on', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::LENS]);
    lensSetting(true);

    expect(lensIsOn())->toBeTrue();
});

it('takes the switch from the config file when the settings page has not been saved', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::LENS]);
    config(['admin-mascot.lens' => true]);

    expect(lensIsOn())->toBeTrue();

    lensSetting(false);

    expect(lensIsOn())->toBeFalse();
});

it('is off for a person without the right to it', function (array $permissions): void {
    $this->actingAsAdmin(permissions: $permissions);
    lensSetting(true);

    expect(lensIsOn())->toBeFalse();
})->with([
    'only the mascot' => [[Permissions::VIEW]],
    'the right to ask' => [[Permissions::VIEW, Permissions::ASK]],
    'an observer of the whole panel' => [[Permissions::VIEW, 'admin.*.view']],
]);

it('is off for a person who has switched the reaction off, and on again when they switch it back', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::LENS]);
    lensSetting(true);

    $this->putJson('/api/admin/mascot_prefs/update', ['disabled_reactions' => ['lens']])->assertOk();
    expect(lensIsOn())->toBeFalse();

    $this->putJson('/api/admin/mascot_prefs/update', ['disabled_reactions' => []])->assertOk();
    expect(lensIsOn())->toBeTrue();
});

it('is off for everybody when the administrator has switched the reaction off', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::LENS]);
    app(SettingsStorage::class)->save('mascot', ['lens' => true, 'disabled_reactions' => ['lens']]);

    expect(lensIsOn())->toBeFalse();
});

it('ignores the choice of the person when the administrator has locked the personal settings', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::LENS]);
    lensSetting(true);
    $this->putJson('/api/admin/mascot_prefs/update', ['disabled_reactions' => ['lens']])->assertOk();
    expect(lensIsOn())->toBeFalse();

    app(SettingsStorage::class)->save('mascot', ['lens' => true, 'lock_user_prefs' => true]);

    expect(lensIsOn())->toBeTrue();
});

it('is off for a guest, and the page of the sign-in does not tell that the lens exists', function (): void {
    lensSetting(true);
    config(['admin-mascot.show_on_login' => true]);
    app(SettingsStorage::class)->save('mascot', ['lens' => true, 'show_on_login' => true]);

    $response = $this->getJson('/api/admin/system/bootstrap')->assertOk();

    expect($response->json('payload.extensions.mascot.lens'))->not->toBeTrue();
});

it('is saved from the settings page and read back', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::LENS, Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues(['lens' => true])])->assertOk();

    expect($this->getJson('/api/admin/settings_mascot/read')->assertOk()->json('payload.values.lens'))->toBeTrue()
        ->and(lensIsOn())->toBeTrue();
});
