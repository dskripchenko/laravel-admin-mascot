<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdmin\Demo\DemoMode;
use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Support\Preferences;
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
 */
final class MascotController
{
    public function __construct(
        private readonly MascotConfig $config,
        private readonly Preferences $preferences,
    ) {}

    public function show(): JsonResponse
    {
        $user = $this->user();
        if ($user === null) {
            return $this->unauthenticated();
        }

        return $this->ok($user);
    }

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
        return new JsonResponse([
            'success' => true,
            'payload' => ['prefs' => $this->config->effective(Panels::current()->id, $user)],
        ]);
    }

    /**
     * A write the server will not take: the demo's read-only mode, or the
     * administrator's lock. The browser keeps the choice in its own storage then.
     */
    private function refusal(): ?JsonResponse
    {
        if (DemoMode::readonly()) {
            return $this->error('demo_readonly', 'Demo mode: this action is disabled.', Response::HTTP_FORBIDDEN);
        }
        if ($this->config->administrator(Panels::current()->id)['lock_user_prefs']) {
            return $this->error('prefs_locked', 'The administrator has locked the personal settings.', Response::HTTP_FORBIDDEN);
        }

        return null;
    }

    private function unauthenticated(): JsonResponse
    {
        return $this->error('unauthenticated', 'Unauthenticated', Response::HTTP_UNAUTHORIZED);
    }

    private function error(string $key, string $message, int $status): JsonResponse
    {
        return new JsonResponse([
            'success' => false,
            'payload' => ['errorKey' => $key, 'message' => __($message)],
        ], $status);
    }

    private function user(): (Model&Authenticatable)|null
    {
        $user = Auth::guard(Panels::currentGuard())->user();

        return $user instanceof Model ? $user : null;
    }
}
