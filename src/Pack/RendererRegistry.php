<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

use Dskripchenko\LaravelAdminMascot\Support\SafeUrl;
use InvalidArgumentException;

/**
 * The renderers that adapter packages have installed, besides the built-in `svg` (PCK-13, PCK-14). The manifest
 * validator, the checking of a pack and the page config read this one list, so the command `mascot:validate`, the
 * loading on the server and the settings page agree on which renderers exist.
 */
final class RendererRegistry
{
    public const BUILT_IN = 'svg';

    private const ID = '/^[a-z][a-z0-9-]{1,31}$/';

    private const ENTRY = '/^[A-Za-z][A-Za-z0-9]{0,31}$/';

    private const EXTENSION = '/^[a-z0-9]{1,8}$/';

    /** @var array<string, PackRenderer> */
    private array $renderers = [];

    /**
     * @throws InvalidArgumentException When the renderer breaks the contract; a project finds out at boot.
     */
    public function add(PackRenderer $renderer): self
    {
        $id = $renderer->id();
        if ($id === self::BUILT_IN || preg_match(self::ID, $id) !== 1) {
            throw new InvalidArgumentException('The renderer id "'.$id.'" must be 2 to 32 characters of a-z, 0-9 and "-", start with a letter and not be "'.self::BUILT_IN.'".');
        }
        if (isset($this->renderers[$id])) {
            throw new InvalidArgumentException('The renderer "'.$id.'" is already registered.');
        }
        if (! SafeUrl::isSitePath($renderer->module())) {
            throw new InvalidArgumentException('The module of the renderer "'.$id.'" must be a path of this site that starts with a single "/".');
        }
        if (preg_match('/^[0-9A-Za-z.+-]{1,32}$/', $renderer->version()) !== 1) {
            throw new InvalidArgumentException('The version of the renderer "'.$id.'" must be 1 to 32 characters of letters, digits, ".", "+" and "-".');
        }
        $unknown = array_diff($renderer->capabilities(), PackRenderer::CAPABILITIES);
        if ($unknown !== []) {
            throw new InvalidArgumentException('The renderer "'.$id.'" names unknown capabilities: '.implode(', ', $unknown).'.');
        }
        $files = $renderer->files();
        if ($files === []) {
            throw new InvalidArgumentException('The renderer "'.$id.'" must name at least one file of a pack.');
        }
        foreach ($files as $entry => $extension) {
            if (preg_match(self::ENTRY, (string) $entry) !== 1 || preg_match(self::EXTENSION, $extension) !== 1) {
                throw new InvalidArgumentException('The file entry "'.$entry.'" of the renderer "'.$id.'" is not valid.');
            }
        }

        $this->renderers[$id] = $renderer;

        return $this;
    }

    public function get(string $id): ?PackRenderer
    {
        return $this->renderers[$id] ?? null;
    }

    /**
     * @return array<string, PackRenderer>
     */
    public function all(): array
    {
        return $this->renderers;
    }

    /**
     * The ids a manifest may name: the built-in one first.
     *
     * @return list<string>
     */
    public function ids(): array
    {
        $ids = array_keys($this->renderers);
        sort($ids);

        return [self::BUILT_IN, ...$ids];
    }

    /** A stamp of what is installed: a pack that was valid with one set of renderers is checked again when the set changes. */
    public function stamp(): string
    {
        $parts = [];
        foreach ($this->all() as $id => $renderer) {
            $parts[] = $id.'@'.$renderer->version();
        }
        sort($parts);

        return md5(implode('|', $parts));
    }

    /** The address of the browser module, with the version of the adapter so that an update is fetched again. */
    public function moduleUrl(PackRenderer $renderer): string
    {
        $module = $renderer->module();

        return $module.(str_contains($module, '?') ? '&' : '?').'v='.rawurlencode($renderer->version());
    }
}
