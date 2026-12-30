<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Permissions;

const PREFS = '/api/admin/mascot/me/prefs';

function lockPrefs(bool $locked = true): void
{
    app(SettingsStorage::class)->save('mascot', ['lock_user_prefs' => $locked]);
}

it('answers a guest with 401', function (): void {
    $this->getJson(PREFS)->assertUnauthorized();
    $this->putJson(PREFS, ['quiet' => true])->assertUnauthorized();
    $this->deleteJson(PREFS)->assertUnauthorized();
});

it('refuses a person without the view permission, whatever they send', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);

    $this->getJson(PREFS)->assertForbidden();
    $this->putJson(PREFS, ['quiet' => true])->assertForbidden();
    $this->deleteJson(PREFS)->assertForbidden();
    expect(MascotPreference::query()->count())->toBe(0);
});

it('gives a new person the administrator\'s values', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson(PREFS)->assertOk()->assertJson([
        'success' => true,
        'payload' => ['prefs' => [
            'enabled' => true, 'quiet' => false, 'paused' => false, 'hidden_until' => null,
            'corner' => 'bottom-right', 'size' => 'm', 'disabled_reactions' => [], 'seen' => [], 'locked' => false,
        ]],
    ]);
});

it('saves a change and gives the whole state back', function (): void {
    $admin = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->putJson(PREFS, ['corner' => 'top-left', 'size' => 'l', 'quiet' => true, 'disabled_reactions' => ['success']])
        ->assertOk()
        ->assertJsonPath('payload.prefs.corner', 'top-left')
        ->assertJsonPath('payload.prefs.size', 'l')
        ->assertJsonPath('payload.prefs.quiet', true)
        ->assertJsonPath('payload.prefs.disabled_reactions', ['success']);

    $row = MascotPreference::existing($admin, 'admin');
    expect($row?->corner)->toBe('top-left')->and($row?->panel)->toBe('admin');

    // A later change of one key leaves the others as they are.
    $this->putJson(PREFS, ['paused' => true])->assertOk()->assertJsonPath('payload.prefs.corner', 'top-left');
});

it('hands a cleared choice back to the administrator', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->putJson(PREFS, ['corner' => 'top-left'])->assertOk();
    $this->putJson(PREFS, ['corner' => null])->assertOk()->assertJsonPath('payload.prefs.corner', 'bottom-right');
});

it('refuses what is outside the allowed values', function (array $body): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->putJson(PREFS, $body)->assertStatus(422);
})->with([
    'corner' => [['corner' => 'middle']],
    'size' => [['size' => 'xl']],
    'quiet' => [['quiet' => 'maybe']],
    'reaction' => [['disabled_reactions' => ['dance']]],
    'reactions as a string' => [['disabled_reactions' => 'success']],
    'hint' => [['seen' => ['tour']]],
    'dnd text' => [['dnd_until' => 'tomorrow']],
]);

it('keeps do not disturb inside the allowed range', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $hour = (now()->getTimestamp() + 3600) * 1000;
    $this->putJson(PREFS, ['dnd_until' => $hour])->assertOk()->assertJsonPath('payload.prefs.hidden_until', $hour);

    // Far in the future: cut to two days.
    $far = (now()->getTimestamp() + 90 * 86400) * 1000;
    $until = $this->putJson(PREFS, ['dnd_until' => $far])->assertOk()->json('payload.prefs.hidden_until');
    expect($until)->toBeLessThanOrEqual((now()->getTimestamp() + 172_800) * 1000)->toBeGreaterThan($hour);

    // In the past, or null: no do not disturb.
    $this->putJson(PREFS, ['dnd_until' => (now()->getTimestamp() - 5) * 1000])->assertOk()->assertJsonPath('payload.prefs.hidden_until', null);
    $this->putJson(PREFS, ['dnd_until' => $hour])->assertOk();
    $this->putJson(PREFS, ['dnd_until' => null])->assertOk()->assertJsonPath('payload.prefs.hidden_until', null);
});

it('remembers a seen hint for good', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->putJson(PREFS, ['seen' => ['search']])->assertOk()->assertJsonPath('payload.prefs.seen', ['search']);
    $this->putJson(PREFS, ['seen' => []])->assertOk()->assertJsonPath('payload.prefs.seen', ['search']);
});

it('resets to the administrator\'s values and keeps the seen hints', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->putJson(PREFS, ['corner' => 'top-left', 'size' => 's', 'quiet' => true, 'seen' => ['search']])->assertOk();
    $this->deleteJson(PREFS)->assertOk()
        ->assertJsonPath('payload.prefs.corner', 'bottom-right')
        ->assertJsonPath('payload.prefs.size', 'm')
        ->assertJsonPath('payload.prefs.quiet', false)
        ->assertJsonPath('payload.prefs.seen', ['search']);
});

it('resets cleanly when the person has no row yet', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->deleteJson(PREFS)->assertOk();
    expect(MascotPreference::query()->count())->toBe(0);
});

it('never reaches another person\'s settings', function (): void {
    // A second person already has choices of their own; the signed-in one has none.
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    $other = $me::query()->create(['name' => 'Other', 'email' => 'other-'.uniqid().'@example.com', 'password' => 'secret']);
    $row = MascotPreference::for($other, 'admin');
    $row->fill(['corner' => 'top-left', 'quiet' => true])->save();

    $this->getJson(PREFS)->assertOk()
        ->assertJsonPath('payload.prefs.corner', 'bottom-right')
        ->assertJsonPath('payload.prefs.quiet', false);

    $this->putJson(PREFS, ['size' => 's'])->assertOk();
    $this->deleteJson(PREFS)->assertOk();

    $row->refresh();
    expect($row->corner)->toBe('top-left')
        ->and($row->quiet)->toBeTrue()
        ->and($row->size)->toBeNull();
});

it('takes no writes while the administrator has locked the settings', function (): void {
    $admin = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    $this->putJson(PREFS, ['corner' => 'top-left'])->assertOk();
    lockPrefs();

    $this->putJson(PREFS, ['corner' => 'top-right'])->assertForbidden()->assertJsonPath('payload.errorKey', 'prefs_locked');
    $this->deleteJson(PREFS)->assertForbidden()->assertJsonPath('payload.errorKey', 'prefs_locked');

    // Reading works, and what the person chose before is not applied while the lock holds.
    $this->getJson(PREFS)->assertOk()->assertJsonPath('payload.prefs.locked', true)->assertJsonPath('payload.prefs.corner', 'bottom-right');
    expect(MascotPreference::existing($admin, 'admin')?->corner)->toBe('top-left');
});

it('answers a write in the demo\'s read-only mode with demo_readonly', function (): void {
    config(['admin.demo.enabled' => true, 'admin.demo.readonly' => true]);
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->putJson(PREFS, ['corner' => 'top-left'])->assertForbidden()->assertJsonPath('payload.errorKey', 'demo_readonly');
    $this->deleteJson(PREFS)->assertForbidden()->assertJsonPath('payload.errorKey', 'demo_readonly');
    $this->getJson(PREFS)->assertOk();
});

it('has a request limit of its own', function (): void {
    config(['admin-mascot.throttle' => '2,1']);
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson(PREFS)->assertOk();
    $this->getJson(PREFS)->assertOk();
    $this->getJson(PREFS)->assertStatus(429);
});
