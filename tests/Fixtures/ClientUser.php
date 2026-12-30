<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests\Fixtures;

use Illuminate\Foundation\Auth\User;

/**
 * A person of the second panel. The shared-strategy contract asks for hasAccess(); this one
 * holds whatever permissions the test hands it.
 */
final class ClientUser extends User
{
    /** @var list<string> */
    public static array $granted = [];

    protected $table = 'mascot_test_client_users';

    protected $guarded = [];

    protected $hidden = ['password'];

    public function hasAccess(string $permission): bool
    {
        return in_array($permission, self::$granted, true) || in_array('*', self::$granted, true);
    }
}
