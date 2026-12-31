<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot;

use Dskripchenko\LaravelAdmin\Plugin\Concerns\RegistersAdminPlugin;
use Dskripchenko\LaravelAdmin\Plugin\ProvidesFrontend;
use Dskripchenko\LaravelAdminMascot\Console\ValidatePackCommand;
use Dskripchenko\LaravelAdminMascot\Help\Asker;
use Dskripchenko\LaravelAdminMascot\Help\AskLimits;
use Dskripchenko\LaravelAdminMascot\Help\HintRegistry;
use Dskripchenko\LaravelAdminMascot\Help\HintResolver;
use Dskripchenko\LaravelAdminMascot\Help\LlmBridge;
use Dskripchenko\LaravelAdminMascot\Help\ScreenSource;
use Dskripchenko\LaravelAdminMascot\Help\SourceRegistry;
use Dskripchenko\LaravelAdminMascot\Help\WikiHints;
use Dskripchenko\LaravelAdminMascot\Help\WikiSource;
use Dskripchenko\LaravelAdminMascot\Menu\MascotMenu;
use Dskripchenko\LaravelAdminMascot\Notes\NoteBook;
use Dskripchenko\LaravelAdminMascot\Pack\CssValidator;
use Dskripchenko\LaravelAdminMascot\Pack\ManifestValidator;
use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Pack\PackValidator;
use Dskripchenko\LaravelAdminMascot\Pack\RendererRegistry;
use Dskripchenko\LaravelAdminMascot\Pack\SvgSanitizer;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Support\PhraseBook;
use Dskripchenko\LaravelAdminMascot\Support\Preferences;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Support\ServiceProvider;

/**
 * The package's service provider.
 *
 * - merges config/admin-mascot.php
 * - binds the registries of the project's menu items, screen hints, documentation sources and pack renderers (the
 *   Mascot facade), the question to the language model and its limits, the personal notes, the settings of a panel,
 *   the writer of personal settings and the finder and checker of packs
 * - adds the command `mascot:validate`
 * - loads the phrases under the `admin-mascot` namespace and the JSON
 *   translations of the panel's own labels
 * - loads the migrations of the personal settings and of the personal notes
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
        $this->app->singleton(HintRegistry::class);
        $this->app->singleton(WikiHints::class);
        $this->app->singleton(HintResolver::class);
        $this->app->singleton(ScreenSource::class);
        $this->app->singleton(WikiSource::class);
        $this->app->singleton(SourceRegistry::class);
        $this->app->singleton(LlmBridge::class);
        $this->app->singleton(Asker::class);
        $this->app->singleton(AskLimits::class);
        $this->app->singleton(NoteBook::class);
        $this->app->singleton(MascotConfig::class);
        $this->app->singleton(Preferences::class);
        $this->app->singleton(RendererRegistry::class);
        $this->app->singleton(PackValidator::class, static fn (Application $app): PackValidator => new PackValidator(
            new ManifestValidator(PhraseBook::characterIds(), $app->make(RendererRegistry::class)),
            new SvgSanitizer,
            new CssValidator,
            $app->make(RendererRegistry::class),
        ));
        $this->app->singleton(PackRepository::class);

        $this->loadTranslationsFrom(__DIR__.'/../resources/lang', 'admin-mascot');
        // Here rather than in boot(): the translator caches a locale's JSON lines on first use.
        $this->loadJsonTranslationsFrom(__DIR__.'/../resources/lang');

        $this->registerAdminPlugin(MascotPlugin::class);
    }

    public function boot(): void
    {
        $this->loadMigrationsFrom(__DIR__.'/../database/migrations');

        if ($this->app->runningInConsole()) {
            $this->commands([ValidatePackCommand::class]);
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
