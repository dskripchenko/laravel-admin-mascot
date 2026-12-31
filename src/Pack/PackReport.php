<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

/**
 * The outcome of checking a folder: the problems found, and, when there are
 * none, what was read.
 */
final readonly class PackReport
{
    /**
     * @param  list<string>  $errors
     * @param  array<string, mixed>|null  $manifest
     * @param  array<array-key, mixed>|object|null  $data  What an adapter's renderer made for the browser.
     */
    public function __construct(
        public string $directory,
        public array $errors,
        public ?array $manifest,
        public ?string $svg,
        public ?string $css,
        public int $bytes,
        public array|object|null $data = null,
    ) {}

    public function valid(): bool
    {
        return $this->errors === [] && $this->manifest !== null && $this->svg !== null && $this->css !== null;
    }

    public function pack(string $source): ?Pack
    {
        if (! $this->valid() || $this->manifest === null || $this->svg === null || $this->css === null) {
            return null;
        }

        return new Pack($source, $this->directory, $this->manifest, $this->svg, $this->css, $this->data);
    }
}
