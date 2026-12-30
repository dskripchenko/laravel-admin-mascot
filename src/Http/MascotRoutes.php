<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdmin\Panel\PanelRegistry;
use Dskripchenko\LaravelAdmin\Permission\Middleware\AdminAccess;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Support\Facades\Route;

/**
 * A person's own mascot settings, beside the panel's own API:
 *
 *     GET|PUT|DELETE /{panel api path}/mascot/me/prefs
 *
 * laravel-api serves `{version}/{controller}/{action}` only, and a URL of that
 * shape would be taken for one of its own: these are routes of their own,
 * with a fourth segment. They run laravel-api's group (session, CSRF, locale,
 * AdminAuth on the panel's guard), then the permission, then the panel API's
 * global middleware ({@see RunPanelApiMiddleware}). The panel is fixed by the
 * route (`adminPanel`), as the core does for its own extra routes.
 */
final class MascotRoutes
{
    /** The middleware group laravel-api registers for the API routes. */
    public const API_GROUP = 'api-middleware-group';

    public static function path(string $apiPath): string
    {
        $prefix = trim($apiPath, '/');

        return ($prefix === '' ? '' : '/'.$prefix).'/mascot/me/prefs';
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
