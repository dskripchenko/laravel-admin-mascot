<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot;

use Composer\InstalledVersions;
use Dskripchenko\LaravelAdmin\Admin;
use Dskripchenko\LaravelAdmin\Menu\MenuNode;
use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdmin\Permission\ItemPermission;
use Dskripchenko\LaravelAdmin\Permission\Middleware\AdminAccess;
use Dskripchenko\LaravelAdmin\Permission\PermissionCheck;
use Dskripchenko\LaravelAdmin\Plugin\AdminPlugin;
use Dskripchenko\LaravelAdmin\Plugin\ProvidesApi;
use Dskripchenko\LaravelAdmin\Plugin\ProvidesFrontend;
use Dskripchenko\LaravelAdmin\Settings\SettingsRegistry;
use Dskripchenko\LaravelAdminMascot\Help\HelpConfig;
use Dskripchenko\LaravelAdminMascot\Http\HelpController;
use Dskripchenko\LaravelAdminMascot\Http\MascotController;
use Dskripchenko\LaravelAdminMascot\Http\MascotRoutes;
use Dskripchenko\LaravelAdminMascot\Http\MascotThrottle;
use Dskripchenko\LaravelAdminMascot\Http\NotesController;
use Dskripchenko\LaravelAdminMascot\Menu\MascotMenu;
use Dskripchenko\LaravelAdminMascot\Notes\NoteBook;
use Dskripchenko\LaravelAdminMascot\Pack\Pack;
use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Pack\RendererRegistry;
use Dskripchenko\LaravelAdminMascot\Screens\MascotScreen;
use Dskripchenko\LaravelAdminMascot\Settings\MascotSettings;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Support\PhraseBook;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * The mascot as an admin plugin. It hands the panel's shell a script and the
 * script its settings, adds the administrator's settings page, a person's own
 * "Mascot" screen and the API behind it (the controllers `mascot_prefs`,
 * `mascot_help` and `mascot_notes`, which the panel's OpenAPI document lists).
 *
 * One plugin serves one panel. A second panel registers a subclass that
 * overrides name(), settingsClass() and screenClass(), so that its settings,
 * its screen and its script config stay apart from the first panel's.
 */
class MascotPlugin implements AdminPlugin, ProvidesApi, ProvidesFrontend
{
    /** The public path the script is published to, relative to public/. */
    private const ASSET_DIR = 'vendor/admin-mascot';

    /** The name the script installs itself under, unless the URL says otherwise. */
    public const DEFAULT_NAME = 'mascot';

    public function name(): string
    {
        return self::DEFAULT_NAME;
    }

    public function version(): string
    {
        return InstalledVersions::getPrettyVersion('dskripchenko/laravel-admin-mascot') ?? 'dev';
    }

    public function register(): void {}

    public function boot(Admin $admin): void
    {
        // Source strings: the core translates them per request.
        $admin->permissions(ItemPermission::group('Mascot')
            ->addPermission(Permissions::VIEW, 'Mascot: see the mascot and keep personal settings')
            ->addPermission(Permissions::ASK, 'Mascot: ask a question about the documentation')
            ->addPermission(Permissions::LENS, 'Mascot: hear remarks about slow requests')
            ->addPermission(Permissions::SETTINGS_VIEW, 'Mascot: open the settings of the panel')
            ->addPermission(Permissions::SETTINGS_UPDATE, 'Mascot: change the settings of the panel'));

        app(SettingsRegistry::class)->add($this->settingsClass(), $admin->registrationPanel());

        $screen = $this->screenClass();
        $admin->screen($screen);
        $admin->menu()->add(
            MenuNode::screen($screen::slug())->icon('smile')->permissions(Permissions::VIEW),
        );

        MascotRoutes::register($admin->registrationPanel());
    }

    /**
     * @return class-string<MascotSettings>
     */
    protected function settingsClass(): string
    {
        return MascotSettings::class;
    }

    /**
     * @return class-string<MascotScreen>
     */
    protected function screenClass(): string
    {
        return MascotScreen::class;
    }

    /**
     * The person's own settings and the cards of the help as controllers of the panel's API. The panel asks while it
     * builds its routes, so nothing here needs a request or the database. The key of the settings is not `mascot`: the
     * screen of the same name holds it.
     *
     * @return array<string, array<string, mixed>>
     */
    public function apiControllers(): array
    {
        return [
            MascotRoutes::API_KEY => [
                'controller' => MascotController::class,
                'middleware' => [AdminAccess::class.':'.Permissions::VIEW, MascotThrottle::class],
                'actions' => [
                    'show' => ['method' => ['get']],
                    'update' => ['method' => ['put']],
                    'reset' => ['method' => ['delete']],
                ],
            ],
            MascotRoutes::HELP_KEY => [
                'controller' => HelpController::class,
                'middleware' => [AdminAccess::class.':'.Permissions::VIEW, MascotThrottle::class],
                'actions' => [
                    'hint' => ['method' => ['get']],
                    'ask' => ['method' => ['post']],
                ],
            ],
            MascotRoutes::NOTES_KEY => [
                'controller' => NotesController::class,
                'middleware' => [AdminAccess::class.':'.Permissions::VIEW, MascotThrottle::class],
                'actions' => [
                    'index' => ['method' => ['get']],
                    'due' => ['method' => ['get']],
                    'store' => ['method' => ['post']],
                    'update' => ['method' => ['put']],
                    'destroy' => ['method' => ['delete']],
                    'claim' => ['method' => ['post']],
                    'snooze' => ['method' => ['post']],
                ],
            ],
        ];
    }

    /**
     * Only a small loader: it decides whether the rest is needed at all. The
     * panel's shell asks without a request, so the person is read from the
     * panel's guard.
     *
     * @return array{js?: list<string>, css?: list<string>}
     */
    public function frontendAssets(): array
    {
        $panel = Panels::current();
        if (! app(MascotConfig::class)->administrator($panel->id)['enabled']) {
            return [];
        }

        $user = $this->user();
        if ($user !== null && ! PermissionCheck::allows(Permissions::VIEW, $user)) {
            return [];
        }

        $file = public_path(self::ASSET_DIR.'/mascot.js');
        if (! is_file($file)) {
            // Not published yet: the panel works without the mascot.
            return [];
        }

        $url = asset(self::ASSET_DIR.'/mascot.js').'?v='.filemtime($file);
        if ($this->name() !== self::DEFAULT_NAME) {
            $url .= '&plugin='.rawurlencode($this->name());
        }

        return ['js' => [$url]];
    }

    /**
     * @return array<string, mixed>
     */
    public function frontendConfig(?Request $request = null): array
    {
        $panel = Panels::current();
        $config = app(MascotConfig::class);

        if (! $config->administrator($panel->id)['enabled']) {
            return ['enabled' => false];
        }

        $user = $this->user();
        if ($user !== null && ! PermissionCheck::allows(Permissions::VIEW, $user)) {
            return ['enabled' => false];
        }

        $effective = $config->effective($panel->id, $user);

        return [
            ...$effective,
            // Nobody to write for, or nothing the server would accept.
            'api' => $user !== null && ! $effective['locked'] ? MascotRoutes::apiPath($panel->apiPath) : null,
            // The person's own screen: the browser links to it and reads the settings again while it is open.
            'screen' => $this->screenClass()::slug(),
            'pack' => $this->pack($panel->id, $panel->apiPath),
            'phrases' => $this->phrases(),
            'menu' => $this->menu($request),
            // The address of the notes and whether a reminder waits; null when the person has no notes (NTE-09).
            'notes' => app(NoteBook::class)->forBrowser($user, $panel->id, $panel->apiPath, $effective['disabled_reactions']),
            'help' => app(HelpConfig::class)->forBrowser(
                $request,
                $user instanceof Authenticatable ? $user : null,
                $panel->apiPath,
                $this->locales(),
            ),
        ];
    }

    /**
     * The pack of the panel: its id alone for the built-in character, which
     * the runtime carries, or the id with where to fetch the rest. A pack that
     * is not there any more (a folder removed, a check failed) gives way to
     * the built-in one.
     *
     * A pack of an adapter's renderer also names where the browser gets the module of that renderer. The address is the
     * page's and not the pack's: the answer for a pack never changes, an adapter's version does.
     *
     * @return array{id: string, version?: string, hash?: string, url?: string, renderer?: array{id: string, module: string}}
     */
    private function pack(string $panel, string $apiPath): array
    {
        $pack = app(PackRepository::class)->get(app(MascotConfig::class)->administrator($panel)['pack']);
        if ($pack === null || $pack->source === Pack::BUILT_IN) {
            return ['id' => PackRepository::BUILT_IN];
        }

        $config = [
            'id' => $pack->id(),
            'version' => $pack->version(),
            'hash' => $pack->hash(),
            'url' => MascotRoutes::packPath($apiPath, $pack->id(), $pack->hash()),
        ];
        if ($pack->renderer() === RendererRegistry::BUILT_IN) {
            return $config;
        }

        $renderers = app(RendererRegistry::class);
        $renderer = $renderers->get($pack->renderer());
        // The adapter was removed after the pack was read: the built-in character stands in.
        if ($renderer === null) {
            return ['id' => PackRepository::BUILT_IN];
        }

        return [...$config, 'renderer' => ['id' => $renderer->id(), 'module' => $renderers->moduleUrl($renderer)]];
    }

    private function user(): ?Model
    {
        try {
            $user = Auth::guard(Panels::currentGuard())->user();
        } catch (\Throwable) {
            return null;
        }

        return $user instanceof Model ? $user : null;
    }

    /**
     * The project's items for the person behind the request. The ceiling of 12
     * keeps the menu small whatever the config says; 0 switches them off.
     *
     * @return array{items: list<array<string, mixed>>, dropped: int}
     */
    private function menu(?Request $request): array
    {
        $configured = config('admin-mascot.menu.max_items', 6);
        $max = max(0, min(12, is_numeric($configured) ? (int) $configured : 6));

        return app(MascotMenu::class)->resolve($request, $this->locales(), $max);
    }

    /**
     * @return list<string>
     */
    private function locales(): array
    {
        return array_values(array_filter(
            (array) config('admin-mascot.locales', ['en']),
            static fn (mixed $locale): bool => is_string($locale) && $locale !== '',
        ));
    }

    /**
     * The phrases of every configured language, flat: `{locale: {key: text or
     * list of variants}}`. The browser picks by the panel's language, so a
     * switch needs no reload.
     *
     * @return array<string, array<string, string|list<string>>>
     */
    private function phrases(): array
    {
        $out = [];

        foreach ($this->locales() as $locale) {
            $group = trans('admin-mascot::mascot', [], $locale);
            if (! is_array($group)) {
                continue;
            }
            $book = PhraseBook::flatten($group);

            // Laravel answers for a language that has no file with the English one. The remarks of the character are
            // only for a language that has them of its own, so that it does not grumble in English in a German
            // panel (CHR-09): the browser takes a book without them for a language without remarks.
            if (! app('translator')->hasForLocale('admin-mascot::mascot.grumble.wait', $locale)) {
                $book = array_filter($book, static fn (string $key): bool => ! str_starts_with($key, 'grumble.'), ARRAY_FILTER_USE_KEY);
            }

            $out[$locale] = $book;
        }

        return $out;
    }
}
