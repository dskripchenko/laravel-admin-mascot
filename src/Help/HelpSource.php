<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Closure;
use Dskripchenko\LaravelAdmin\Permission\PermissionCheck;
use Illuminate\Contracts\Auth\Authenticatable;
use InvalidArgumentException;

/**
 * A place the mascot looks for the documentation to answer a question from, registered once, in a service provider:
 *
 *   Mascot::sources()->add(
 *       HelpSource::make('faq')
 *           ->permission('faq.view')
 *           ->using(fn (string $question, ?Authenticatable $user, string $locale, ?string $screen): array => [
 *               new Passage('Refunds', 'A refund is made within five days.', '/screens/faq/refunds'),
 *           ]),
 *   );
 *
 * The callback gets the question, the person, the language of the panel and the key of the screen the person is on
 * (or null). It returns excerpts, as Passage objects or arrays with `title`, `text` and `url`. Who may read what is
 * the source's business, as it is for a search provider of the panel: the mascot sends the model whatever a source
 * returns for this person, so a source must return nothing that the person may not read. `permission()` is a first
 * gate in front of it, not a replacement for the check inside.
 */
final class HelpSource
{
    /** @var list<string> */
    private array $permissions = [];

    /** @var (Closure(string, ?Authenticatable, string, ?string): array<array-key, mixed>)|null */
    private ?Closure $resolver = null;

    private function __construct(private readonly string $key) {}

    public static function make(string $key): self
    {
        if (preg_match('/^[a-z0-9][a-z0-9_.-]{0,47}$/D', $key) !== 1) {
            throw new InvalidArgumentException("A help source key is lower case letters, digits, dots, dashes and underscores, up to 48 characters: [{$key}].");
        }

        return new self($key);
    }

    /**
     * Every key is required; a person without them gets nothing from this source.
     *
     * @param  list<string>|string|null  $permissions
     */
    public function permission(array|string|null $permissions): self
    {
        $this->permissions = PermissionCheck::normalize($permissions);

        return $this;
    }

    /**
     * @param  Closure(string, ?Authenticatable, string, ?string): array<array-key, mixed>  $resolver
     */
    public function using(Closure $resolver): self
    {
        $this->resolver = $resolver;

        return $this;
    }

    public function key(): string
    {
        return $this->key;
    }

    /**
     * The excerpts the source gives for this question and person: what is not an excerpt, and an excerpt with an
     * address the mascot would not follow, is left out.
     *
     * @return list<Passage>
     */
    public function passages(string $question, ?Authenticatable $user, string $locale, ?string $screen): array
    {
        if ($this->resolver === null || ! PermissionCheck::allows($this->permissions, $user)) {
            return [];
        }

        $found = [];
        foreach (($this->resolver)($question, $user, $locale, $screen) as $item) {
            $passage = Passage::from($item);
            if ($passage !== null) {
                $found[] = $passage;
            }
        }

        return $found;
    }
}
