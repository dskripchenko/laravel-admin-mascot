<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Facades;

use Dskripchenko\LaravelAdminMascot\Help\HintRegistry;
use Dskripchenko\LaravelAdminMascot\Menu\MascotMenu;
use Illuminate\Support\Facades\Facade;

/**
 * The entry point for a project's code: Mascot::menu()->add(...) and Mascot::hints()->add(...).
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

    /**
     * The hints a project writes for its screens, the "Hint" item of the menu shows them.
     */
    public static function hints(): HintRegistry
    {
        return app(HintRegistry::class);
    }

    protected static function getFacadeAccessor(): string
    {
        return MascotMenu::class;
    }
}
