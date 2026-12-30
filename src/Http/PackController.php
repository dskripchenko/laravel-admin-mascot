<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Illuminate\Http\JsonResponse;

/**
 * Hands the browser a pack that passed the checks: its manifest, the cleaned
 * drawing and the stylesheet. The URL carries the id and a stamp of the
 * content, so the answer never changes for a URL and the browser keeps it. A
 * pack that changed has a new URL, and the old one answers 404.
 *
 * The route stands outside the panel's session on purpose: the sign-in page
 * shows the mascot before anyone has signed in. A pack is a drawing, nothing
 * of a person or of the project's data.
 */
final class PackController
{
    private const YEAR = 31_536_000;

    public function __construct(private readonly PackRepository $packs) {}

    public function show(string $id, string $hash): JsonResponse
    {
        $pack = $this->packs->get($id);
        if ($pack === null || ! hash_equals($pack->hash(), $hash)) {
            return new JsonResponse(['success' => false, 'payload' => ['errorKey' => 'pack_not_found']], 404);
        }

        $response = new JsonResponse(['success' => true, 'payload' => $pack->payload()]);
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->setPublic()->setMaxAge(self::YEAR)->setImmutable();

        return $response;
    }
}
