<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests\Support;

use Closure;
use Dskripchenko\LaravelAdminMascot\Pack\PackRenderer;
use Dskripchenko\LaravelAdminMascot\Pack\RendererCheck;

/**
 * A renderer of an adapter package for the tests: the package ships none, so the host is tried with this double
 * (ADR-009). Its pack has one file, `scene`, a JSON file; what it finds in it is the data the browser module gets.
 */
final class StubRenderer implements PackRenderer
{
    /**
     * @param  list<string>  $capabilities
     * @param  array<string, string>  $files
     * @param  (Closure(array<string, string>, array<string, mixed>): RendererCheck)|null  $checker
     */
    public function __construct(
        private readonly string $id = 'stub',
        private readonly string $version = '1.0.0',
        private readonly string $module = '/vendor/stub/stub.js',
        private readonly array $capabilities = [],
        private readonly array $files = ['scene' => 'json'],
        private readonly ?Closure $checker = null,
    ) {}

    public function id(): string
    {
        return $this->id;
    }

    public function version(): string
    {
        return $this->version;
    }

    public function module(): string
    {
        return $this->module;
    }

    public function capabilities(): array
    {
        return $this->capabilities;
    }

    public function files(): array
    {
        return $this->files;
    }

    public function check(array $files, array $manifest): RendererCheck
    {
        if ($this->checker !== null) {
            return ($this->checker)($files, $manifest);
        }

        $scene = json_decode($files['scene'] ?? '', false);
        if (! is_object($scene)) {
            return RendererCheck::failed('scene.json: the scene is not a JSON object');
        }

        return RendererCheck::passed(['scene' => $scene]);
    }
}
