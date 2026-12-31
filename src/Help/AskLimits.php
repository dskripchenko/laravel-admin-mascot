<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Help;

use Illuminate\Cache\RateLimiter;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * The questions a person may ask: `admin-mascot.help.ask_per_minute` and `admin-mascot.help.ask_per_day`, counted per
 * person and per panel. A value that is not a whole number above zero is the default, so that the limit cannot be
 * switched off by a typo. The quotas of laravel-llm come on top of these.
 */
final class AskLimits
{
    public const PER_MINUTE = 5;

    public const PER_DAY = 50;

    private const MINUTE = 60;

    private const DAY = 86_400;

    public function __construct(private readonly RateLimiter $limiter) {}

    /**
     * Counts a question. Null when it may go on, otherwise the seconds to wait; a question that is turned away is not
     * counted against the other limit.
     */
    public function hit(string $panel, Authenticatable $user): ?int
    {
        $who = $panel.':'.(is_scalar($user->getAuthIdentifier()) ? (string) $user->getAuthIdentifier() : '');
        $limits = [
            ['key' => 'admin-mascot-ask:minute:'.$who, 'max' => self::setting('ask_per_minute', self::PER_MINUTE), 'decay' => self::MINUTE],
            ['key' => 'admin-mascot-ask:day:'.$who, 'max' => self::setting('ask_per_day', self::PER_DAY), 'decay' => self::DAY],
        ];

        foreach ($limits as $limit) {
            if ($this->limiter->tooManyAttempts($limit['key'], $limit['max'])) {
                return max(1, $this->limiter->availableIn($limit['key']));
            }
        }
        foreach ($limits as $limit) {
            $this->limiter->hit($limit['key'], $limit['decay']);
        }

        return null;
    }

    private static function setting(string $key, int $default): int
    {
        $value = config('admin-mascot.help.'.$key);

        return is_int($value) && $value > 0 ? $value : $default;
    }
}
