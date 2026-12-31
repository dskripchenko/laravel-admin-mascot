<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

/**
 * Checks the manifest of a pack (`mascot.json`, schema 1) against
 * docs/internal/mascot-pack.md. It reads data only: the files the manifest
 * names are looked at by {@see PackValidator}.
 *
 * Unknown fields are refused everywhere, so a typo is an error and the
 * manifest has no place for anything that could carry code (SAF-04).
 */
final class ManifestValidator
{
    public const SCHEMA = 1;

    /** The vocabulary of states, schema 1 (docs/internal/behaviors.md, section 1). */
    public const STATES = [
        'idle', 'sleep', 'welcome', 'thinking', 'long-wait', 'search', 'shrug', 'success',
        'celebrate', 'error', 'danger', 'privacy', 'blocked', 'lost', 'offline', 'point-at',
    ];

    /** The short poses a pack may draw (CHR-03). */
    public const MOVES = ['yawn', 'stretch', 'squint', 'huff', 'nod'];

    /** The longest pose, in milliseconds. */
    public const MAX_MOVE_MS = 2000;

    /** The seasonal looks a pack may draw, in the order of the year (docs/internal/mascot-pack.md, section 4). */
    public const SEASONS = ['new-year', 'valentines-day', 'defenders-day', 'womens-day', 'programmers-day', 'halloween'];

    private const FIELDS = [
        'schema', 'id', 'name', 'version', 'author', 'license', 'renderer', 'files', 'size',
        'anchor', 'look', 'moves', 'seasons', 'states', 'fallbacks', 'variables', 'phrases',
    ];

    /** The fields that only a renderer which says it can draw them may have in a manifest. */
    private const CAPABILITY_FIELDS = ['look', 'moves', 'seasons', 'variables'];

    /** The shape of a pack id; the URL of a pack and the settings page use it too. */
    public const ID = '/^[a-z0-9][a-z0-9-]{1,31}$/';

    private const LOCALE = '/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/';

    private const SEMVER = '/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/';

    private const LICENSE = '/^[A-Za-z0-9][A-Za-z0-9.+-]*(?: (?:AND|OR|WITH) [A-Za-z0-9][A-Za-z0-9.+-]*)*$/';

    private const FILE = '/^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*)*$/';

    private const ELEMENT_ID = '/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/';

    private const VARIABLE = '/^--mascot-[a-z0-9]+(?:-[a-z0-9]+)*$/';

    /** What the values of the theme variables may be: a colour, a number with a unit, or a keyword. No `url()`. */
    private const VARIABLE_VALUES = [
        '/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/',
        '/^(?:rgb|rgba|hsl|hsla|hwb|oklch|oklab|lab|lch)\(\s*[0-9a-zA-Z.%\s,\/+-]+\)$/',
        '/^[+-]?(?:\d+\.?\d*|\.\d+)(?:px|em|rem|%|s|ms|deg)?$/',
        '/^[a-zA-Z][a-zA-Z-]*$/',
    ];

    /** What replaces a state the pack does not draw, unless the pack says otherwise (section 3 of the format). */
    public const DEFAULT_CHAINS = [
        'long-wait' => ['thinking', 'idle'],
        'shrug' => ['search', 'idle'],
        'celebrate' => ['success', 'idle'],
        'blocked' => ['error', 'idle'],
        'offline' => ['error', 'idle'],
        'lost' => ['shrug', 'search', 'idle'],
    ];

    /**
     * @param  list<string>  $phraseIds  The phrases a pack may replace (I18-04).
     * @param  RendererRegistry|null  $renderers  The renderers that adapter packages installed; none by default.
     */
    public function __construct(
        private readonly array $phraseIds = [],
        private readonly ?RendererRegistry $renderers = null,
    ) {}

