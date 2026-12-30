<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Audit\AuditLog;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;

/** @return array<string, mixed> */
function settingsValues(array $over = []): array
{
    return [...[
        'enabled' => true,
        'show_on_login' => false,
        'corner' => 'bottom-right',
        'size' => 'm',
        'personality' => 'lively',
        'personality_max' => 'lively',
        'quiet' => false,
        'lock_user_prefs' => false,
        'thinking_ms' => 1200,
        'long_wait_ms' => 8000,
        'sleep_ms' => 300000,
        'disabled_reactions' => [],
    ], ...$over];
}

it('describes the page by its fields', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);

    $response = $this->getJson('/api/admin/settings_mascot/meta')->assertOk();

    expect(collect($response->json('payload.fields'))->pluck('name')->all())->toBe([
        'enabled', 'show_on_login', 'corner', 'size', 'personality', 'personality_max', 'quiet', 'lock_user_prefs',
        'thinking_ms', 'long_wait_ms', 'sleep_ms', 'disabled_reactions',
    ])->and($response->json('payload.permissions'))->toBe([
        'view' => Permissions::SETTINGS_VIEW,
        'update' => Permissions::SETTINGS_UPDATE,
    ]);
});

it('keeps the page from a person who only sees the mascot', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson('/api/admin/settings_mascot/read')->assertForbidden();
    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues()])->assertForbidden();
});

it('lets a person with the view permission read but not save', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);

    $this->getJson('/api/admin/settings_mascot/read')->assertOk();
    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues()])->assertForbidden();
});

it('saves the values and shows them back', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues([
        'corner' => 'top-left',
        'size' => 'l',
        'thinking_ms' => 3000,
        'disabled_reactions' => ['error', 'success'],
    ])])->assertOk();

    $read = $this->getJson('/api/admin/settings_mascot/read')->assertOk();

    expect($read->json('payload.values.corner'))->toBe('top-left')
        ->and($read->json('payload.values.thinking_ms'))->toBe(3000)
        ->and($read->json('payload.values.disabled_reactions'))->toBe(['error', 'success']);

    $admin = app(MascotConfig::class)->administrator('admin');
    expect($admin['corner'])->toBe('top-left')
        ->and($admin['size'])->toBe('l')
        ->and($admin['thresholds']['thinking_ms'])->toBe(3000)
        ->and($admin['disabled_reactions'])->toBe(['success', 'error']);
});

it('refuses values outside the allowed ones', function (array $over): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues($over)])
        ->assertStatus(422);
})->with([
    'corner' => [['corner' => 'middle']],
    'size' => [['size' => 'xl']],
    'threshold too low' => [['thinking_ms' => 5]],
    'threshold too high' => [['sleep_ms' => 999_999_999]],
    'unknown reaction' => [['disabled_reactions' => ['dance']]],
]);

it('does not store keys the page does not have', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues(['stray' => 'x'])])->assertOk();

    expect(DB::table('admin_settings')->where('group', 'mascot')->where('key', 'stray')->exists())->toBeFalse();
});

it('writes who changed what into the audit log', function (): void {
    $admin = $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues(['quiet' => true, 'size' => 's'])])->assertOk();

    $entry = AuditLog::query()->where('event', 'mascot.settings.updated')->sole();

    expect((string) $entry->actor_id)->toBe((string) $admin->getKey())
        ->and($entry->changes['panel'])->toBe('admin')
        // PostgreSQL's jsonb does not keep the order of the keys.
        ->and($entry->changes['before'])->toEqual(['quiet' => false, 'size' => 'm'])
        ->and($entry->changes['after'])->toEqual(['quiet' => true, 'size' => 's'])
        ->and($entry->url)->toContain('settings_mascot/update');
});

it('writes nothing to the audit log when nothing changed or the audit is off', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues()])->assertOk();
    expect(AuditLog::query()->where('event', 'mascot.settings.updated')->count())->toBe(0);

    config(['admin.audit.enabled' => false]);
    $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues(['size' => 'l'])])->assertOk();
    expect(AuditLog::query()->where('event', 'mascot.settings.updated')->count())->toBe(0);
});
