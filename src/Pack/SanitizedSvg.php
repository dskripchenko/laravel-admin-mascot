<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

/**
 * What {@see SvgSanitizer} makes of a source: the cleaned drawing (only when
 * there was nothing to report), the ids it holds and the problems found.
 */
final readonly class SanitizedSvg
{
    /**
     * @param  list<string>  $ids
     * @param  list<string>  $errors
     */
    public function __construct(
        public ?string $svg,
        public array $ids,
        public array $errors,
    ) {}
}
