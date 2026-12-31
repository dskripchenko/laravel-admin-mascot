<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Http\MascotRoutes;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Support\Facades\Route;

/*
 * The addresses of the first releases, `mascot/me/prefs`, were aliases of the actions of the controller
 * `mascot_prefs` for the releases 1.2 and 1.3 and are gone (SCN-103).
 */
const GONE_PREFS = '/api/admin/mascot/me/prefs';

it('answers 404 on the addresses of the first releases, for every verb and for everybody', function (string $verb): void {
    $this->json($verb, GONE_PREFS)->assertNotFound();

    $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    $this->json($verb, GONE_PREFS, $verb === 'PUT' ? ['quiet' => true] : [])->assertNotFound();
})->with(['GET', 'PUT', 'DELETE']);

it('has no route of its own for them any more', function (): void {
    $uris = array_map(static fn (Illuminate\Routing\Route $route): string => $route->uri(), Route::getRoutes()->getRoutes());

    expect(array_filter($uris, static fn (string $uri): bool => str_ends_with($uri, 'mascot/me/prefs')))->toBe([])
        ->and(Route::has('admin.mascot.prefs.show'))->toBeFalse();
});

it('keeps the actions of the controller, and the route of the pack', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    $this->getJson('/api/admin/mascot_prefs/show')->assertOk();
    $this->putJson('/api/admin/mascot_prefs/update', ['corner' => 'top-left'])->assertOk()->assertJsonPath('payload.prefs.corner', 'top-left');
    $this->deleteJson('/api/admin/mascot_prefs/reset')->assertOk()->assertJsonPath('payload.prefs.corner', 'bottom-right');
    expect(Route::has('admin.mascot.pack'))->toBeTrue()
        ->and(MascotRoutes::apiPath('/api/admin'))->toBe('/api/admin/mascot_prefs');
});
