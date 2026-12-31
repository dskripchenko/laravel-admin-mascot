<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Illuminate\Contracts\Auth\Authenticatable;

/**
 * The hint of the screen the person is on, as an excerpt: the page of the wiki that names the screen, or the hint
 * written in code, the same card the item "Hint" shows. The access is the one of the hint (the wiki checks the person,
 * a hint of the code its own rule), so a card the person cannot see is not an excerpt either.
 */
final class ScreenSource
{
    public function __construct(private readonly HintResolver $hints) {}

    /**
     * @return list<Passage>
     */
    public function passages(string $question, ?Authenticatable $user, string $locale, ?string $screen): array
    {
        if ($user === null || $screen === null) {
            return [];
        }

        $card = $this->hints->card($screen, request(), $user);
        $passage = $card === null ? null : Passage::from(['title' => $card['title'], 'text' => $card['text'], 'url' => $card['url']]);

        return $passage === null ? [] : [$passage];
    }
}
