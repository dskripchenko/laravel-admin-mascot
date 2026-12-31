<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

use Closure;
use Composer\InstalledVersions;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use ReflectionClass;
use Throwable;

/**
 * Finds the packs of a project and keeps the checked ones (PCK-02, PCK-03).
 *
 * Three places are looked at, in this order, and the first pack with an id
 * keeps it: the built-in `ball`, the folders of `config('admin-mascot.packs')`
 * and the packages whose composer.json names packs under
 * `extra.admin-mascot.packs`. A path is one pack (it holds a `mascot.json`) or a
 * folder of packs.
 *
 * Checking is done once per change of the files: the outcome is kept in the
 * cache under a stamp of the folders, so a request pays a few `stat` calls.
 * A pack that fails is left out and logged (when it is checked), and the
 * settings page lists the problems.
 *
 * @phpstan-type Problem array{source: string, directory: string, errors: list<string>}
 * @phpstan-type Snapshot array{packs: array<string, Pack>, problems: list<Problem>}
 */
final class PackRepository
{
    /** The id of the character that ships with the package; every panel can fall back on it. */
    public const BUILT_IN = 'ball';

    private const TTL = 2_592_000;

    /** @var Snapshot|null */
    private ?array $snapshot = null;

    public function __construct(
        private readonly PackValidator $validator,
        private readonly ?string $installed = null,
        private readonly ?RendererRegistry $renderers = null,
    ) {}

    public static function builtInDirectory(): string
    {
        return dirname(__DIR__, 2).'/resources/packs/'.self::BUILT_IN;
    }

    public function get(string $id): ?Pack
    {
        return $this->snapshot()['packs'][$id] ?? null;
    }

    /**
     * @return array<string, Pack> The packs that passed, by id.
     */
    public function all(): array
    {
        return $this->snapshot()['packs'];
    }

    /**
     * @return list<Problem>
     */
    public function problems(): array
    {
        return $this->snapshot()['problems'];
    }

    /** Drops what was read, so that the next call looks at the disk again. */
    public function forget(): void
    {
        $this->snapshot = null;
    }

    /**
     * @return Snapshot
     */
    private function snapshot(): array
    {
        if ($this->snapshot !== null) {
            return $this->snapshot;
        }

        $entries = $this->entries();
        // The renderers installed are part of the stamp: a pack that needs one is valid only while it is there.
        $stamp = md5(serialize([$this->renderers?->stamp(), array_map(
            fn (array $entry): array => [$entry['source'], $entry['directory'], $this->validator->fingerprint($entry['directory'])],
            $entries,
        )]));

        /** @var array{packs: list<array{source: string, directory: string, manifest: array<string, mixed>, svg: string, css: string, data?: array<array-key, mixed>|object|null}>, problems: list<Problem>} $data */
        $data = $this->remember('admin-mascot.packs.'.$stamp, fn (): array => $this->build($entries));

        $packs = [];
        foreach ($data['packs'] as $entry) {
            $pack = Pack::fromArray($entry);
            $packs[$pack->id()] = $pack;
        }

        return $this->snapshot = ['packs' => $packs, 'problems' => $data['problems']];
    }

    /**
     * @param  list<array{source: string, directory: string}>  $entries
     * @return array{packs: list<array{source: string, directory: string, manifest: array<string, mixed>, svg: string, css: string, data?: array<array-key, mixed>|object|null}>, problems: list<Problem>}
     */
    private function build(array $entries): array
    {
        $packs = [];
        $problems = [];
        $taken = [];

        foreach ($entries as $entry) {
            $report = $this->validator->validate($entry['directory']);
            $errors = $report->errors;
            $pack = $report->pack($entry['source']);

            if ($pack !== null) {
                $id = $pack->id();
                if ($id === self::BUILT_IN && $entry['source'] !== Pack::BUILT_IN) {
                    $errors[] = 'mascot.json: id: "'.self::BUILT_IN.'" belongs to the pack that ships with the package';
                } elseif (isset($taken[$id])) {
                    $errors[] = 'mascot.json: id: "'.$id.'" is already used by the pack in '.$taken[$id];
                } else {
                    $taken[$id] = $entry['directory'];
                    $packs[] = $pack->toArray();

                    continue;
                }
            }

            $problems[] = ['source' => $entry['source'], 'directory' => $entry['directory'], 'errors' => $errors];
            $this->log($entry['directory'], $errors);
        }

        return ['packs' => $packs, 'problems' => $problems];
    }

