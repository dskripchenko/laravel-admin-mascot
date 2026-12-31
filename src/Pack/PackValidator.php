<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

use JsonException;
use Throwable;

/**
 * Checks a folder as a pack: the files and their sizes, the manifest, the
 * drawing and the stylesheet (PCK-02, PCK-05, PCK-06, PCK-09). The command
 * `mascot:validate` and the server's own loading of a pack run this one check.
 */
final class PackValidator
{
    public const MAX_SVG = 100 * 1024;

    public const MAX_CSS = 50 * 1024;

    public const MAX_PACK = 300 * 1024;

    public const MAX_MANIFEST = 64 * 1024;

    private const MAX_FILES = 64;

    private const MAX_DEPTH = 4;

    public function __construct(
        private readonly ManifestValidator $manifests,
        private readonly SvgSanitizer $svg,
        private readonly CssValidator $css,
        private readonly ?RendererRegistry $renderers = null,
    ) {}

    public function validate(string $directory): PackReport
    {
        $real = realpath($directory);
        if ($real === false || ! is_dir($real)) {
            return new PackReport($directory, ['"'.$directory.'" is not a folder'], null, null, null, 0);
        }

        $inventory = $this->inventory($real);
        $errors = $inventory['errors'];

        $manifest = $this->manifest($real, $errors);
        if ($manifest === null) {
            return new PackReport($real, $errors, null, null, null, $inventory['bytes']);
        }

        $errors = [...$errors, ...array_map(static fn (string $line): string => 'mascot.json: '.$line, $this->manifests->validate($manifest))];

        $files = $manifest['files'] ?? null;
        $adapter = is_string($manifest['renderer'] ?? null) ? $this->renderers?->get($manifest['renderer']) : null;
        $svg = null;
        $css = null;
        $data = null;
        $ids = [];
        if (is_array($files) && $adapter !== null && ! $this->hasFileErrors($errors)) {
            [$data, $errors] = $this->adapterFiles($adapter, $manifest, $real, $files, $errors);
            // The drawing and the stylesheet belong to the renderer `svg`; a pack of another renderer has neither.
            $svg = '';
            $css = '';
        } elseif (is_array($files) && ($manifest['renderer'] ?? null) === RendererRegistry::BUILT_IN && ! $this->hasFileErrors($errors)) {
            $imageName = is_string($files['image'] ?? null) ? $files['image'] : '';
            $stylesName = is_string($files['styles'] ?? null) ? $files['styles'] : '';
            $image = $this->read($real, $imageName, self::MAX_SVG, $errors);
            if ($image !== null) {
                $clean = $this->svg->sanitize($image, $imageName);
                $errors = [...$errors, ...$clean->errors];
                $svg = $clean->svg;
                $ids = $clean->ids;
            }
            $styles = $this->read($real, $stylesName, self::MAX_CSS, $errors);
            if ($styles !== null) {
                $errors = [...$errors, ...$this->css->validate($styles, $stylesName)];
                $css = $styles;
            }
        }

        $group = is_array($manifest['look'] ?? null) ? ($manifest['look']['group'] ?? null) : null;
        if (is_string($group) && $svg !== null && $adapter === null && ! in_array($group, $ids, true)) {
            $errors[] = 'mascot.json: look.group: the drawing has no element with the id "'.$group.'"';
        }

        return new PackReport($real, $errors, $manifest, $errors === [] ? $svg : null, $errors === [] ? $css : null, $inventory['bytes'], $errors === [] ? $data : null);
    }

    /**
     * Reads the files of a pack of an adapter's renderer, lets the renderer look at them and takes its data. A
     * renderer that throws, or says nothing is wrong and gives no data, fails the pack: nothing unchecked reaches the
     * browser.
     *
     * @param  array<string, mixed>  $manifest
     * @param  array<array-key, mixed>  $files
     * @param  list<string>  $errors
     * @return array{0: array<array-key, mixed>|object|null, 1: list<string>}
     */
    private function adapterFiles(PackRenderer $adapter, array $manifest, string $directory, array $files, array $errors): array
    {
        $contents = [];
        foreach (array_keys($adapter->files()) as $key) {
            $name = is_string($files[$key] ?? null) ? $files[$key] : '';
            $content = $this->read($directory, $name, self::MAX_PACK, $errors);
            if ($content !== null) {
                $contents[$key] = $content;
            }
        }
        if (count($contents) !== count($adapter->files())) {
            return [null, $errors];
        }

        try {
            $check = $adapter->check($contents, $manifest);
        } catch (Throwable $e) {
            return [null, [...$errors, 'the renderer "'.$adapter->id().'" failed while checking the pack: '.$e->getMessage()]];
        }
        $errors = [...$errors, ...$check->errors];
        if ($errors === [] && $check->data === null) {
            $errors[] = 'the renderer "'.$adapter->id().'" gave the browser no data';
        }

        return [$check->data, $errors];
    }

