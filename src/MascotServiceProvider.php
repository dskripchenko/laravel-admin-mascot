<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot;

use Dskripchenko\LaravelAdmin\Plugin\Concerns\RegistersAdminPlugin;
use Dskripchenko\LaravelAdmin\Plugin\ProvidesFrontend;
use Dskripchenko\LaravelAdminMascot\Menu\MascotMenu;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Support\Preferences;
use Illuminate\Support\ServiceProvider;

/**
 * The package's service provider.
 *
 * - merges config/admin-mascot.php
 * - binds the registry of the project's menu items (the Mascot facade), the
 *   settings of a panel and the writer of personal settings
 * - loads the phrases under the `admin-mascot` namespace and the JSON
 *   translations of the panel's own labels
 * - loads the migration of the personal settings
 * - registers MascotPlugin in config('admin.plugins')
 * - publishes the prebuilt script to public/vendor/admin-mascot, which `admin:publish`
 *   does together with the panel's own files (the core's plugin assets tag)
 */
final class MascotServiceProvider extends ServiceProvider
{
    use RegistersAdminPlugin;

    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/admin-mascot.php', 'admin-mascot');
        $this->app->singleton(MascotMenu::class);
        $this->app->singleton(MascotConfig::class);
        $this->app->singleton(Preferences::class);

        $this->loadTranslationsFrom(__DIR__.'/../resources/lang', 'admin-mascot');
        // Here rather than in boot(): the translator caches a locale's JSON lines on first use.
        $this->loadJsonTranslationsFrom(__DIR__.'/../resources/lang');

        $this->registerAdminPlugin(MascotPlugin::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../database/migrations');

        if ($this->app->runningInConsole()) {
            $this->publishes(
                [__DIR__.'/../public' => public_path('vendor/admin-mascot')],
                ['admin-mascot-assets', 'laravel-assets', ProvidesFrontend::PUBLISH_TAG],
            );
            $this->publishes(
                [__DIR__.'/../config/admin-mascot.php' => config_path('admin-mascot.php')],
                'admin-mascot-config',
            );
            $this->publishes(
                [__DIR__.'/../database/migrations' => database_path('migrations')],
                'admin-mascot-migrations',
            );
        }
    }
}
