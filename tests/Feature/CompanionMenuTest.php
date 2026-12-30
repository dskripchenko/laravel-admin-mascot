<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Menu\MascotItem;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Support\ServiceProvider;

/**
 * A companion package as docs/en/project-menu.md shows it: its provider adds an item to the menu of the mascot in
 * boot(), behind class_exists(), and never requires the mascot.
 *
 * @param  class-string  $mascot  the class the guard asks about, the facade of the mascot in a real package
 */
function companionProvider(string $mascot = Mascot::class): ServiceProvider
{
    return new class(app(), $mascot) extends ServiceProvider
    {
        /** @param  class-string  $mascot */
        public function __construct($app, private readonly string $mascot)
        {
            parent::__construct($app);
        }

        public function boot(): void
        {
            if (! class_exists($this->mascot)) {
                return;
            }

            Mascot::menu()->add(
                MascotItem::make('health.status', ['en' => 'System status', 'ru' => 'Состояние системы'])
                    ->url('/admin/r/system-health-results')
                    ->permission('admin.health.view')
                    ->order(30),
            );
        }
    };
}

/** @return list<string> */
function companionMenuIds(): array
{
    return array_column(
        test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.menu.items'),
        'id',
    );
}

describe('an item from a companion package', function (): void {
    it('reaches a person who holds the permission of the package, with a label in each language', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW, 'admin.health.view']);
        $this->app->register(companionProvider());

        $items = $this->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.menu.items');

        expect($items)->toHaveCount(1)
            ->and($items[0])->toMatchArray(['id' => 'health.status', 'kind' => 'link', 'url' => '/admin/r/system-health-results'])
            ->and($items[0]['label'])->toMatchArray(['en' => 'System status', 'ru' => 'Состояние системы']);
    });

    it('stays away from a person without that permission', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        $this->app->register(companionProvider());

        expect(companionMenuIds())->toBe([]);
    });

    it('shares the menu with the items of the project, in the order of their numbers', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW, 'admin.health.view']);
        Mascot::menu()->add(MascotItem::make('docs', 'Docs')->url('/docs')->order(10), MascotItem::make('late', 'Late')->order(50));
        $this->app->register(companionProvider());

        expect(companionMenuIds())->toBe(['docs', 'health.status', 'late']);
    });

    it('is not added, and nothing fails, when the guard finds no mascot', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW, 'admin.health.view']);

        $this->app->register(companionProvider('Dskripchenko\\NoSuchMascot\\Facades\\Mascot'));

        expect(Mascot::menu()->all())->toBe([])->and(companionMenuIds())->toBe([]);
    });
});
