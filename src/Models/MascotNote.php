<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Models;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * A personal note. The text is encrypted with the application key (the `encrypted` cast); the reminder times are not.
 * See the migration for what each column means.
 *
 * @property int $id
 * @property string $owner_type
 * @property string $owner_id
 * @property string $panel
 * @property string $body
 * @property Carbon|null $remind_at
 * @property Carbon|null $reminded_at
 */
final class MascotNote extends Model
{
    protected $table = 'admin_mascot_notes';

    protected $fillable = [
        'owner_type',
        'owner_id',
        'panel',
        'body',
        'remind_at',
        'reminded_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'body' => 'encrypted',
            'remind_at' => 'datetime',
            'reminded_at' => 'datetime',
        ];
    }

    /**
     * The notes of one person in one panel, and nobody else's: every read and write of the package starts here.
     *
     * @return Builder<self>
     */
    public static function ownedBy(Model $user, string $panel): Builder
    {
        return self::query()
            ->where('owner_type', $user->getMorphClass())
            ->where('owner_id', self::ownerKey($user))
            ->where('panel', $panel);
    }

    public static function ownerKey(Model $user): string
    {
        $key = $user->getKey();

        return is_int($key) || is_string($key) ? (string) $key : '';
    }

    /**
     * The text, or null when it cannot be read: the application key has changed since the note was written.
     */
    public function readableText(): ?string
    {
        try {
            $text = $this->getAttribute('body');
        } catch (DecryptException) {
            return null;
        }

        return is_string($text) ? $text : null;
    }
}
