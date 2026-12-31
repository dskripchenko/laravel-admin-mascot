<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Illuminate\Http\Request;
use InvalidArgumentException;

/**
 * The hints a project registers in code, once, in a service provider, through the Mascot facade:
 * `Mascot::hints()->add(MascotHint::make(...))`.
 */
final class HintRegistry
{
    /** @var array<string, MascotHint> */
    private array $hints = [];

    public function add(MascotHint ...$hints): self
    {
        foreach ($hints as $hint) {
            if (isset($this->hints[$hint->key()])) {
                throw new InvalidArgumentException("A mascot hint for the key [{$hint->key()}] is already registered.");
            }
            $this->hints[$hint->key()] = $hint;
        }

        return $this;
    }

    /**
     * @return list<MascotHint>
     */
    public function all(): array
    {
        return array_values($this->hints);
    }

    /** The hint of a key, when the person behind the request may see it. */
    public function visible(string $key, ?Request $request): ?MascotHint
    {
        $hint = $this->hints[$key] ?? null;

        return $hint !== null && $hint->isVisible($request) ? $hint : null;
    }

    /**
     * The keys of the hints the person may see.
     *
     * @return list<string>
     */
    public function visibleKeys(?Request $request): array
    {
        $keys = [];
        foreach ($this->hints as $key => $hint) {
            if ($hint->isVisible($request)) {
                $keys[] = $key;
            }
        }

        return $keys;
    }
}
