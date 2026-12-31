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
 *
 * `ask` and `lens` are for the features that cost something or may annoy: a question goes to a language model, and
 * the remarks about speed are for the people who care for it.
 */
final class Permissions
{
    public const VIEW = 'admin.mascot.view';

    public const SETTINGS = 'admin.mascot.settings';

    public const SETTINGS_VIEW = 'admin.mascot.settings.view';

    public const SETTINGS_UPDATE = 'admin.mascot.settings.update';

    /** Ask the language model a question about the documentation. Not part of the `admin.*.view` mask: it is given on purpose. */
    public const ASK = 'admin.mascot.ask';

    /** Hear remarks about slow requests. Not part of the `admin.*.view` mask either. */
    public const LENS = 'admin.mascot.lens';
}
