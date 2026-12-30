<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Facades;

use Dskripchenko\LaravelAdminMascot\Menu\MascotMenu;
use Illuminate\Support\Facades\Facade;

/**
 * The entry point for a project's code: Mascot::menu()->add(...).
 */
final class Mascot extends Facade
{
    /**
     * The items a project adds to the menu that opens when a person clicks the mascot.
     */
    public static function menu(): MascotMenu
    {
        /** @var MascotMenu */
        return self::getFacadeRoot();
    }

    protected static function getFacadeAccessor(): string
    {
        return MascotMenu::class;
    }
}
