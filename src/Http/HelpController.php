<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdminMascot\Help\HintResolver;
use Dskripchenko\LaravelApi\Controllers\ApiController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * The card of the help of one screen, asked for when a person chooses "Hint" in the menu of the mascot. The panel
 * serves it as the controller `mascot_help` (MascotPlugin::apiControllers()).
 *
 * A card that does not exist and a card the person may not see are the same answer, so that the answer does not tell
 * which screens have help.
 */
final class HelpController extends ApiController
{
    public function __construct(private readonly HintResolver $hints) {}

    /**
     * Returns the card of the help of a screen.
     *
     * The key names the screen the way the browser derives it from the address: `dashboard`, `r/{slug}`,
     * `screens/{key}` or `settings/{slug}`. The answer is 404 when there is no card for the key or the person may not
     * see it. The card is built on every request, from the wiki or from the code, and nothing is kept.
     *
     * @input string $key The screen, such as r/clients
     *
     * @output object $payload
     * @output string $payload.title
     * @output string $payload.text
     * @output string ?$payload.url The page that tells more, a path of the site or an http(s) address
     * @output string ?$payload.point The data-testid of an element of the page to point at
     *
     * @security AdminSession
     */
    public function hint(Request $request): JsonResponse
    {
        $user = Auth::guard(Panels::currentGuard())->user();
        if ($user === null) {
            return $this->error(['errorKey' => 'unauthenticated', 'message' => __('Unauthenticated')], Response::HTTP_UNAUTHORIZED);
        }

        $key = $request->query('key');
        $card = is_string($key) ? $this->hints->card($key, $request, $user) : null;
        if ($card === null) {
            return $this->error(['errorKey' => 'not_found', 'message' => __('Not found')], Response::HTTP_NOT_FOUND);
        }

        return $this->success($card);
    }
}
