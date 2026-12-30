<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests\Fixtures;

use Dskripchenko\LaravelAdminMascot\MascotPlugin;

/**
 * What a project writes to put the mascot into a second panel: a name, a settings page and a
 * screen of its own.
 */
final class ClientMascotPlugin extends MascotPlugin
{
    public function name(): string
    {
        return 'mascot-client';
    }

    protected function settingsClass(): string
    {
        return ClientMascotSettings::class;
    }

    protected function screenClass(): string
    {
        return ClientMascotScreen::class;
    }
}
