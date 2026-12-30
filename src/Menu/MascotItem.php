<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Menu;

use Closure;
use Dskripchenko\LaravelAdmin\Permission\PermissionCheck;
use Illuminate\Http\Request;
use InvalidArgumentException;

/**
 * One project item in the menu that opens when a person clicks the mascot.
 *
 * An item does one of two things. With url() it is a link. Without a url it is
 * an event item: the browser gets a CustomEvent named "admin-mascot:select"
 * on window, with the item's id in detail.id, and the project's own script
 * decides what to do. The mascot never sees what the page holds, so the id is
 * all that travels.
 *
 *   Mascot::menu()->add(
 *       MascotItem::make('docs', 'Documentation')->url('/docs')->permission('docs.view'),
 *       MascotItem::make('report', ['en' => 'Report a problem', 'ru' => 'Сообщить о проблеме']),
 *   );
 */
final class MascotItem
{
    /** The id reaches the browser as event detail and inside a test id, so it stays plain. */
    public const ID_PATTERN = '/^[a-z0-9][a-z0-9_.-]{0,47}$/';

    /**
     * An absolute path or an http(s) address: never a script, data or protocol-relative URL.
     * A backslash is out everywhere, since a browser reads "/\host" as "//host", and the
     * end is \z, because "$" would let a trailing line break through.
     */
    private const URL_PATTERN = '~^(?:https?://[^\x00-\x20\x7F\\\\]+|/(?![/\\\\])[^\x00-\x20\x7F\\\\]*)\z~i';

    private ?string $url = null;

    private bool $newTab = false;

    /** @var list<string> */
    private array $permissions = [];

    private ?Closure $visible = null;

    private int $order = 0;

    /**
     * @param  string|array<string, string>  $label
     */
    private function __construct(
        private readonly string $id,
        private readonly string|array $label,
    ) {}

    /**
     * @param  string|array<string, string>  $label  A translation key, a plain text, or a map of locale to text.
     */
    public static function make(string $id, string|array $label): self
    {
        if (preg_match(self::ID_PATTERN, $id) !== 1) {
            throw new InvalidArgumentException(
                "The mascot menu item id [{$id}] must be 1 to 48 characters of a-z, 0-9, dot, dash and underscore, starting with a letter or a digit.",
            );
        }

        if (is_string($label) ? trim($label) === '' : self::textsOf($label) === []) {
            throw new InvalidArgumentException("The mascot menu item [{$id}] needs a label.");
        }

        return new self($id, $label);
    }

    /**
     * Makes the item a link. Only an absolute path ("/docs") or an http(s)
     * address is accepted.
     */
    public function url(string $url, bool $newTab = false): self
    {
        if (preg_match(self::URL_PATTERN, $url) !== 1) {
            throw new InvalidArgumentException(
                "The url of the mascot menu item [{$this->id}] must be an absolute path or an http(s) address.",
            );
        }

        $this->url = $url;
        $this->newTab = $newTab;

        return $this;
    }

    /**
     * Makes the item an event item (the default when there is no url).
     */
    public function event(): self
    {
        $this->url = null;
        $this->newTab = false;

        return $this;
    }

    /**
     * Shows the item to people who hold at least one of the permissions, the
     * rule the sidebar menu uses.
     *
     * @param  list<string>|string|null  $permissions
     */
    public function permission(array|string|null $permissions): self
    {
        $this->permissions = PermissionCheck::normalize($permissions);

        return $this;
    }

    /**
     * An extra rule, run on every page load: the item is shown only when the
     * closure returns true. A closure that throws hides the item.
     *
     * @param  Closure(?Request): bool|null  $callback
     */
    public function visible(?Closure $callback): self
    {
        $this->visible = $callback;

        return $this;
    }

    /** Lower numbers come first; items with the same number keep the order of registration. */
    public function order(int $order): self
    {
        $this->order = $order;

        return $this;
    }

    public function id(): string
    {
        return $this->id;
    }

    public function weight(): int
    {
        return $this->order;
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

    /**
     * The item as the browser reads it: it travels in the page's source, so it
     * holds the label for every language and nothing secret.
     *
     * @param  list<string>  $locales
     * @return array{id: string, label: array<string, string>, kind: string, url?: string, new_tab?: bool}
     */
    public function toArray(array $locales): array
    {
        $item = [
            'id' => $this->id,
            'label' => $this->labels($locales),
            'kind' => $this->url === null ? 'event' : 'link',
        ];

        if ($this->url !== null) {
            $item['url'] = $this->url;
            if ($this->newTab) {
                $item['new_tab'] = true;
            }
        }

        return $item;
    }

    /**
     * @param  list<string>  $locales
     * @return array<string, string>
     */
    private function labels(array $locales): array
    {
        if (is_array($this->label)) {
            return self::textsOf($this->label);
        }

        $out = [];
        foreach ($locales as $locale) {
            // A missing translation returns the key itself, so a plain text works as it is.
            $text = trans($this->label, [], $locale);
            if (is_string($text) && $text !== '') {
                $out[$locale] = $text;
            }
        }

        return $out !== [] ? $out : ['en' => $this->label];
    }

    /**
     * @param  array<mixed>  $label
     * @return array<string, string>
     */
    private static function textsOf(array $label): array
    {
        $out = [];
        foreach ($label as $locale => $text) {
            if (is_string($locale) && is_string($text) && trim($text) !== '') {
                $out[$locale] = $text;
            }
        }

        return $out;
    }
}
