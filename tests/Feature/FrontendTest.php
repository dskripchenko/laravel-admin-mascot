<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Plugin\FrontendExtensions;
use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Support\Facades\File;

const BOOTSTRAP = '/api/admin/system/bootstrap';

function scriptFile(): string
{
    return public_path('vendor/admin-mascot/mascot.js');
}

function publishScript(): void
{
    File::ensureDirectoryExists(dirname(scriptFile()));
    File::put(scriptFile(), '/* test */');
}

/** @return array<string, mixed> */
function mascotConfig(): array
{
    return test()->getJson(BOOTSTRAP)->assertOk()->json('payload.extensions.mascot') ?? [];
}

function adminSettings(array $values): void
{
    app(SettingsStorage::class)->save('mascot', $values);
}

/** @return list<string> */
function shellScripts(): array
{
    return app(FrontendExtensions::class)->assets('admin')['js'];
}

afterEach(function (): void {
    File::delete(scriptFile());
});

describe('the script', function (): void {
    it('is not offered before it is published', function (): void {
        expect(shellScripts())->toBe([]);
    });

    it('is offered with a version once it is published, also on the sign-in page', function (): void {
        publishScript();

        expect(shellScripts())->toHaveCount(1)
            ->and(shellScripts()[0])->toMatch('~/vendor/admin-mascot/mascot\.js\?v=\d+$~');
    });

    it('is offered to a person who may see the mascot', function (): void {
        publishScript();
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        expect(shellScripts())->toHaveCount(1);
    });

    it('is not offered to a person without the permission', function (): void {
        publishScript();
        $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);

        expect(shellScripts())->toBe([]);
    });

    it('is not offered when the administrator has switched the mascot off', function (): void {
        publishScript();
        adminSettings(['enabled' => false]);

        expect(shellScripts())->toBe([]);
    });

    it('is not offered when the config switches the mascot off, whatever the settings page says', function (): void {
        publishScript();
        config(['admin-mascot.enabled' => false]);
        adminSettings(['enabled' => true]);

        expect(shellScripts())->toBe([])->and(mascotConfig())->toBe(['enabled' => false]);
    });

    it('still offers the loader to a person who has switched it off for themselves', function (): void {
        // The way back is in the mascot's own screen, so the loader comes and the config says enabled=false.
        publishScript();
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        MascotPreference::for($me, 'admin')->fill(['enabled' => false])->save();

        expect(shellScripts())->toHaveCount(1)->and(mascotConfig()['enabled'])->toBeFalse();
    });
});

