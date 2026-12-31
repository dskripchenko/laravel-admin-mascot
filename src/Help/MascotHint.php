<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Closure;
use Dskripchenko\LaravelAdmin\Permission\PermissionCheck;
use Dskripchenko\LaravelAdminMascot\Support\LocalizedText;
use Dskripchenko\LaravelAdminMascot\Support\SafeUrl;
use Illuminate\Http\Request;
use InvalidArgumentException;

/**
 * The help of one screen, written in code: a title, a short text, and optionally a link and an element to point at.
 *
 *   Mascot::hints()->add(
 *       MascotHint::make('r/clients', 'Clients', 'Cards of the clients are kept here.')
 *           ->url('/docs/clients')
 *           ->point('topbar-search')
 *           ->permission('clients.view'),
 *   );
 *
 * The key names the screen the way the browser derives it from the address, without the base of the panel and
 * without ids or a query string: `r/{slug}` for a resource (its list, its form and the page of a record share one
 * key), `screens/{key}`, `settings/{slug}`, `dashboard`. The same keys name the pages of the wiki that explain a
 * screen (`help_key` of laravel-admin-wiki), so a page of the wiki takes the place of a hint in code.
 */
final class MascotHint
{
    /** The same pattern as the help key of a wiki page. */
    public const KEY_PATTERN = '/^(?:dashboard|(?:r|screens|settings)\/[A-Za-z0-9][A-Za-z0-9_.-]{0,62})$/D';

    /** The value of a `data-testid` attribute and nothing else: a selector of any other shape is refused. */
    public const POINT_PATTERN = '/^[a-z0-9][a-z0-9_.:-]{0,63}$/D';

    public const TITLE_MAX = 80;

    public const TEXT_MAX = 280;

    private ?string $url = null;

    private ?string $point = null;

    /** @var list<string> */
    private array $permissions = [];

    private ?Closure $visible = null;

    /**
     * @param  string|array<string, string>  $title
     * @param  string|array<string, string>  $text
     */
    private function __construct(
        private readonly string $key,
        private readonly string|array $title,
        private readonly string|array $text,
    ) {}

    /**
     * @param  string|array<string, string>  $title  A translation key, a plain text, or a map of locale to text; up to 80 characters.
     * @param  string|array<string, string>  $text  The same; up to 280 characters.
     */
    public static function make(string $key, string|array $title, string|array $text): self
    {
        if (! self::isKey($key)) {
            throw new InvalidArgumentException(
                "The mascot hint key [{$key}] must be dashboard, r/{slug}, screens/{key} or settings/{slug}.",
            );
        }
        self::check($key, 'title', $title, self::TITLE_MAX);
        self::check($key, 'text', $text, self::TEXT_MAX);

        return new self($key, $title, $text);
    }

    public static function isKey(string $key): bool
    {
        return preg_match(self::KEY_PATTERN, $key) === 1;
    }

    /**
     * A link in the card ("More"). Only an absolute path ("/docs/clients") or an http(s) address is accepted.
     */
    public function url(string $url): self
    {
        if (! SafeUrl::isSafe($url)) {
            throw new InvalidArgumentException(
                "The url of the mascot hint [{$this->key}] must be an absolute path or an http(s) address.",
            );
        }

        $this->url = $url;

        return $this;
    }

    /**
     * The `data-testid` of an element of the page the card draws a ring around. Nothing but that value is taken, so a
     * hint cannot make the browser look for an arbitrary selector.
     */
    public function point(string $testId): self
    {
        if (preg_match(self::POINT_PATTERN, $testId) !== 1) {
            throw new InvalidArgumentException(
                "The point of the mascot hint [{$this->key}] must be a data-testid value: 1 to 64 characters of a-z, 0-9, dot, colon, dash and underscore.",
            );
        }

        $this->point = $testId;

        return $this;
    }

    /**
     * Shows the hint to people who hold at least one of the permissions, the rule the menu uses.
     *
     * @param  list<string>|string|null  $permissions
     */
    public function permission(array|string|null $permissions): self
    {
        $this->permissions = PermissionCheck::normalize($permissions);

        return $this;
    }

    /**
     * An extra rule, run on every page load and on every request for the card: the hint is shown only when the closure
     * returns true. A closure that throws hides the hint.
     *
     * @param  Closure(?Request): bool|null  $callback
     */
    public function visible(?Closure $callback): self
    {
        $this->visible = $callback;

        return $this;
    }

    public function key(): string
    {
        return $this->key;
    }

    public function isVisible(?Request $request): bool
    {
        if (! PermissionCheck::allowsAny($this->permissions)) {
            return false;
        }

        if ($this->visible === null) {
            return true;
        }

        try {
            return (bool) ($this->visible)($request);
        } catch (\Throwable $e) {
            report($e);

            return false;
        }
    }

    public function pointsAt(): ?string
    {
        return $this->point;
    }

    /**
     * The card in the language of the request.
     *
     * @return array{title: string, text: string, url: string|null, point: string|null}
     */
    public function card(): array
    {
        return [
            'title' => self::resolve($this->title, self::TITLE_MAX),
            'text' => self::resolve($this->text, self::TEXT_MAX),
            'url' => $this->url,
            'point' => $this->point,
        ];
    }

    /**
     * @param  string|array<string, string>  $value
     */
    private static function check(string $key, string $what, string|array $value, int $max): void
    {
        $texts = is_array($value) ? LocalizedText::map($value) : (trim($value) === '' ? [] : [$value]);
        if ($texts === []) {
            throw new InvalidArgumentException("The mascot hint [{$key}] needs a {$what}.");
        }
        foreach ($texts as $text) {
            if (mb_strlen($text) > $max) {
                throw new InvalidArgumentException("The {$what} of the mascot hint [{$key}] is longer than {$max} characters.");
            }
        }
    }

    /**
     * @param  string|array<string, string>  $value
     */
    private static function resolve(string|array $value, int $max): string
    {
        if (is_array($value)) {
            $text = LocalizedText::pick(LocalizedText::map($value), app()->getLocale());
        } else {
            // A missing translation returns the key itself, so a plain text works as it is.
            $translated = trans($value);
            $text = is_string($translated) ? $translated : $value;
        }

        $text = trim($text);

        return mb_strlen($text) > $max ? rtrim(mb_substr($text, 0, $max - 1)).'…' : $text;
    }
}
