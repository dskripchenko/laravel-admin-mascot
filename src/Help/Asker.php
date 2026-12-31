<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Dskripchenko\LaravelAdmin\Permission\PermissionCheck;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Contracts\Auth\Authenticatable;
use Throwable;

/**
 * The answer to a question of a person, made from the documentation the sources give for this person and nothing else.
 *
 * No excerpts, no call: the model is not asked, and the answer says there is nothing to answer from. Any failure of
 * the model is one answer, `unavailable`, whatever its cause; the cause goes to the log of the application through
 * report(), and the question never does. The answer is text, cut to ANSWER_MAX. The links of the card are the
 * addresses the sources gave, never anything from the text of the model.
 *
 * @phpstan-type Answer array{answer: string, sources: list<array{title: string, url: string|null}>}|array{answer: null, reason: string}
 */
final class Asker
{
    public const QUESTION_MIN = 3;

    public const QUESTION_MAX = 500;

    public const ANSWER_MAX = 2000;

    public function __construct(
        private readonly SourceRegistry $sources,
        private readonly LlmBridge $llm,
    ) {}

    /** Whether the question is asked at all: switched on in the config file, and laravel-llm is installed. */
    public function enabled(): bool
    {
        return config('admin-mascot.help.ask') === true && $this->llm->available();
    }

    /** The one rule for the item "Ask" and for the call behind it, so that the two never disagree. */
    public function allows(?Authenticatable $user): bool
    {
        return $user !== null && $this->enabled() && PermissionCheck::allows(Permissions::ASK, $user);
    }

    /**
     * @return Answer
     */
    public function ask(string $question, ?Authenticatable $user, string $locale, ?string $screen): array
    {
        $question = Passage::clean($question);
        $passages = $this->sources->passages($question, $user, $locale, $screen);
        if ($passages === []) {
            return ['answer' => null, 'reason' => 'no_sources'];
        }

        try {
            $text = Passage::clip(Passage::clean($this->llm->answer($question, $passages, $locale, $screen)), self::ANSWER_MAX);
        } catch (Throwable $e) {
            report($e);

            return ['answer' => null, 'reason' => 'unavailable'];
        }
        if ($text === '') {
            return ['answer' => null, 'reason' => 'unavailable'];
        }

        return ['answer' => $text, 'sources' => self::links($passages)];
    }

    /**
     * Where the answer comes from: the title and the address of each excerpt, once.
     *
     * @param  list<Passage>  $passages
     * @return list<array{title: string, url: string|null}>
     */
    private static function links(array $passages): array
    {
        $links = [];
        foreach ($passages as $passage) {
            $links[$passage->title."\n".$passage->url] = ['title' => $passage->title, 'url' => $passage->url];
        }

        return array_values($links);
    }
}
