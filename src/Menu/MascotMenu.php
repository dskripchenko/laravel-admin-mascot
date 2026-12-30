<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Menu;

use Dskripchenko\LaravelAdmin\Panel\Panels;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use InvalidArgumentException;

/**
 * The project's items in the mascot's menu. A project registers them once, in
 * a service provider, through the Mascot facade; the plugin asks for the ones
 * a given person may see on every page load.
 */
final class MascotMenu
{
    /** @var array<string, MascotItem> */
    private array $items = [];

    public function add(MascotItem ...$items): self
    {
        foreach ($items as $item) {
            if (isset($this->items[$item->id()])) {
                throw new InvalidArgumentException(
                    "A mascot menu item with the id [{$item->id()}] is already registered.",
                );
            }
            $this->items[$item->id()] = $item;
        }

        return $this;
    }

    /**
     * @return list<MascotItem>
     */
    public function all(): array
    {
        return array_values($this->items);
    }

    /**
     * The items for the person behind the request, ready for the browser.
     * Nobody signed in gets none: the sign-in page's source must not show a
     * project's inner links.
     *
     * @param  list<string>  $locales
     * @return array{items: list<array<string, mixed>>, dropped: int}
     */
    public function resolve(?Request $request, array $locales, int $max): array
    {
        if ($max < 1 || $this->items === [] || ! $this->signedIn()) {
            return ['items' => [], 'dropped' => 0];
        }

        $shown = array_values(array_filter(
            $this->items,
            static fn (MascotItem $item): bool => $item->isVisible($request),
        ));

        // usort is stable, so equal weights keep the order of registration.
        usort($shown, static fn (MascotItem $a, MascotItem $b): int => $a->weight() <=> $b->weight());

        $kept = array_slice($shown, 0, $max);

        return [
            'items' => array_map(static fn (MascotItem $item): array => $item->toArray($locales), $kept),
            'dropped' => count($shown) - count($kept),
        ];
    }

    private function signedIn(): bool
    {
        try {
            return Auth::guard(Panels::currentGuard())->check();
        } catch (\Throwable) {
            // No panel and no auth outside an HTTP request: nobody is signed in.
            return false;
        }
    }
}