describe('the config in the bootstrap', function (): void {
    it('gives a guest the administrator\'s values, no project links and no way to write', function (): void {
        $config = mascotConfig();

        expect($config)->toMatchArray([
            'enabled' => true, 'show_on_login' => false, 'quiet' => false, 'paused' => false,
            'hidden_until' => null, 'corner' => 'bottom-right', 'size' => 'm', 'locked' => false, 'api' => null,
            'quiet_forced' => false, 'screen' => 'mascot',
        ])->and($config['menu'])->toBe(['items' => [], 'dropped' => 0])
            ->and($config['phrases'])->toHaveKeys(['en', 'ru'])
            ->and($config['phrases']['en'])->toHaveKey('welcome');
    });

    it('gives a person the path of their own settings', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        expect(mascotConfig()['api'])->toBe('/api/admin/mascot_prefs');
    });

    it('says only "off" to a person without the permission', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);

        expect(mascotConfig())->toBe(['enabled' => false]);
    });

    it('follows the administrator\'s settings page', function (): void {
        adminSettings(['corner' => 'top-left', 'size' => 'l', 'quiet' => true, 'show_on_login' => true, 'sleep_ms' => 60_000]);

        expect(mascotConfig())->toMatchArray(['corner' => 'top-left', 'size' => 'l', 'quiet' => true, 'show_on_login' => true])
            ->and(mascotConfig()['thresholds']['sleep_ms'])->toBe(60_000);
    });

    it('says the quiet mode is the administrator\'s when it is, so that a person cannot lift it', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        adminSettings(['quiet' => true]);
        MascotPreference::for($me, 'admin')->fill(['quiet' => false])->save();

        expect(mascotConfig())->toMatchArray(['quiet' => true, 'quiet_forced' => true]);
    });

    it('puts a person\'s own choices over the administrator\'s', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        adminSettings(['corner' => 'top-left', 'disabled_reactions' => ['success']]);
        MascotPreference::for($me, 'admin')->fill([
            'corner' => 'bottom-left', 'quiet' => true, 'paused' => true,
            'disabled_reactions' => ['error'], 'seen' => ['search'],
        ])->save();

        $config = mascotConfig();

        expect($config)->toMatchArray(['corner' => 'bottom-left', 'quiet' => true, 'paused' => true])
            ->and($config['disabled_reactions'])->toEqualCanonicalizing(['success', 'error'])
            ->and($config['seen'])->toBe(['search']);
    });

    it('takes the seasonal looks away from everybody when the administrator switches them off (SCN-138)', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        adminSettings(['disabled_reactions' => ['seasons']]);
        MascotPreference::for($me, 'admin')->fill(['disabled_reactions' => []])->save();

        expect(mascotConfig()['disabled_reactions'])->toBe(['seasons']);
    });

    it('hands the time of the do not disturb mode over in milliseconds, only while it lasts', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        $until = now()->addHour()->startOfSecond();
        MascotPreference::for($me, 'admin')->fill(['dnd_until' => $until])->save();

        expect(mascotConfig()['hidden_until'])->toBe($until->getTimestamp() * 1000);

        MascotPreference::for($me, 'admin')->fill(['dnd_until' => now()->subMinute()])->save();

        expect(mascotConfig()['hidden_until'])->toBeNull();
    });

    it('ignores personal choices and offers no API while the settings are locked', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        MascotPreference::for($me, 'admin')->fill(['corner' => 'top-left', 'enabled' => false, 'paused' => true])->save();
        adminSettings(['lock_user_prefs' => true]);

        expect(mascotConfig())->toMatchArray(['locked' => true, 'api' => null, 'enabled' => true, 'corner' => 'bottom-right', 'paused' => false]);
    });

    it('reads the per-panel overrides of the config', function (): void {
        config(['admin-mascot.panels.admin' => ['corner' => 'top-right', 'quiet' => true]]);

        expect(mascotConfig())->toMatchArray(['corner' => 'top-right', 'quiet' => true]);
    });

    it('lets a per-panel switch in the config turn the mascot off for good', function (): void {
        config(['admin-mascot.panels.admin' => ['enabled' => false]]);
        adminSettings(['enabled' => true]);

        expect(mascotConfig())->toBe(['enabled' => false]);
    });

    it('keeps the lines about the signals of other packages off unless the config turns them on', function (): void {
        expect(mascotConfig()['signal_phrases'])->toBeFalse();

        config(['admin-mascot.signal_phrases' => true]);
        expect(mascotConfig()['signal_phrases'])->toBeTrue();

        config(['admin-mascot.signal_phrases' => 'yes please', 'admin-mascot.panels.admin' => ['signal_phrases' => false]]);
        expect(mascotConfig()['signal_phrases'])->toBeFalse();
    });

    it('sends the phrases of the signals and lets a person switch the reactions off', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        MascotPreference::for($me, 'admin')->fill(['disabled_reactions' => ['notifications', 'concern']])->save();

        $config = mascotConfig();

        expect($config['phrases']['en'])->toMatchArray(['notification' => 'New notification', 'concern' => 'There is a warning in the top bar'])
            ->and($config['phrases']['ru'])->toHaveKeys(['notification', 'concern'])
            ->and($config['disabled_reactions'])->toBe(['notifications', 'concern']);
    });

    it('keeps the phrases to the configured languages', function (): void {
        config(['admin-mascot.locales' => ['ru']]);

        expect(array_keys(mascotConfig()['phrases']))->toBe(['ru']);
    });
});
