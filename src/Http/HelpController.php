<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdminMascot\Help\Asker;
use Dskripchenko\LaravelAdminMascot\Help\AskLimits;
use Dskripchenko\LaravelAdminMascot\Help\HintResolver;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;
use Dskripchenko\LaravelApi\Controllers\ApiController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * The card of the help of one screen, asked for when a person chooses "Hint" in the menu of the mascot, and the answer
 * of the language model to a question, asked for when a person chooses "Ask". The panel serves it as the controller
 * `mascot_help` (MascotPlugin::apiControllers()).
 *
 * A card that does not exist and a card the person may not see are the same answer, so that the answer does not tell
 * which screens have help. So are the three reasons a question is not taken: it is switched off, the person has no
 * right to it, laravel-llm is not installed.
 */
final class HelpController extends ApiController
{
    public function __construct(
        private readonly HintResolver $hints,
        private readonly Asker $asker,
        private readonly AskLimits $limits,
    ) {}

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
            return $this->missing();
        }

        return $this->success($card);
    }

    /**
     * Asks the language model a question and answers it from the documentation the person may read.
     *
     * The excerpts come from the sources of the mascot (the hint of the screen, the wiki, and what the project added
     * with Mascot::sources()), each of which gives only what this person may read. With no excerpt the model is not
     * asked and `reason` is `no_sources`. Any failure of the model is `reason` `unavailable`, whatever its cause. The
     * answer is text; the links come from the sources, not from the model. Nothing of the question or the answer is
     * kept by the mascot.
     *
     * The answer is 404 when the question is switched off (`admin-mascot.help.ask`), the person has no right to it
     * (`admin.mascot.ask`) or laravel-llm is not installed, 422 for a question shorter than 3 or longer than 500
     * characters, and 429 over the limits `ask_per_minute` and `ask_per_day` (with `Retry-After`).
     *
     * @input string $question From 3 to 500 characters
     * @input string ?$key The screen the person is on, such as r/clients
     *
     * @output object $payload
     * @output string ?$payload.answer The text of the answer, or null
     * @output array ?$payload.sources What the answer was made from: objects with a title and an address or null
     * @output string ?$payload.reason Why there is no answer: no_sources or unavailable
     *
     * @security AdminSession
     */
    public function ask(Request $request): JsonResponse
    {
        $user = Auth::guard(Panels::currentGuard())->user();
        if ($user === null) {
            return $this->error(['errorKey' => 'unauthenticated', 'message' => __('Unauthenticated')], Response::HTTP_UNAUTHORIZED);
        }
        if (! $this->asker->allows($user)) {
            return $this->missing();
        }

        $question = $request->input('question');
        $request->merge(['question' => is_string($question) ? trim($question) : $question]);
        /** @var array{question: string, key?: string|null} $values */
        $values = $request->validate([
            'question' => ['required', 'string', 'min:'.Asker::QUESTION_MIN, 'max:'.Asker::QUESTION_MAX],
            'key' => ['nullable', 'string', 'regex:'.MascotHint::KEY_PATTERN],
        ]);

        $wait = $this->limits->hit(Panels::current()->id, $user);
        if ($wait !== null) {
            return $this->error(['errorKey' => 'too_many_questions', 'message' => __('Too many questions, try again later')], Response::HTTP_TOO_MANY_REQUESTS)
                ->header('Retry-After', (string) $wait);
        }

        return $this->success($this->asker->ask($values['question'], $user, app()->getLocale(), $values['key'] ?? null));
    }

    private function missing(): JsonResponse
    {
        return $this->error(['errorKey' => 'not_found', 'message' => __('Not found')], Response::HTTP_NOT_FOUND);
    }
}
