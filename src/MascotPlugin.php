<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot;

use Dskripchenko\LaravelAdmin\Admin;
use Dskripchenko\LaravelAdmin\Plugin\AdminPlugin;
use Dskripchenko\LaravelAdmin\Plugin\ProvidesFrontend;
use Dskripchenko\LaravelAdminMascot\Menu\MascotMenu;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

/**
 * The mascot as an admin plugin. It adds no screens and no resources: its whole
 * job is to hand the panel's shell a script and the script its settings.
 */
final class MascotPlugin implements AdminPlugin, ProvidesFrontend
{
    /** The public path the script is published to, relative to public/. */
    private const ASSET_DIR = 'vendor/admin-mascot';

    public function name(): string
    {
        return 'mascot';
    }

    public function version(): string
    {
        return '0.1.0';
    }

    public function register(): void {}

    public function boot(Admin $admin): void {}

    /**
     * @return array{js?: list<string>, css?: list<string>}
     */
    public function frontendAssets(): array
    {
        if (! $this->enabled()) {
            return [];
        }

        $file = public_path(self::ASSET_DIR.'/mascot.js');
        if (! is_file($file)) {
            // Not published yet: the panel works without the mascot.
            return [];
        }

        return ['js' => [asset(self::ASSET_DIR.'/mascot.js').'?v='.filemtime($file)]];
    }

    /**
     * @return array<string, mixed>
     */
    public function frontendConfig(?Request $request = null): array
    {
        if (! $this->enabled()) {
            return [];
        }

        return [
            'corner' => (string) config('admin-mascot.corner', 'bottom-right'),
            'size' => (string) config('admin-mascot.size', 'm'),
            'show_on_login' => (bool) config('admin-mascot.show_on_login', false),
            'quiet' => (bool) config('admin-mascot.quiet', false),
            'thresholds' => (array) config('admin-mascot.thresholds', []),
            'phrases' => $this->phrases(),
            'menu' => $this->menu($request),
        ];
    }

    private function enabled(): bool
    {
        return (bool) config('admin-mascot.enabled', true);
    }

    /**
     * The project's items for the person behind the request. The ceiling of 12
     * keeps the menu small whatever the config says; 0 switches them off.
     *
     * @return array{items: list<array<string, mixed>>, dropped: int}
     */
    private function menu(?Request $request): array
    {
        $max = max(0, min(12, (int) config('admin-mascot.menu.max_items', 6)));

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
     * The phrases of every configured language, flat: `{locale: {key: text}}`.
     * The browser picks by the panel's language, so a switch needs no reload.
     *
     * @return array<string, array<string, string>>
     */
    private function phrases(): array
    {
        $out = [];

        foreach ($this->locales() as $locale) {
            $group = trans('admin-mascot::mascot', [], $locale);
            if (! is_array($group)) {
                continue;
            }
            $out[$locale] = array_filter(Arr::dot($group), 'is_string');
        }

        return $out;
    }
}
