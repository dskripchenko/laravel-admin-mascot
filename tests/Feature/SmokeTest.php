<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Settings\SettingsRegistry;
use Dskripchenko\LaravelAdminMascot\Settings\MascotSettings;

it('registers the settings page and the plugin', function (): void {
    expect(app(SettingsRegistry::class)->has('mascot'))->toBeTrue()
        ->and(app(SettingsRegistry::class)->all('admin')['mascot'])->toBe(MascotSettings::class);
});
