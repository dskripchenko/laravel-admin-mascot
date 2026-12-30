<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Support;

use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Personality;
use Dskripchenko\LaravelAdminMascot\Reactions;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

/**
 * Writes a person's own settings. The browser's menu sends single changes
 * (apply); the "Mascot" screen sends the whole form (applyForm).
 */
final class Preferences
{
    /** How far ahead "do not disturb" may reach, in seconds. */
    public const DND_MAX_SECONDS = 172_800;

    public function __construct(private readonly MascotConfig $config) {}

    /**
     * The rules for the API: every key is optional, null clears a personal
     * choice and hands the decision back to the administrator. A character
     * livelier than the administrator's ceiling is refused.
     *
     * @return array<string, list<mixed>>
     */
    public static function rules(string $ceiling = Personality::DEFAULT): array
    {
        return [
            'enabled' => ['sometimes', 'nullable', 'boolean'],
            'quiet' => ['sometimes', 'nullable', 'boolean'],
            'paused' => ['sometimes', 'nullable', 'boolean'],
            'corner' => ['sometimes', 'nullable', Rule::in(MascotConfig::CORNERS)],
            'size' => ['sometimes', 'nullable', Rule::in(MascotConfig::SIZES)],
            'personality' => ['sometimes', 'nullable', Rule::in(Personality::upTo($ceiling))],
            // Epoch milliseconds; the server clamps it to the allowed range.
            'dnd_until' => ['sometimes', 'nullable', 'integer'],
            'disabled_reactions' => ['sometimes', 'nullable', 'array', 'max:'.count(Reactions::ALL)],
            'disabled_reactions.*' => ['string', Rule::in(Reactions::ALL)],
            'seen' => ['sometimes', 'nullable', 'array', 'max:'.count(Reactions::HINTS)],
            'seen.*' => ['string', Rule::in(Reactions::HINTS)],
        ];
    }

    /**
     * @param  array<string, mixed>  $changes  Only the keys that came.
     */
    public function apply(Model $user, string $panel, array $changes): MascotPreference
    {
        $row = MascotPreference::for($user, $panel);

        foreach (['enabled', 'quiet', 'paused'] as $key) {
            if (array_key_exists($key, $changes)) {
                $row->{$key} = $changes[$key] === null ? null : (bool) $changes[$key];
            }
        }
        if (array_key_exists('corner', $changes)) {
            $corner = $changes['corner'];
            $row->corner = is_string($corner) && in_array($corner, MascotConfig::CORNERS, true) ? $corner : null;
        }
        if (array_key_exists('size', $changes)) {
            $size = $changes['size'];
            $row->size = is_string($size) && in_array($size, MascotConfig::SIZES, true) ? $size : null;
        }
        if (array_key_exists('personality', $changes)) {
            $personality = $changes['personality'];
            $row->personality = is_string($personality) && in_array($personality, Personality::ALL, true) ? $personality : null;
        }
        if (array_key_exists('dnd_until', $changes)) {
            $row->dnd_until = self::dnd($changes['dnd_until']);
        }
        if (array_key_exists('disabled_reactions', $changes)) {
            $row->disabled_reactions = Reactions::only($changes['disabled_reactions'], Reactions::ALL);
        }
        if (array_key_exists('seen', $changes)) {
            // A hint once seen stays seen, whatever another tab sends later.
            $row->seen = Reactions::only(
                [...($row->seen ?? []), ...(is_array($changes['seen']) ? $changes['seen'] : [])],
                Reactions::HINTS,
            );
        }

        $row->save();

        return $row;
    }

    /**
     * The form of the "Mascot" screen. A value equal to the administrator's is
     * stored as "no choice of my own", so that a later change of the
     * administrator's value reaches the person.
     *
     * @param  array<string, mixed>  $form
     */
    public function applyForm(Model $user, string $panel, array $form): MascotPreference
    {
        $admin = $this->config->administrator($panel);
        // What the administrator's profile comes to under the ceiling: a person who picks it has made no choice of their own.
        $own = Personality::cap($admin['personality'], $admin['personality_max']);

        $changes = [
            'enabled' => ($form['enabled'] ?? true) ? null : false,
            'quiet' => ! $admin['quiet'] && ($form['quiet'] ?? false) ? true : null,
            'paused' => (bool) ($form['paused'] ?? false),
            'corner' => ($form['corner'] ?? $admin['corner']) === $admin['corner'] ? null : $form['corner'],
            'size' => ($form['size'] ?? $admin['size']) === $admin['size'] ? null : $form['size'],
            'disabled_reactions' => array_values(array_diff(
                Reactions::only($form['disabled_reactions'] ?? [], Reactions::ALL),
                $admin['disabled_reactions'],
            )),
        ];

        // A form from a browser that predates the character has no such field: keep what is stored.
        if (array_key_exists('personality', $form)) {
            $changes['personality'] = $form['personality'] === $own ? null : $form['personality'];
        }

        $dnd = $form['dnd'] ?? 'keep';
        if ($dnd === 'off') {
            $changes['dnd_until'] = null;
        } elseif ($dnd === 'hour') {
            $changes['dnd_until'] = now()->addHour()->getTimestamp() * 1000;
        } elseif ($dnd === 'day') {
            $changes['dnd_until'] = now()->endOfDay()->getTimestamp() * 1000;
        }

        return $this->apply($user, $panel, $changes);
    }

    /**
     * Back to the administrator's values. The hints already seen are kept: a
     * reset is not a reason to show them again.
     */
    public function reset(Model $user, string $panel): void
    {
        $row = MascotPreference::existing($user, $panel);
        if ($row === null) {
            return;
        }

        $row->fill([
            'enabled' => null,
            'quiet' => null,
            'paused' => null,
            'dnd_until' => null,
            'corner' => null,
            'size' => null,
            'personality' => null,
            'disabled_reactions' => null,
        ])->save();
    }

    private static function dnd(mixed $milliseconds): ?Carbon
    {
        if (! is_int($milliseconds) && ! (is_string($milliseconds) && ctype_digit($milliseconds))) {
            return null;
        }

        $until = (int) floor((int) $milliseconds / 1000);
        $now = now()->getTimestamp();
        if ($until <= $now) {
            return null;
        }

        return Carbon::createFromTimestamp(min($until, $now + self::DND_MAX_SECONDS));
    }
}
