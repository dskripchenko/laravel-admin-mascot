<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdmin\Panel\PanelRegistry;
use Illuminate\Support\Facades\Route;

/**
 * A person's own mascot settings are the controller `mascot_prefs` of the panel's API
 * (MascotPlugin::apiControllers()):
 *
 *     GET    /{panel api path}/mascot_prefs/show
 *     PUT    /{panel api path}/mascot_prefs/update
 *     DELETE /{panel api path}/mascot_prefs/reset
 *
 * The card of the help of a screen is the controller `mascot_help`:
 *
 *     GET    /{panel api path}/mascot_help/hint?key=r/clients
 *     POST   /{panel api path}/mascot_help/ask   (a question to the language model, see HelpController::ask())
 *
 * The personal notes are the controller `mascot_notes` (see NotesController):
 *
 *     GET    /{panel api path}/mascot_notes/index, due
 *     POST   /{panel api path}/mascot_notes/store, claim, snooze
 *     PUT    /{panel api path}/mascot_notes/update
 *     DELETE /{panel api path}/mascot_notes/destroy
 *
 * And one route that is not the API's, because it is open to guests:
 *
 *     GET /{panel api path}/mascot/pack/{id}/{hash}   (a checked pack)
 */
final class MascotRoutes
{
    /** The request limit of the pack route, as "attempts,minutes". It is counted per address. */
    private const PACK_LIMIT = '120,1';

    /** The key of the mascot's controller in the panel's API. The screen and the settings page of the mascot already hold `mascot`. */
    public const API_KEY = 'mascot_prefs';

    /** The key of the controller that gives the cards of the help. */
    public const HELP_KEY = 'mascot_help';

    /** The key of the controller of the personal notes. */
    public const NOTES_KEY = 'mascot_notes';

    /** The address the browser calls: the actions are `show`, `update` and `reset` under it. */
    public static function apiPath(string $apiPath): string
    {
        return self::controllerPath($apiPath, self::API_KEY);
    }

    /** The address the browser asks for a card: the action is `hint` under it. */
    public static function helpPath(string $apiPath): string
    {
        return self::controllerPath($apiPath, self::HELP_KEY);
    }

    /** The address the browser calls for the notes: the actions are `index`, `due`, `store` and the rest under it. */
    public static function notesPath(string $apiPath): string
    {
        return self::controllerPath($apiPath, self::NOTES_KEY);
    }

    public static function packPath(string $apiPath, string $id, string $hash): string
    {
        $prefix = trim($apiPath, '/');

        return ($prefix === '' ? '' : '/'.$prefix).'/mascot/pack/'.$id.'/'.$hash;
    }

    public static function register(string $panelId): void
    {
        $app = app();
        // Called once per application, from the plugin's boot().
        if ($app->routesAreCached()) {
            return;
        }
        $panel = $app->make(PanelRegistry::class)->get($panelId);
        if ($panel === null) {
            return;
        }

        // No session, no cookie, no sign-in: the answer is the same for everybody and the browser keeps it.
        Route::get(ltrim(self::packPath($panel->apiPath, '{id}', '{hash}'), '/'), [PackController::class, 'show'])
            ->middleware('throttle:'.self::PACK_LIMIT.',admin-mascot-pack-'.$panel->id)
            ->where('id', '[a-z0-9][a-z0-9-]{1,31}')
            ->where('hash', '[0-9a-f]{12}')
            ->name($panel->id.'.mascot.pack');
    }

    private static function controllerPath(string $apiPath, string $key): string
    {
        $prefix = trim($apiPath, '/');

        return ($prefix === '' ? '' : '/'.$prefix).'/'.$key;
    }
}
