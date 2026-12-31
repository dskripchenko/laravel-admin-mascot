<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Facades;

use Dskripchenko\LaravelAdminMascot\Help\HintRegistry;
use Dskripchenko\LaravelAdminMascot\Help\SourceRegistry;
use Dskripchenko\LaravelAdminMascot\Menu\MascotMenu;
use Illuminate\Support\Facades\Facade;

/**
 * The entry point for a project's code: Mascot::menu()->add(...), Mascot::hints()->add(...) and
 * Mascot::sources()->add(...).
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

    /**
     * The sources of documentation the answers of the language model are made from, in addition to the hint of the
     * screen and the pages of the wiki. Only used where `admin-mascot.help.ask` is on.
     */
    public static function sources(): SourceRegistry
    {
        return app(SourceRegistry::class);
    }

    protected static function getFacadeAccessor(): string
    {
        return MascotMenu::class;
    }
}