    /**
     * A stamp of what the folder holds (names, sizes, times): it changes when a file does.
     */
    public function fingerprint(string $directory): string
    {
        $real = realpath($directory);
        if ($real === false || ! is_dir($real)) {
            return 'missing';
        }
        $parts = [];
        $ignored = [];
        foreach ($this->scan($real, '', 0, $ignored) as $file) {
            $parts[] = $file['path'].':'.$file['size'].':'.$file['time'];
        }

        return md5(implode('|', $parts));
    }

    /**
     * @return array{bytes: int, errors: list<string>}
     */
    private function inventory(string $directory): array
    {
        $errors = [];
        $files = $this->scan($directory, '', 0, $errors);

        $bytes = array_sum(array_column($files, 'size'));
        if (count($files) > self::MAX_FILES) {
            $errors[] = 'the pack has '.count($files).' files, the limit is '.self::MAX_FILES;
        }
        if ($bytes > self::MAX_PACK) {
            $errors[] = 'the pack is '.$this->kilobytes($bytes).', the limit is '.$this->kilobytes(self::MAX_PACK);
        }

        return ['bytes' => $bytes, 'errors' => $errors];
    }

    /**
     * @param  list<string>  $errors
     * @return list<array{path: string, size: int, time: int}>
     */
    private function scan(string $directory, string $prefix, int $depth, array &$errors): array
    {
        $names = scandir($directory);
        if ($names === false) {
            return [];
        }

        $files = [];
        foreach ($names as $name) {
            // Dot files (.DS_Store, .git) are the author's own business and do not travel.
            if (str_starts_with($name, '.')) {
                continue;
            }
            $path = $directory.'/'.$name;
            if (is_link($path)) {
                $errors[] = $prefix.$name.': a symbolic link is not allowed inside a pack';
            } elseif (is_dir($path)) {
                if ($depth >= self::MAX_DEPTH) {
                    $errors[] = $prefix.$name.': folders are nested deeper than '.self::MAX_DEPTH.' levels';
                } else {
                    $files = [...$files, ...$this->scan($path, $prefix.$name.'/', $depth + 1, $errors)];
                }
            } elseif (is_file($path)) {
                $files[] = ['path' => $prefix.$name, 'size' => (int) filesize($path), 'time' => (int) filemtime($path)];
            }
        }

        return $files;
    }

    /**
     * @param  list<string>  $errors
     * @return array<string, mixed>|null
     */
    private function manifest(string $directory, array &$errors): ?array
    {
        $file = $directory.'/mascot.json';
        if (! is_file($file) || is_link($file)) {
            $errors[] = 'mascot.json: the file is not there';

            return null;
        }
        if (filesize($file) > self::MAX_MANIFEST) {
            $errors[] = 'mascot.json: the file is bigger than '.$this->kilobytes(self::MAX_MANIFEST);

            return null;
        }

        try {
            $data = json_decode((string) file_get_contents($file), true, 16, JSON_THROW_ON_ERROR);
        } catch (JsonException $e) {
            $errors[] = 'mascot.json: not valid JSON ('.$e->getMessage().')';

            return null;
        }
        if (! is_array($data) || ($data !== [] && array_is_list($data))) {
            $errors[] = 'mascot.json: the manifest must be a JSON object';

            return null;
        }

        /** @var array<string, mixed> $data */
        return $data;
    }

    /**
     * @param  list<string>  $errors
     */
    private function hasFileErrors(array $errors): bool
    {
        foreach ($errors as $error) {
            if (str_starts_with($error, 'mascot.json: files')) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  list<string>  $errors
     */
    private function read(string $directory, string $relative, int $limit, array &$errors): ?string
    {
        $path = realpath($directory.'/'.$relative);
        if ($path === false || ! is_file($path)) {
            $errors[] = $relative.': the file is not there';

            return null;
        }
        // The names are plain relative paths, but a link could still lead out of the folder.
        if (! str_starts_with($path, $directory.DIRECTORY_SEPARATOR)) {
            $errors[] = $relative.': the file lies outside the pack';

            return null;
        }
        $size = (int) filesize($path);
        if ($size > $limit) {
            $errors[] = $relative.': the file is '.$this->kilobytes($size).', the limit is '.$this->kilobytes($limit);

            return null;
        }
        $content = file_get_contents($path);
        if ($content === false) {
            $errors[] = $relative.': the file cannot be read';

            return null;
        }

        return $content;
    }

    private function kilobytes(int $bytes): string
    {
        return round($bytes / 1024, 1).' KB';
    }
}
