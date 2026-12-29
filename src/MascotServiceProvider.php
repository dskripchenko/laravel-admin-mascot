<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot;

use Dskripchenko\LaravelAdmin\Plugin\Concerns\RegistersAdminPlugin;
use Dskripchenko\LaravelAdminMascot\Menu\MascotMenu;
use Illuminate\Support\ServiceProvider;

/**
 * The package's service provider.
 *
 * - merges config/admin-mascot.php
 * - binds the registry of the project's menu items (the Mascot facade)
 * - loads the phrases under the `admin-mascot` namespace
 * - registers MascotPlugin in config('admin.plugins')
 * - publishes the prebuilt script to public/vendor/admin-mascot
 */
final class MascotServiceProvider extends ServiceProvider
{
    use RegistersAdminPlugin;

    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/admin-mascot.php', 'admin-mascot');
        $this->app->singleton(MascotMenu::class);
        $this->loadTranslationsFrom(__DIR__.'/../resources/lang', 'admin-mascot');

        $this->registerAdminPlugin(MascotPlugin::class);
    }

    public function boot(): void
    {
        if ($this->app->runningInConsole()) {
            $this->publishes(
                [__DIR__.'/../public' => public_path('vendor/admin-mascot')],
                ['admin-mascot-assets', 'laravel-assets'],
            );
            $this->publishes(
                [__DIR__.'/../config/admin-mascot.php' => config_path('admin-mascot.php')],
                'admin-mascot-config',
            );
        }
    }
}
