<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Illuminate\Contracts\Auth\Authenticatable;
use InvalidArgumentException;
use Throwable;

/**
 * The sources of documentation the answer to a question is made from: the hint of the screen and the pages of the
 * wiki, which the package brings, and the ones a project adds with `Mascot::sources()->add(...)`.
 *
 * Every source is asked on every question and nothing is kept: the access is checked by each source, for this
 * person, every time. A source that fails is reported and left out, and the others still answer. At most PER_SOURCE
 * excerpts are taken from a source and TOTAL in all, one from each source in turn, the best first, so that a source
 * that always finds five does not push the others out. An address that two sources give is one page: it is taken once,
 * with the longer text.
 */
final class SourceRegistry
{
    public const PER_SOURCE = 5;

    public const TOTAL = 6;

    /** @var array<string, HelpSource> */
    private array $sources = [];

    public function __construct(ScreenSource $screen, WikiSource $wiki)
    {
        $this->add(
            HelpSource::make('screen')->using($screen->passages(...)),
            HelpSource::make('wiki')->using($wiki->passages(...)),
        );
    }

    public function add(HelpSource ...$sources): self
    {
        foreach ($sources as $source) {
            if (isset($this->sources[$source->key()])) {
                throw new InvalidArgumentException("A help source [{$source->key()}] is already registered.");
            }
            $this->sources[$source->key()] = $source;
        }

        return $this;
    }

    /**
     * @return list<HelpSource>
     */
    public function all(): array
    {
        return array_values($this->sources);
    }

    /**
     * @return list<Passage>
     */
    public function passages(string $question, ?Authenticatable $user, string $locale, ?string $screen): array
    {
        $lists = [];
        foreach ($this->sources as $source) {
            try {
                $lists[] = array_slice($source->passages($question, $user, $locale, $screen), 0, self::PER_SOURCE);
            } catch (Throwable $e) {
                report($e);
            }
        }

        $taken = [];
        $seen = [];
        $pages = [];
        for ($round = 0; $round < self::PER_SOURCE; $round++) {
            foreach ($lists as $from => $list) {
                $passage = $list[$round] ?? null;
                $id = $passage === null ? '' : $passage->title."\n".$passage->text;
                if ($passage === null || isset($seen[$id])) {
                    continue;
                }
                $seen[$id] = true;

                // The hint of a screen is the head of the wiki page that names it: two sources that give the same
                // address give one page, and the model gets the longer text of it once.
                $page = $pages[$passage->url ?? ''] ?? null;
                if ($passage->url !== null && $page !== null && $page['from'] !== $from) {
                    if (mb_strlen($passage->text) > mb_strlen($taken[$page['at']]->text)) {
                        $taken[$page['at']] = $passage;
                    }

                    continue;
                }
                if ($passage->url !== null) {
                    $pages[$passage->url] ??= ['from' => $from, 'at' => count($taken)];
                }
                $taken[] = $passage;
                if (count($taken) === self::TOTAL) {
                    return array_values($taken);
                }
            }
        }

        return array_values($taken);
    }
}
