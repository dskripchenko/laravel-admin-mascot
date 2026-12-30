<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot;

/**
 * The permission keys of the package.
 *
 * `view` lets a person see the mascot, keep personal settings and open the
 * "Mascot" screen. The global settings of the panel use the base key
 * `admin.mascot.settings`, from which the core derives `.view` (open the
 * page) and `.update` (save it), the rule it applies to every settings page.
 */
final class Permissions
{
    public const VIEW = 'admin.mascot.view';

    public const SETTINGS = 'admin.mascot.settings';

    public const SETTINGS_VIEW = 'admin.mascot.settings.view';

    public const SETTINGS_UPDATE = 'admin.mascot.settings.update';
}
