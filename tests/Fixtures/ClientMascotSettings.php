<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests\Fixtures;

use Dskripchenko\LaravelAdminMascot\Settings\MascotSettings;

final class ClientMascotSettings extends MascotSettings
{
    public static function slug(): string
    {
        return 'mascot-client';
    }
}
