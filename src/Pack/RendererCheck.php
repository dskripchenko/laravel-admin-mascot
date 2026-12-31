<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

/**
 * The outcome of a renderer's look at the files of a pack: the problems found or, when there are none, the data the
 * browser module of the renderer is given (it must survive `json_encode` and tell `{}` from `[]` the way the file did,
 * so a decoded object is better kept as an object).
 */
final readonly class RendererCheck
{
    /**
     * @param  list<string>  $errors
     * @param  array<array-key, mixed>|object|null  $data
     */
    public function __construct(
        public array $errors = [],
        public array|object|null $data = null,
    ) {}

    public static function failed(string ...$errors): self
    {
        return new self(array_values($errors));
    }

    /**
     * @param  array<array-key, mixed>|object  $data
     */
    public static function passed(array|object $data): self
    {
        return new self([], $data);
    }
}
