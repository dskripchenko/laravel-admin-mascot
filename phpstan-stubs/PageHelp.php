<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminWiki\Services;

use Illuminate\Contracts\Auth\Authenticatable;

/*
 * What PHPStan needs to know of the service of dskripchenko/laravel-admin-wiki that the mascot asks for the help written
 * in the wiki. The wiki is not a dependency, so the declaration lives here and is never loaded at run time. The shape
 * of the answers is the one of PageHelp in laravel-admin-wiki 0.2.
 */
class PageHelp
{
    /**
     * @return list<string>
     */
    public function keys(?Authenticatable $user, int $limit = 200): array
    {
        return [];
    }

    /**
     * @return array{title: string, text: string, url: string}|null
     */
    public function hint(string $key, ?Authenticatable $user): ?array
    {
        return null;
    }
}
