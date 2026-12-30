<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * A person's own mascot settings in one panel. See the migration for what each
 * column means; null is "no choice of my own".
 *
 * @property int $id
 * @property string $owner_type
 * @property string $owner_id
 * @property string $panel
 * @property bool|null $enabled
 * @property bool|null $quiet
 * @property bool|null $paused
 * @property Carbon|null $dnd_until
 * @property string|null $corner
 * @property string|null $size
 * @property string|null $personality
 * @property list<string>|null $disabled_reactions
 * @property list<string>|null $seen
 */
final class MascotPreference extends Model
{
    protected $table = 'admin_mascot_preferences';

    protected $fillable = [
        'owner_type',
        'owner_id',
        'panel',
        'enabled',
        'quiet',
        'paused',
        'dnd_until',
        'corner',
        'size',
        'personality',
        'disabled_reactions',
        'seen',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'quiet' => 'boolean',
            'paused' => 'boolean',
            'dnd_until' => 'datetime',
            'disabled_reactions' => 'array',
            'seen' => 'array',
        ];
    }

    /**
     * The person's row in the panel, new and unsaved when there is none yet.
     */
    public static function for(Model $user, string $panel): self
    {
        /** @var self $row */
        $row = self::query()->firstOrNew([
            'owner_type' => $user->getMorphClass(),
            'owner_id' => self::ownerKey($user),
            'panel' => $panel,
        ]);

        return $row;
    }

    /**
     * The person's row, without creating anything; null when there is none or
     * when the package's migration has not been run yet.
     */
    public static function existing(?Model $user, string $panel): ?self
    {
        if ($user === null) {
            return null;
        }

        try {
            /** @var self|null $row */
            $row = self::query()
                ->where('owner_type', $user->getMorphClass())
                ->where('owner_id', self::ownerKey($user))
                ->where('panel', $panel)
                ->first();
        } catch (\Throwable) {
            return null;
        }

        return $row;
    }

    private static function ownerKey(Model $user): string
    {
        $key = $user->getKey();

        return is_int($key) || is_string($key) ? (string) $key : '';
    }
}
