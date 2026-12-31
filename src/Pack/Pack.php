<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

/**
 * A pack that passed every check: its manifest, its cleaned drawing and its
 * stylesheet, ready to be handed to the browser.
 *
 * @phpstan-type Manifest array<string, mixed>
 */
final readonly class Pack
{
    public const BUILT_IN = 'built-in';

    public const CONFIG = 'config';

    public const COMPOSER = 'composer';

    /**
     * A pack of the renderer `svg` holds the cleaned drawing and the stylesheet and no `data`. A pack of another
     * renderer holds the `data` its adapter checked and made for the browser, and an empty `svg` and `css`.
     *
     * @param  array<string, mixed>  $manifest
     * @param  array<array-key, mixed>|object|null  $data
     */
    public function __construct(
        public string $source,
        public string $directory,
        public array $manifest,
        public string $svg,
        public string $css,
        public array|object|null $data = null,
    ) {}

    /**
     * @param  array{source: string, directory: string, manifest: array<string, mixed>, svg: string, css: string, data?: array<array-key, mixed>|object|null}  $data
     */
    public static function fromArray(array $data): self
    {
        return new self($data['source'], $data['directory'], $data['manifest'], $data['svg'], $data['css'], $data['data'] ?? null);
    }

    /**
     * @return array{source: string, directory: string, manifest: array<string, mixed>, svg: string, css: string, data: array<array-key, mixed>|object|null}
     */
    public function toArray(): array
    {
        return [
            'source' => $this->source,
            'directory' => $this->directory,
            'manifest' => $this->manifest,
            'svg' => $this->svg,
            'css' => $this->css,
            'data' => $this->data,
        ];
    }

    /** The renderer that draws the pack: `svg` or the id of an adapter's renderer. */
    public function renderer(): string
    {
        $renderer = $this->manifest['renderer'] ?? RendererRegistry::BUILT_IN;

        return is_string($renderer) ? $renderer : RendererRegistry::BUILT_IN;
    }

    public function id(): string
    {
        $id = $this->manifest['id'] ?? '';

        return is_string($id) ? $id : '';
    }

    public function version(): string
    {
        $version = $this->manifest['version'] ?? '';

        return is_string($version) ? $version : '';
    }

    /** The name in a language, the English one when the pack has none for it. */
    public function name(string $locale): string
    {
        $names = is_array($this->manifest['name'] ?? null) ? $this->manifest['name'] : [];
        $language = explode('-', str_replace('_', '-', $locale))[0];
        $name = $names[$locale] ?? $names[$language] ?? $names['en'] ?? $this->id();

        return is_string($name) ? $name : $this->id();
    }

    /** A short stamp of the content: the URL of the pack carries it, so that a changed pack is fetched again. */
    public function hash(): string
    {
        $content = $this->data === null ? [$this->manifest, $this->svg, $this->css] : [$this->manifest, $this->svg, $this->css, $this->data];

        return substr(sha1(json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: ''), 0, 12);
    }

    /**
     * What the pack says in its own voice: a set of phrases per language.
     *
     * @return array<string, array<string, string|list<string>>>
     */
    public function phrases(): array
    {
        $phrases = $this->manifest['phrases'] ?? [];
        if (! is_array($phrases)) {
            return [];
        }

        $out = [];
        foreach ($phrases as $locale => $book) {
            if (! is_array($book)) {
                continue;
            }
            foreach ($book as $id => $text) {
                if (is_string($text) || (is_array($text) && array_is_list($text))) {
                    /** @var string|list<string> $text */
                    $out[(string) $locale][(string) $id] = $text;
                }
            }
        }

        return $out;
    }

    /**
     * What the browser fetches: the manifest, and the cleaned drawing and the stylesheet, or for a pack of another
     * renderer the data its adapter made.
     *
     * @return array{manifest: array<string, mixed>, svg?: string, css?: string, data?: array<array-key, mixed>|object}
     */
    public function payload(): array
    {
        if ($this->data !== null) {
            return ['manifest' => $this->manifest, 'data' => $this->data];
        }

        return ['manifest' => $this->manifest, 'svg' => $this->svg, 'css' => $this->css];
    }
}
