<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests\Fixtures;

use Dskripchenko\LaravelAdminMascot\Screens\MascotScreen;

final class ClientMascotScreen extends MascotScreen
{
    public static function slug(): string
    {
        return 'mascot-client';
    }
}
