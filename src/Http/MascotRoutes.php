<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdmin\Panel\PanelRegistry;
use Dskripchenko\LaravelAdmin\Permission\Middleware\AdminAccess;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Support\Facades\Route;

/**
 * A person's own mascot settings are the controller `mascot_prefs` of the panel's API
 * (MascotPlugin::apiControllers()):
 *
 *     GET    /{panel api path}/mascot_prefs/show
 *     PUT    /{panel api path}/mascot_prefs/update
 *     DELETE /{panel api path}/mascot_prefs/reset
 *
 * The routes of the first releases stay as aliases of these three, for scripts that still call them, and are
 * deprecated: they go in the next minor release.
 *
 *     GET|PUT|DELETE /{panel api path}/mascot/me/prefs
 *
 * laravel-api serves `{version}/{controller}/{action}` only, and a URL of that
 * shape would be taken for one of its own: the aliases are routes of their own,
 * with a fourth segment. They run laravel-api's group (session, CSRF, locale,
 * AdminAuth on the panel's guard), then the permission, then the panel API's
 * global middleware ({@see RunPanelApiMiddleware}). The panel is fixed by the
 * route (`adminPanel`), as the core does for its own extra routes.
 *
 * And one route that is not the API's:
 *
 *     GET /{panel api path}/mascot/pack/{id}/{hash}   (a checked pack, open to guests)
 */
final class MascotRoutes
{
    /** The middleware group laravel-api registers for the API routes. */
    public const API_GROUP = 'api-middleware-group';

    /** The request limit of the pack route, as "attempts,minutes". It is counted per address. */
    private const PACK_LIMIT = '120,1';

    /** The key of the mascot's controller in the panel's API. The screen and the settings page of the mascot already hold `mascot`. */
    public const API_KEY = 'mascot_prefs';

    /** The address the browser calls: the actions are `show`, `update` and `reset` under it. */
    public static function apiPath(string $apiPath): string
    {
        $prefix = trim($apiPath, '/');

        return ($prefix === '' ? '' : '/'.$prefix).'/'.self::API_KEY;
    }

    /** The deprecated address of the first releases. */
    public static function path(string $apiPath): string
    {
        $prefix = trim($apiPath, '/');

        return ($prefix === '' ? '' : '/'.$prefix).'/mascot/me/prefs';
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

        $uri = ltrim(self::path($panel->apiPath), '/');
        $middleware = [
            self::API_GROUP,
            AdminAccess::class.':'.Permissions::VIEW,
            RunPanelApiMiddleware::class,
        ];

        // No session, no cookie, no sign-in: the answer is the same for everybody and the browser keeps it.
        Route::get(ltrim(self::packPath($panel->apiPath, '{id}', '{hash}'), '/'), [PackController::class, 'show'])
            ->middleware('throttle:'.self::PACK_LIMIT.',admin-mascot-pack-'.$panel->id)
            ->where('id', '[a-z0-9][a-z0-9-]{1,31}')
            ->where('hash', '[0-9a-f]{12}')
            ->name($panel->id.'.mascot.pack');

        foreach ([
            'show' => 'get',
            'update' => 'put',
            'reset' => 'delete',
        ] as $action => $verb) {
            Route::{$verb}($uri, [MascotController::class, $action])
                ->middleware($middleware)
                ->defaults('adminPanel', $panel->id)
                ->name($panel->id.'.mascot.prefs.'.$action);
        }
    }
}
