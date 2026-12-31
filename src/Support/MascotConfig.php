<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Support;

use Dskripchenko\LaravelAdmin\Permission\PermissionCheck;
use Dskripchenko\LaravelAdmin\Settings\SettingsRegistry;
use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Pack\ManifestValidator;
use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Personality;
use Dskripchenko\LaravelAdminMascot\Reactions;
use Dskripchenko\LaravelAdminMascot\Settings\MascotSettings;
use Illuminate\Database\Eloquent\Model;

/**
 * Puts together what the mascot does in a panel, layer by layer:
 *
 *   config/admin-mascot.php  <  config's `panels.{id}`  <  the administrator's
 *   settings page (admin_settings)  <  the person's own settings.
 *
 * The `enabled` key of the config, top level or per panel, is a switch the
 * settings page cannot turn back on. A person's own settings count only while
 * the administrator has not locked them.
 *
 * @phpstan-type Thresholds array{thinking_ms: int, long_wait_ms: int, sleep_ms: int}
 * @phpstan-type Administrator array{enabled: bool, show_on_login: bool, quiet: bool, lock_user_prefs: bool, corner: string, size: string, personality: string, personality_max: string, pack: string, disabled_reactions: list<string>, signal_phrases: bool, lens: bool, notes: bool, thresholds: Thresholds}
 * @phpstan-type Effective array{enabled: bool, show_on_login: bool, quiet: bool, quiet_forced: bool, paused: bool, hidden_until: int|null, corner: string, size: string, personality: string, disabled_reactions: list<string>, signal_phrases: bool, lens: bool, seen: list<string>, locked: bool, thresholds: Thresholds}
 */
final class MascotConfig
{
    public const CORNERS = ['bottom-right', 'bottom-left', 'top-right', 'top-left'];

    public const SIZES = ['s', 'm', 'l'];

    /** The bounds and the default of each threshold, in milliseconds: [min, max, default]. */
    public const THRESHOLDS = [
        'thinking_ms' => [100, 60_000, 1_200],
        'long_wait_ms' => [1_000, 600_000, 8_000],
        'sleep_ms' => [10_000, 86_400_000, 300_000],
    ];

    public function __construct(
        private readonly SettingsRegistry $registry,
        private readonly SettingsStorage $storage,
    ) {}

    /**
     * The values the config files give a panel, before any settings page.
     *
     * @return Administrator
     */
    public function defaults(string $panel): array
    {
        $base = (array) config('admin-mascot', []);
        $override = config('admin-mascot.panels.'.$panel);

        return $this->normalize(is_array($override) ? array_replace_recursive($base, $override) : $base);
    }

    /**
     * The values the administrator has settled on for a panel.
     *
     * @return Administrator
     */
    public function administrator(string $panel): array
    {
        $config = $this->defaults($panel);
        $stored = $this->stored($panel);

        $raw = $config;
        foreach (['enabled', 'show_on_login', 'quiet', 'lock_user_prefs', 'corner', 'size', 'personality', 'personality_max', 'pack', 'disabled_reactions', 'lens'] as $key) {
            if (array_key_exists($key, $stored)) {
                $raw[$key] = $stored[$key];
            }
        }
        foreach (array_keys(self::THRESHOLDS) as $key) {
            if (array_key_exists($key, $stored)) {
                $raw['thresholds'][$key] = $stored[$key];
            }
        }

        $out = $this->normalize($raw);
        $out['enabled'] = $config['enabled'] && $out['enabled'];

        return $out;
    }

