<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests\Support;

/**
 * Builds a pack folder in the temp directory for a test and removes them all after it.
 */
final class PackFiles
{
    public const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect class="body" x="16" y="20" width="64" height="64" rx="16"/><g id="eyes"><circle class="eye" cx="38" cy="48" r="6"/><circle class="eye" cx="58" cy="48" r="6"/></g></svg>';

    public const CSS = '.body { fill: var(--mascot-body); } svg[data-state="idle"] .eye { animation: blink 4s infinite; } @keyframes blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(0.1); } }';

    /** @var list<string> */
    private static array $made = [];

    /**
     * @return array<string, mixed>
     */
    public static function manifest(): array
    {
        return [
            'schema' => 1,
            'id' => 'tiny',
            'name' => ['en' => 'Tiny'],
            'version' => '1.0.0',
            'author' => 'Test Author',
            'license' => 'MIT',
            'renderer' => 'svg',
            'files' => ['image' => 'tiny.svg', 'styles' => 'tiny.css'],
            'size' => ['width' => 96, 'height' => 96],
            'states' => ['idle' => []],
        ];
    }

    /**
     * @param  array<string, mixed>  $manifest  Replaces the keys of the valid manifest; a null value removes the key.
     * @param  array<string, string>  $extra  More files of the pack, by name: the files of an adapter's renderer.
     */
    public static function make(array $manifest = [], ?string $svg = null, ?string $css = null, ?string $parent = null, array $extra = []): string
    {
        $directory = ($parent ?? self::temp()).'/'.($manifest['id'] ?? 'tiny');
        mkdir($directory, 0777, true);

        $merged = [...self::manifest(), ...$manifest];
        $merged = array_filter($merged, static fn (mixed $value): bool => $value !== null);
        file_put_contents($directory.'/mascot.json', json_encode($merged, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        file_put_contents($directory.'/tiny.svg', $svg ?? self::SVG);
        file_put_contents($directory.'/tiny.css', $css ?? self::CSS);
        foreach ($extra as $name => $content) {
            file_put_contents($directory.'/'.$name, $content);
        }

        return $directory;
    }

    public static function temp(): string
    {
        $directory = sys_get_temp_dir().'/mascot-pack-'.bin2hex(random_bytes(6));
        mkdir($directory, 0777, true);
        self::$made[] = $directory;

        return $directory;
    }

    public static function clean(): void
    {
        foreach (self::$made as $directory) {
            self::remove($directory);
        }
        self::$made = [];
    }

    private static function remove(string $path): void
    {
        if (is_link($path) || is_file($path)) {
            unlink($path);

            return;
        }
        foreach (scandir($path) ?: [] as $name) {
            if ($name !== '.' && $name !== '..') {
                self::remove($path.'/'.$name);
            }
        }
        rmdir($path);
    }
}