    /**
     * @return list<string> One line per problem, each starting with the path of the field.
     */
    public function validate(mixed $manifest): array
    {
        if (! $this->isObject($manifest)) {
            return ['the manifest must be a JSON object'];
        }
        /** @var array<string, mixed> $manifest */
        $errors = [];

        foreach (array_keys($manifest) as $key) {
            if (! in_array((string) $key, self::FIELDS, true)) {
                $errors[] = $key.': unknown field';
            }
        }

        foreach (['schema', 'id', 'name', 'version', 'author', 'license', 'renderer', 'files', 'size', 'states'] as $required) {
            if (! array_key_exists($required, $manifest)) {
                $errors[] = $required.': is required';
            }
        }

        $errors = [
            ...$errors,
            ...$this->schema($manifest),
            ...$this->id($manifest),
            ...$this->name($manifest),
            ...$this->version($manifest),
            ...$this->author($manifest),
            ...$this->license($manifest),
            ...$this->renderer($manifest),
            ...$this->files($manifest),
            ...$this->size($manifest),
            ...$this->anchor($manifest),
            ...$this->look($manifest),
            ...$this->moves($manifest),
            ...$this->seasons($manifest),
            ...$this->capabilities($manifest),
            ...$this->states($manifest),
            ...$this->fallbacks($manifest),
            ...$this->variables($manifest),
            ...$this->phrases($manifest),
        ];

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function schema(array $m): array
    {
        if (! array_key_exists('schema', $m)) {
            return [];
        }
        if (! is_int($m['schema'])) {
            return ['schema: must be an integer'];
        }

        return $m['schema'] === self::SCHEMA
            ? []
            : ['schema: version '.$m['schema'].' is not supported, this release reads schema '.self::SCHEMA];
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function id(array $m): array
    {
        if (! array_key_exists('id', $m)) {
            return [];
        }

        return is_string($m['id']) && preg_match(self::ID, $m['id']) === 1
            ? []
            : ['id: must be 2 to 32 characters of a-z, 0-9 and "-", starting with a letter or a digit'];
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function name(array $m): array
    {
        if (! array_key_exists('name', $m)) {
            return [];
        }
        if (! $this->isObject($m['name']) || $m['name'] === []) {
            return ['name: must be an object with a name per language'];
        }

        $errors = [];
        if (! array_key_exists('en', $m['name'])) {
            $errors[] = 'name.en: is required';
        }
        foreach ($m['name'] as $locale => $text) {
            if (preg_match(self::LOCALE, (string) $locale) !== 1) {
                $errors[] = 'name.'.$locale.': is not a language code';
            } elseif (! $this->text($text, 64)) {
                $errors[] = 'name.'.$locale.': must be a text of 1 to 64 characters';
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function version(array $m): array
    {
        if (! array_key_exists('version', $m)) {
            return [];
        }

        return is_string($m['version']) && preg_match(self::SEMVER, $m['version']) === 1
            ? []
            : ['version: must be a semantic version such as 1.0.0'];
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function author(array $m): array
    {
        if (! array_key_exists('author', $m)) {
            return [];
        }

        return $this->text($m['author'], 100) ? [] : ['author: must be a text of 1 to 100 characters'];
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function license(array $m): array
    {
        if (! array_key_exists('license', $m)) {
            return [];
        }

        return is_string($m['license']) && strlen($m['license']) <= 64 && preg_match(self::LICENSE, $m['license']) === 1
            ? []
            : ['license: must be the SPDX identifier of the licence of the artwork, such as MIT or CC-BY-4.0'];
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function renderer(array $m): array
    {
        if (! array_key_exists('renderer', $m)) {
            return [];
        }
        $id = $m['renderer'];
        if ($id === RendererRegistry::BUILT_IN || (is_string($id) && $this->renderers?->get($id) !== null)) {
            return [];
        }
        $installed = 'installed: '.implode(', ', $this->renderers?->ids() ?? [RendererRegistry::BUILT_IN]);

        return is_string($id)
            ? ['renderer: "'.$id.'" is not installed ('.$installed.')']
            : ['renderer: must be the id of a renderer ('.$installed.')'];
    }

    /**
     * The renderer an adapter installed, when the manifest names one; null for "svg" and for a name nobody installed.
     *
     * @param  array<string, mixed>  $m
     */
    private function adapter(array $m): ?PackRenderer
    {
        $id = $m['renderer'] ?? null;

        return is_string($id) ? $this->renderers?->get($id) : null;
    }

    /**
     * What the renderer can draw has to be said by it: a field of the manifest that needs a capability the renderer
     * did not declare is refused, and the message names the field and the renderer.
     *
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function capabilities(array $m): array
    {
        $adapter = $this->adapter($m);
        if ($adapter === null) {
            return [];
        }

        $errors = [];
        foreach (self::CAPABILITY_FIELDS as $field) {
            if (array_key_exists($field, $m) && ! in_array($field, $adapter->capabilities(), true)) {
                $errors[] = $field.': the renderer "'.$adapter->id().'" does not support '.$field;
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function seasons(array $m): array
    {
        if (! array_key_exists('seasons', $m)) {
            return [];
        }
        $seasons = $m['seasons'];
        if (! is_array($seasons) || ! array_is_list($seasons) || $seasons === [] || count($seasons) > count(self::SEASONS)) {
            return ['seasons: must be a list of the looks the pack draws: '.implode(', ', self::SEASONS)];
        }

        $errors = [];
        foreach ($seasons as $season) {
            if (! is_string($season) || ! in_array($season, self::SEASONS, true)) {
                $errors[] = 'seasons: "'.(is_scalar($season) ? (string) $season : 'value').'" is not a known look, the looks are '.implode(', ', self::SEASONS);
            }
        }
        if (count($seasons) !== count(array_unique(array_map('strval', array_filter($seasons, 'is_scalar'))))) {
            $errors[] = 'seasons: lists a look twice';
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function files(array $m): array
    {
        if (! array_key_exists('files', $m)) {
            return [];
        }
        // The renderer decides what a pack's files are; one nobody installed has no say, and `renderer` already says so.
        $adapter = $this->adapter($m);
        if (($m['renderer'] ?? null) !== RendererRegistry::BUILT_IN && $adapter === null) {
            return [];
        }
        $entries = $adapter !== null ? $adapter->files() : ['image' => 'svg', 'styles' => 'css'];
        if (! $this->isObject($m['files'])) {
            return ['files: must be an object with '.implode(' and ', array_map(static fn (string $key): string => '"'.$key.'"', array_keys($entries)))];
        }

        $errors = [];
        foreach (array_keys($m['files']) as $key) {
            if (! array_key_exists((string) $key, $entries)) {
                $errors[] = 'files.'.$key.': unknown field';
            }
        }
        foreach ($entries as $key => $extension) {
            if (! array_key_exists($key, $m['files'])) {
                $errors[] = 'files.'.$key.': is required';

                continue;
            }
            $path = $m['files'][$key];
            if (! is_string($path) || strlen($path) > 128 || preg_match(self::FILE, $path) !== 1 || ! str_ends_with(strtolower($path), '.'.$extension)) {
                $errors[] = 'files.'.$key.': must be a relative path inside the pack that ends in .'.$extension;
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function size(array $m): array
    {
        if (! array_key_exists('size', $m)) {
            return [];
        }
        if (! $this->isObject($m['size'])) {
            return ['size: must be an object with "width" and "height"'];
        }

        $errors = [];
        foreach (array_keys($m['size']) as $key) {
            if (! in_array((string) $key, ['width', 'height'], true)) {
                $errors[] = 'size.'.$key.': unknown field';
            }
        }
        foreach (['width', 'height'] as $key) {
            $value = $m['size'][$key] ?? null;
            if (! is_int($value) || $value < 16 || $value > 1024) {
                $errors[] = 'size.'.$key.': must be a whole number of pixels from 16 to 1024';
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function anchor(array $m): array
    {
        if (! array_key_exists('anchor', $m)) {
            return [];
        }
        if (! $this->isObject($m['anchor'])) {
            return ['anchor: must be an object with "x" and "y"'];
        }

        $errors = [];
        foreach (array_keys($m['anchor']) as $key) {
            if (! in_array((string) $key, ['x', 'y'], true)) {
                $errors[] = 'anchor.'.$key.': unknown field';
            }
        }
        foreach (['x', 'y'] as $key) {
            $value = $m['anchor'][$key] ?? null;
            if ((! is_int($value) && ! is_float($value)) || $value < 0 || $value > 1) {
                $errors[] = 'anchor.'.$key.': must be a number from 0 to 1';
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function look(array $m): array
    {
        if (! array_key_exists('look', $m)) {
            return [];
        }
        if (! $this->isObject($m['look'])) {
            return ['look: must be an object with "group" and "radius"'];
        }

        $errors = [];
        foreach (array_keys($m['look']) as $key) {
            if (! in_array((string) $key, ['group', 'radius'], true)) {
                $errors[] = 'look.'.$key.': unknown field';
            }
        }
        $group = $m['look']['group'] ?? null;
        if (! is_string($group) || preg_match(self::ELEMENT_ID, $group) !== 1) {
            $errors[] = 'look.group: must be the id of a group in the SVG';
        }
        $radius = $m['look']['radius'] ?? null;
        if ((! is_int($radius) && ! is_float($radius)) || $radius < 0 || $radius > 32) {
            $errors[] = 'look.radius: must be a number of pixels from 0 to 32';
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function moves(array $m): array
    {
        if (! array_key_exists('moves', $m)) {
            return [];
        }
        if (! $this->isObject($m['moves'])) {
            return ['moves: must be an object'];
        }

        $errors = [];
        foreach ($m['moves'] as $name => $move) {
            if (! in_array((string) $name, self::MOVES, true)) {
                $errors[] = 'moves.'.$name.': unknown pose, the poses are '.implode(', ', self::MOVES);

                continue;
            }
            $errors = [...$errors, ...$this->fields('moves.'.$name, $move, ['duration'], ['duration'])];
            $duration = $this->isObject($move) ? ($move['duration'] ?? null) : null;
            if ($duration !== null && (! is_int($duration) || $duration < 1 || $duration > self::MAX_MOVE_MS)) {
                $errors[] = 'moves.'.$name.'.duration: must be whole milliseconds from 1 to '.self::MAX_MOVE_MS;
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function states(array $m): array
    {
        if (! array_key_exists('states', $m)) {
            return [];
        }
        if (! $this->isObject($m['states'])) {
            return ['states: must be an object'];
        }

        $errors = [];
        if (! array_key_exists('idle', $m['states'])) {
            $errors[] = 'states.idle: is required, it is the one state every pack draws';
        }
        foreach ($m['states'] as $name => $state) {
            if (! in_array((string) $name, self::STATES, true)) {
                $errors[] = 'states.'.$name.': unknown state, the states are '.implode(', ', self::STATES);

                continue;
            }
            $errors = [...$errors, ...$this->fields('states.'.$name, $state, ['duration'], [])];
            $duration = $this->isObject($state) ? ($state['duration'] ?? null) : null;
            if ($duration !== null && (! is_int($duration) || $duration < 100 || $duration > 10000)) {
                $errors[] = 'states.'.$name.'.duration: must be whole milliseconds from 100 to 10000';
            }
        }

        return $errors;
    }

    /**
     * The chains of replacement for states the pack does not draw.
     *
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function fallbacks(array $m): array
    {
        if (! array_key_exists('fallbacks', $m)) {
            return [];
        }
        if (! $this->isObject($m['fallbacks'])) {
            return ['fallbacks: must be an object'];
        }

        $drawn = $this->isObject($m['states'] ?? null) ? array_map('strval', array_keys($m['states'])) : [];
        $errors = [];
        $chains = [];

        foreach ($m['fallbacks'] as $name => $chain) {
            $name = (string) $name;
            $path = 'fallbacks.'.$name;
            if (! in_array($name, self::STATES, true)) {
                $errors[] = $path.': unknown state';

                continue;
            }
            if (in_array($name, $drawn, true)) {
                $errors[] = $path.': the pack draws this state, so its chain is never used';
            }
            if (! is_array($chain) || ! array_is_list($chain) || $chain === [] || count($chain) > 8) {
                $errors[] = $path.': must be a list of 1 to 8 states';

                continue;
            }
            $clean = [];
            foreach ($chain as $item) {
                if (! is_string($item) || ! in_array($item, self::STATES, true)) {
                    $errors[] = $path.': "'.(is_scalar($item) ? (string) $item : 'value').'" is not a known state';
                } elseif ($item === $name) {
                    $errors[] = $path.': a state cannot be its own replacement';
                } else {
                    $clean[] = $item;
                }
            }
            if (count($clean) !== count(array_unique($clean))) {
                $errors[] = $path.': lists a state twice';
            }
            $chains[$name] = $clean;
        }

        foreach (array_keys($chains) as $start) {
            if ($this->leadsBack($start, $chains)) {
                $errors[] = 'fallbacks.'.$start.': the chain leads back to this state';
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, list<string>>  $chains
     */
    private function leadsBack(string $start, array $chains): bool
    {
        $seen = [];
        $queue = $chains[$start] ?? [];
        while ($queue !== []) {
            $next = array_shift($queue);
            if ($next === $start) {
                return true;
            }
            if (isset($seen[$next])) {
                continue;
            }
            $seen[$next] = true;
            array_push($queue, ...($chains[$next] ?? []));
        }

        return false;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function variables(array $m): array
    {
        if (! array_key_exists('variables', $m)) {
            return [];
        }
        if (! $this->isObject($m['variables'])) {
            return ['variables: must be an object with "light" and "dark"'];
        }

        $errors = [];
        foreach (array_keys($m['variables']) as $key) {
            if (! in_array((string) $key, ['light', 'dark'], true)) {
                $errors[] = 'variables.'.$key.': unknown field';
            }
        }
        foreach (['light', 'dark'] as $theme) {
            if (! array_key_exists($theme, $m['variables'])) {
                $errors[] = 'variables.'.$theme.': is required when there are variables, so that a change of theme leaves nothing behind';

                continue;
            }
            $set = $m['variables'][$theme];
            if (! $this->isObject($set)) {
                $errors[] = 'variables.'.$theme.': must be an object';

                continue;
            }
            foreach ($set as $name => $value) {
                if (preg_match(self::VARIABLE, (string) $name) !== 1) {
                    $errors[] = 'variables.'.$theme.'.'.$name.': a name must start with --mascot- and use a-z, 0-9 and "-"';
                } elseif (! $this->variableValue($value)) {
                    $errors[] = 'variables.'.$theme.'.'.$name.': must be a colour, a number with a unit or a keyword, with no url()';
                }
            }
        }
        if ($errors === []) {
            $light = array_map('strval', array_keys((array) $m['variables']['light']));
            $dark = array_map('strval', array_keys((array) $m['variables']['dark']));
            foreach (array_diff($light, $dark) as $name) {
                $errors[] = 'variables.dark: has no '.$name.' that light has';
            }
            foreach (array_diff($dark, $light) as $name) {
                $errors[] = 'variables.light: has no '.$name.' that dark has';
            }
        }

        return $errors;
    }

    private function variableValue(mixed $value): bool
    {
        if (! is_string($value) || $value === '' || strlen($value) > 64) {
            return false;
        }
        foreach (self::VARIABLE_VALUES as $pattern) {
            if (preg_match($pattern, $value) === 1) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  array<string, mixed>  $m
     * @return list<string>
     */
    private function phrases(array $m): array
    {
        if (! array_key_exists('phrases', $m)) {
            return [];
        }
        if (! $this->isObject($m['phrases'])) {
            return ['phrases: must be an object with a set of phrases per language'];
        }

        $errors = [];
        foreach ($m['phrases'] as $locale => $book) {
            $path = 'phrases.'.$locale;
            if (preg_match(self::LOCALE, (string) $locale) !== 1) {
                $errors[] = $path.': is not a language code';

                continue;
            }
            if (! $this->isObject($book)) {
                $errors[] = $path.': must be an object';

                continue;
            }
            foreach ($book as $id => $text) {
                $id = (string) $id;
                if (! in_array($id, $this->phraseIds, true)) {
                    $errors[] = $path.'.'.$id.': unknown phrase, a pack may replace '.implode(', ', $this->phraseIds);

                    continue;
                }
                $variants = is_array($text) && array_is_list($text) ? $text : [$text];
                if ($variants === [] || count($variants) > 8) {
                    $errors[] = $path.'.'.$id.': must be a text or a list of 1 to 8 texts';

                    continue;
                }
                foreach ($variants as $variant) {
                    if (! $this->text($variant, 160)) {
                        $errors[] = $path.'.'.$id.': every text must be 1 to 160 characters';
                        break;
                    }
                }
            }
        }

        return $errors;
    }

    /**
     * An object with only the listed fields, the required ones among them.
     *
     * @param  list<string>  $allowed
     * @param  list<string>  $required
     * @return list<string>
     */
    private function fields(string $path, mixed $value, array $allowed, array $required): array
    {
        if (! $this->isObject($value)) {
            return [$path.': must be an object'];
        }

        $errors = [];
        foreach (array_keys($value) as $key) {
            if (! in_array((string) $key, $allowed, true)) {
                $errors[] = $path.'.'.$key.': unknown field';
            }
        }
        foreach ($required as $key) {
            if (! array_key_exists($key, $value)) {
                $errors[] = $path.'.'.$key.': is required';
            }
        }

        return $errors;
    }

    /**
     * @phpstan-assert-if-true array<array-key, mixed> $value
     */
    private function isObject(mixed $value): bool
    {
        return is_array($value) && ($value === [] || ! array_is_list($value));
    }

    private function text(mixed $value, int $max): bool
    {
        return is_string($value)
            && trim($value) !== ''
            && mb_strlen($value) <= $max
            && preg_match('/[\x00-\x1F\x7F]/', $value) !== 1
            && mb_check_encoding($value, 'UTF-8');
    }
}
