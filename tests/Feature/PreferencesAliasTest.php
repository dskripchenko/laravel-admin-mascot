<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Permissions;

/*
 * The addresses of the first releases, `mascot/me/prefs`, stay as aliases of the actions of the controller
 * `mascot_prefs` for one minor release. They must answer as they always did.
 */
const LEGACY_PREFS = '/api/admin/mascot/me/prefs';

it('still answers on the address of the first releases', function (): void {
    $admin = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson(LEGACY_PREFS)->assertOk()->assertJsonPath('payload.prefs.corner', 'bottom-right');
    $this->putJson(LEGACY_PREFS, ['corner' => 'top-left', 'quiet' => true])
        ->assertOk()
        ->assertJsonPath('payload.prefs.corner', 'top-left');
    expect(MascotPreference::existing($admin, 'admin')?->quiet)->toBeTrue();

    $this->deleteJson(LEGACY_PREFS)->assertOk()->assertJsonPath('payload.prefs.corner', 'bottom-right');
});

it('gives the same answer on the alias and on the action', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    $this->putJson('/api/admin/mascot_prefs/update', ['size' => 'l', 'disabled_reactions' => ['success']])->assertOk();

    expect($this->getJson(LEGACY_PREFS)->json())->toBe($this->getJson('/api/admin/mascot_prefs/show')->json());
});

it('keeps the shape of a validation error on the alias and gives the panel\'s own on the action', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->putJson(LEGACY_PREFS, ['corner' => 'middle'])->assertStatus(422)->assertJsonValidationErrors('corner');
    $this->putJson('/api/admin/mascot_prefs/update', ['corner' => 'middle'])
        ->assertStatus(422)
        ->assertJsonPath('payload.errorKey', 'validation')
        ->assertJsonStructure(['payload' => ['messages' => ['corner']]]);
});

it('keeps the refusals of the alias', function (): void {
    $this->getJson(LEGACY_PREFS)->assertUnauthorized();

    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);
    $this->getJson(LEGACY_PREFS)->assertForbidden();
});

it('refuses a write on the alias in the demo\'s read-only mode and under the administrator\'s lock', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    app(Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage::class)->save('mascot', ['lock_user_prefs' => true]);
    $this->putJson(LEGACY_PREFS, ['corner' => 'top-left'])->assertForbidden()->assertJsonPath('payload.errorKey', 'prefs_locked');

    app(Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage::class)->save('mascot', ['lock_user_prefs' => false]);
    config(['admin.demo.enabled' => true, 'admin.demo.readonly' => true]);
    $this->deleteJson(LEGACY_PREFS)->assertForbidden()->assertJsonPath('payload.errorKey', 'demo_readonly');
});

it('shares the request limit between the alias and the actions', function (): void {
    config(['admin-mascot.throttle' => '2,1']);
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson(LEGACY_PREFS)->assertOk();
    $this->getJson('/api/admin/mascot_prefs/show')->assertOk();
    $this->getJson(LEGACY_PREFS)->assertStatus(429);
});
