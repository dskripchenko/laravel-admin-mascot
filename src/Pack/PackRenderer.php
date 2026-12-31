<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

/**
 * What an adapter package gives the server so that packs drawn by another renderer (Lottie, say) can be checked and
 * handed to the browser. The package registers it with `Mascot::renderers()->add(...)` (ADR-009). The main package
 * ships no adapter and needs none: the built-in renderer `svg` is not in the registry.
 *
 * The browser side is a JavaScript module that {@see self::module()} names. It stands outside this contract.
 */
interface PackRenderer
{
    /** What a renderer may be able to draw; a manifest field that needs one the renderer lacks is refused. */
    public const CAPABILITIES = ['look', 'moves', 'seasons', 'variables'];

    /** The value of `renderer` in the manifests of the packs it draws: a-z, 0-9 and "-", never `svg`. */
    public function id(): string;

    /** The version of the adapter; it travels in the address of the module, so that an update is fetched again. */
    public function version(): string;

    /** The path on this site of the browser module, such as `/vendor/admin-mascot-lottie/lottie.js`. */
    public function module(): string;

    /**
     * @return list<string> Some of {@see self::CAPABILITIES}.
     */
    public function capabilities(): array;

    /**
     * The entries of `files` in the manifest: the name of the entry and the extension its file must have. All of them
     * are required, and no other entry is allowed.
     *
     * @return array<string, string>
     */
    public function files(): array;

    /**
     * Looks at the files of a pack (the contents, by the name of the entry) and says what is wrong, naming the file and
     * the place. The pack passed the checks of the manifest and of the limits already. When nothing is wrong the data
     * for the browser must come back with it.
     *
     * @param  array<string, string>  $files
     * @param  array<string, mixed>  $manifest
     */
    public function check(array $files, array $manifest): RendererCheck;
}