    /**
     * @param  list<string>  $errors
     */
    private function log(string $directory, array $errors): void
    {
        try {
            Log::warning('The mascot pack in '.$directory.' is not loaded: '.implode('; ', array_slice($errors, 0, 5)), ['errors' => $errors]);
        } catch (Throwable) {
            // A log that cannot be written must not take the panel down.
        }
    }

    /**
     * @return list<array{source: string, directory: string}>
     */
    private function entries(): array
    {
        $entries = [['source' => Pack::BUILT_IN, 'directory' => self::builtInDirectory()]];

        $configured = config('admin-mascot.packs', []);
        $paths = is_array($configured) ? $configured : [];
        foreach ($paths as $path) {
            if (is_string($path) && $path !== '') {
                foreach ($this->expand($this->absolute($path)) as $directory) {
                    $entries[] = ['source' => Pack::CONFIG, 'directory' => $directory];
                }
            }
        }

        foreach ($this->composerPaths() as $path) {
            foreach ($this->expand($path) as $directory) {
                $entries[] = ['source' => Pack::COMPOSER, 'directory' => $directory];
            }
        }

        return $entries;
    }

    private function absolute(string $path): string
    {
        return str_starts_with($path, '/') || preg_match('/^[A-Za-z]:[\\\\\/]/', $path) === 1 ? $path : base_path($path);
    }

    /**
     * A folder that holds `mascot.json` is a pack; otherwise its sub-folders that do are. A path with neither is
     * returned as it is, so that checking it says what is missing.
     *
     * @return list<string>
     */
    private function expand(string $path): array
    {
        if (is_file($path.'/mascot.json') || ! is_dir($path)) {
            return [$path];
        }

        $found = [];
        $names = scandir($path) ?: [];
        foreach ($names as $name) {
            if (! str_starts_with($name, '.') && is_file($path.'/'.$name.'/mascot.json')) {
                $found[] = $path.'/'.$name;
            }
        }

        return $found === [] ? [$path] : $found;
    }

    /**
     * The folders the installed packages name under `extra.admin-mascot.packs`.
     *
     * @return list<string>
     */
    private function composerPaths(): array
    {
        $file = $this->installed ?? $this->installedJson();
        if ($file === null || ! is_file($file)) {
            return [];
        }

        /** @var list<string> $paths */
        $paths = $this->remember(
            'admin-mascot.composer.'.md5($file.filemtime($file).'-'.filesize($file)),
            fn (): array => $this->readInstalled($file),
        );

        return $paths;
    }

    private function installedJson(): ?string
    {
        $file = (new ReflectionClass(InstalledVersions::class))->getFileName();

        return $file === false ? null : dirname($file).'/installed.json';
    }

    /**
     * @return list<string>
     */
    private function readInstalled(string $file): array
    {
        $data = json_decode((string) file_get_contents($file), true);
        $packages = is_array($data) && isset($data['packages']) && is_array($data['packages']) ? $data['packages'] : $data;
        if (! is_array($packages)) {
            return [];
        }

        $out = [];
        foreach ($packages as $package) {
            if (! is_array($package) || ! is_array($package['extra'] ?? null) || ! is_array($package['extra']['admin-mascot'] ?? null)) {
                continue;
            }
            $paths = $package['extra']['admin-mascot']['packs'] ?? null;
            $install = $package['install-path'] ?? null;
            if (! is_array($paths) || ! is_string($install)) {
                continue;
            }
            $root = realpath(dirname($file).'/'.$install);
            if ($root === false) {
                continue;
            }
            foreach ($paths as $path) {
                $full = is_string($path) ? realpath($root.'/'.$path) : false;
                // A marker may name folders of its own package only.
                if ($full !== false && ($full === $root || str_starts_with($full, $root.DIRECTORY_SEPARATOR))) {
                    $out[] = $full;
                }
            }
        }

        return $out;
    }

    /**
     * @template T
     *
     * @param  Closure(): T  $compute
     * @return T
     */
    private function remember(string $key, Closure $compute): mixed
    {
        try {
            return Cache::remember($key, self::TTL, $compute);
        } catch (Throwable) {
            // The cache is a speed-up; without it the folders are read every time.
            return $compute();
        }
    }
}
