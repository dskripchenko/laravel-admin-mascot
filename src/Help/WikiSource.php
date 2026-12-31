<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Dskripchenko\LaravelAdminWiki\Services\PageHelp;
use Illuminate\Contracts\Auth\Authenticatable;
use Throwable;

/**
 * Excerpts of the pages of the wiki (laravel-admin-wiki 0.3.0 and later, `PageHelp::passages()`) that hold the words
 * of a question. The wiki is not required, and an older one has no such method: either way the source is empty, and
 * the others still answer. The wiki gives only the pages the person reads on its screens, and does so on every call.
 */
final class WikiSource
{
    /**
     * @param  class-string  $service  The service of the wiki; another class only in a test.
     */
    public function __construct(private readonly string $service = PageHelp::class) {}

    public function available(): bool
    {
        return class_exists($this->service) && method_exists($this->service, 'passages');
    }

    /**
     * @return list<Passage>
     */
    public function passages(string $question, ?Authenticatable $user, string $locale, ?string $screen): array
    {
        if ($user === null || ! $this->available()) {
            return [];
        }

        try {
            /** @var PageHelp $wiki */
            $wiki = app($this->service);
            $rows = $wiki->passages($question, $user, SourceRegistry::PER_SOURCE);
        } catch (Throwable $e) {
            report($e);

            return [];
        }

        $found = [];
        foreach ($rows as $row) {
            $passage = Passage::from($row);
            if ($passage !== null) {
                $found[] = $passage;
            }
        }

        return $found;
    }
}