    /**
     * What the browser of a person gets; without a person, the administrator's
     * values alone.
     *
     * @return Effective
     */
    public function effective(string $panel, ?Model $user): array
    {
        $admin = $this->administrator($panel);
        $row = $user === null || $admin['lock_user_prefs'] ? null : MascotPreference::existing($user, $panel);

        $until = $row?->dnd_until;
        $hiddenUntil = $until !== null && $until->isFuture() ? $until->getTimestamp() * 1000 : null;

        $corner = $row?->corner;
        $size = $row?->size;
        // The ceiling wins over everything: the person's choice, the administrator's own default.
        $own = $row?->personality;
        $personality = Personality::cap(
            is_string($own) && in_array($own, Personality::ALL, true) ? $own : $admin['personality'],
            $admin['personality_max'],
        );

        $disabled = Reactions::only(
            [...$admin['disabled_reactions'], ...($row->disabled_reactions ?? [])],
            Reactions::ALL,
        );

        return [
            'enabled' => $admin['enabled'] && ($row->enabled ?? true),
            'show_on_login' => $admin['show_on_login'],
            'quiet' => $admin['quiet'] || ($row->quiet ?? false),
            'quiet_forced' => $admin['quiet'],
            'paused' => $row->paused ?? false,
            'hidden_until' => $hiddenUntil,
            'corner' => in_array($corner, self::CORNERS, true) ? $corner : $admin['corner'],
            'size' => in_array($size, self::SIZES, true) ? $size : $admin['size'],
            'personality' => $personality,
            'disabled_reactions' => $disabled,
            'signal_phrases' => $admin['signal_phrases'],
            // The remarks about speed need the switch of the administrator, the right of the person and no choice of the person against them.
            'lens' => $admin['lens']
                && $user !== null
                && ! in_array('lens', $disabled, true)
                && PermissionCheck::allows(Permissions::LENS, $user),
            'seen' => Reactions::only($row->seen ?? [], Reactions::HINTS),
            'locked' => $admin['lock_user_prefs'],
            'thresholds' => $admin['thresholds'],
        ];
    }

    /**
     * The settings page of a panel: its slug is the group in admin_settings.
     */
    public function settingsSlug(string $panel): string
    {
        foreach ($this->registry->all($panel) as $slug => $class) {
            if (is_a($class, MascotSettings::class, true)) {
                return $slug;
            }
        }

        return MascotSettings::slug();
    }

    /**
     * @return array<string, mixed>
     */
    private function stored(string $panel): array
    {
        try {
            return $this->storage->all($this->settingsSlug($panel));
        } catch (\Throwable) {
            // The core's settings table is not there yet: nothing is stored.
            return [];
        }
    }

    /** The id of a pack, or the built-in one when the value is not an id at all. */
    private function packId(mixed $value): string
    {
        return is_string($value) && preg_match(ManifestValidator::ID, $value) === 1 ? $value : PackRepository::BUILT_IN;
    }

    /**
     * @param  array<array-key, mixed>  $raw
     * @return Administrator
     */
    private function normalize(array $raw): array
    {
        $thresholds = is_array($raw['thresholds'] ?? null) ? $raw['thresholds'] : [];
        $number = static function (string $key) use ($thresholds): int {
            [$min, $max, $default] = self::THRESHOLDS[$key];
            $value = $thresholds[$key] ?? $default;

            return is_numeric($value) ? max($min, min($max, (int) $value)) : $default;
        };

        $corner = $raw['corner'] ?? null;
        $size = $raw['size'] ?? null;

        return [
            'enabled' => (bool) ($raw['enabled'] ?? true),
            'show_on_login' => (bool) ($raw['show_on_login'] ?? false),
            'quiet' => (bool) ($raw['quiet'] ?? false),
            'lock_user_prefs' => (bool) ($raw['lock_user_prefs'] ?? false),
            'corner' => in_array($corner, self::CORNERS, true) ? $corner : 'bottom-right',
            'size' => in_array($size, self::SIZES, true) ? $size : 'm',
            'personality' => Personality::normalize($raw['personality'] ?? null),
            'personality_max' => Personality::normalize($raw['personality_max'] ?? null),
            'pack' => $this->packId($raw['pack'] ?? null),
            'disabled_reactions' => Reactions::only($raw['disabled_reactions'] ?? [], Reactions::ALL),
            'signal_phrases' => (bool) ($raw['signal_phrases'] ?? false),
            'lens' => (bool) ($raw['lens'] ?? false),
            // Read from the config file only (NTE-09): where personal notes are kept is a decision about the installation.
            'notes' => (bool) ($raw['notes'] ?? true),
            'thresholds' => [
                'thinking_ms' => $number('thinking_ms'),
                'long_wait_ms' => $number('long_wait_ms'),
                'sleep_ms' => $number('sleep_ms'),
            ],
        ];
    }
}
