<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdmin\Demo\DemoMode;
use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Support\Preferences;
use Dskripchenko\LaravelApi\Controllers\ApiController;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * A person's own mascot settings. Everything here is about the person behind
 * the session, so there is no id in the URL and nobody can reach another
 * person's row. The answers use the panel's envelope: `{success, payload}`.
 *
 * The panel serves it as the controller `mascot_prefs` (MascotPlugin::apiControllers()). The routes
 * `mascot/me/prefs` of the first release answer the same way, as aliases (MascotRoutes).
 */
final class MascotController extends ApiController
{
    public function __construct(
        private readonly MascotConfig $config,
        private readonly Preferences $preferences,
    ) {}

    /**
     * Returns the person's own settings of the mascot.
     *
     * The administrator's values with the person's choices on top. The keys of `prefs` are `enabled`,
     * `show_on_login`, `quiet`, `quiet_forced`, `paused`, `hidden_until` (epoch milliseconds or null),
     * `corner`, `size`, `personality`, `disabled_reactions`, `seen`, `locked` and `thresholds`.
     *
     * @output object $payload
     * @output object $payload.prefs The settings the browser gets
     *
     * @security AdminSession
     */
    public function show(): JsonResponse
    {
        $user = $this->user();
        if ($user === null) {
            return $this->unauthenticated();
        }

        return $this->ok($user);
    }

    /**
     * Saves the keys that came and returns the whole state.
     *
     * A key set to null hands the choice back to the administrator. The answer is 403 in the demo's read-only mode
     * (`demo_readonly`) and while the administrator has locked the settings (`prefs_locked`).
     *
     * @input boolean ?$enabled
     * @input boolean ?$quiet
     * @input boolean ?$paused
     * @input string ?$corner One of bottom-right, bottom-left, top-right, top-left
     * @input string ?$size One of s, m, l
     * @input string ?$personality One of plain, calm, lively, up to the administrator's ceiling
     * @input integer ?$dnd_until Epoch milliseconds; the server keeps it within two days
     * @input array ?$disabled_reactions The ids of the reactions the person switched off
     * @input array ?$seen The hints the person has seen
     *
     * @output object $payload
     * @output object $payload.prefs The same as show
     *
     * @security AdminSession
     */
    public function update(Request $request): JsonResponse
    {
        $user = $this->user();
        if ($user === null) {
            return $this->unauthenticated();
        }
        if (($refusal = $this->refusal()) !== null) {
            return $refusal;
        }

        /** @var array<string, mixed> $values */
        $values = $request->validate(Preferences::rules(
            $this->config->administrator(Panels::current()->id)['personality_max'],
        ));
        $this->preferences->apply($user, Panels::current()->id, $values);

        return $this->ok($user);
    }

    /**
     * Takes back every choice of the person, so that the administrator's values hold again.
     *
     * The hints already seen stay seen. The answer is 403 under the same conditions as update.
     *
     * @output object $payload
     * @output object $payload.prefs The same as show
     *
     * @security AdminSession
     */
    public function reset(): JsonResponse
    {
        $user = $this->user();
        if ($user === null) {
            return $this->unauthenticated();
        }
        if (($refusal = $this->refusal()) !== null) {
            return $refusal;
        }

        $this->preferences->reset($user, Panels::current()->id);

        return $this->ok($user);
    }

    private function ok(Model $user): JsonResponse
    {
        return $this->success(['prefs' => $this->config->effective(Panels::current()->id, $user)]);
    }

    /**
     * A write the server will not take: the demo's read-only mode, or the
     * administrator's lock. The browser keeps the choice in its own storage then.
     */
    private function refusal(): ?JsonResponse
    {
        if (DemoMode::readonly()) {
            return $this->failure('demo_readonly', 'Demo mode: this action is disabled.', Response::HTTP_FORBIDDEN);
        }
        if ($this->config->administrator(Panels::current()->id)['lock_user_prefs']) {
            return $this->failure('prefs_locked', 'The administrator has locked the personal settings.', Response::HTTP_FORBIDDEN);
        }

        return null;
    }

    private function unauthenticated(): JsonResponse
    {
        return $this->failure('unauthenticated', 'Unauthenticated', Response::HTTP_UNAUTHORIZED);
    }

    private function failure(string $key, string $message, int $status): JsonResponse
    {
        return $this->error(['errorKey' => $key, 'message' => __($message)], $status);
    }

    private function user(): (Model&Authenticatable)|null
    {
        $user = Auth::guard(Panels::currentGuard())->user();

        return $user instanceof Model ? $user : null;
    }
}
