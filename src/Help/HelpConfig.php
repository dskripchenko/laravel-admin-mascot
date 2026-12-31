<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Composer\InstalledVersions;
use Dskripchenko\LaravelAdminMascot\Http\MascotRoutes;
use Dskripchenko\LaravelAdminMascot\Support\LocalizedText;
use Dskripchenko\LaravelAdminMascot\Support\SafeUrl;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * What the browser learns about the help: where to ask for a card, which screens have one, whether the menu offers
 * the search and the question to the language model, and where "Contact support" leads. Nothing of it is for a guest, since the page of the sign-in carries
 * it in its source.
 *
 * "Contact support" is a link or a mail address of the project (`admin-mascot.help.support`). The browser builds
 * the address and opens it; nothing goes through a server of the package.
 */
final class HelpConfig
{
    /** An ASCII address: no query, no list, nothing a mail client could read as another header. */
    private const MAIL_PATTERN = '/^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?\.[A-Za-z]{2,}$/D';

    public function __construct(
        private readonly HintResolver $hints,
        private readonly Asker $asker,
    ) {}

    /**
     * @param  list<string>  $locales
     * @return array{api: string|null, keys: list<string>, search: bool, ask: bool, support: array{type: string, target: string, label: array<string, string>}|null, version: string|null}
     */
    public function forBrowser(?Request $request, ?Authenticatable $user, string $apiPath, array $locales): array
    {
        if ($user === null) {
            return ['api' => null, 'keys' => [], 'search' => false, 'ask' => false, 'support' => null, 'version' => null];
        }

        $support = $this->support($locales);

        return [
            'api' => MascotRoutes::helpPath($apiPath),
            'keys' => $this->hints->keys($request, $user),
            'search' => config('admin-mascot.help.search', true) === true,
            // Only with the switch, the right and laravel-llm together: the browser has no item without it, and the server answers 404.
            'ask' => $this->asker->allows($user),
            'support' => $support,
            // Shown in the window of the consent, so it is sent only when there is a support to send it to.
            'version' => $support !== null ? $this->panelVersion() : null,
        ];
    }

    /**
     * @param  list<string>  $locales
     * @return array{type: string, target: string, label: array<string, string>}|null
     */
    private function support(array $locales): ?array
    {
        $config = config('admin-mascot.help.support');
        if (! is_array($config) || ($config['type'] ?? null) === null) {
            return null;
        }

        $type = $config['type'];
        $target = $config['target'] ?? null;
        $valid = is_string($type) && is_string($target) && match ($type) {
            'link' => SafeUrl::isWebAddress($target),
            'mail' => preg_match(self::MAIL_PATTERN, $target) === 1,
            default => false,
        };

        if (! $valid) {
            $this->complain(is_string($type) ? $type : '?', is_string($target) ? $target : '');

            return null;
        }

        $label = $config['label'] ?? null;

        return [
            'type' => $type,
            'target' => $target,
            'label' => is_string($label) || is_array($label) ? LocalizedText::forLocales($label, $locales) : [],
        ];
    }

    /** One line in the log for a wrong setting, not one per page load. */
    private function complain(string $type, string $target): void
    {
        $message = 'The setting admin-mascot.help.support is wrong, so the menu has no item for support: type must be '
            .'"link" with an http(s) address or "mail" with an address of a mailbox.';

        try {
            if (! Cache::add('admin-mascot:help-support:'.sha1($type."\n".$target), 1, 3600)) {
                return;
            }
        } catch (Throwable) {
            // A cache that fails must not hide the message.
        }

        Log::error($message, ['type' => $type]);
    }

    private function panelVersion(): ?string
    {
        return InstalledVersions::getPrettyVersion('dskripchenko/laravel-admin');
    }
}
