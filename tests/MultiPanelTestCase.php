<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests;

use Dskripchenko\LaravelAdmin\Http\AdminApi;
use Dskripchenko\LaravelAdminMascot\Tests\Fixtures\ClientApi;
use Dskripchenko\LaravelAdminMascot\Tests\Fixtures\ClientMascotPlugin;
use Dskripchenko\LaravelAdminMascot\Tests\Fixtures\ClientUser;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Two panels: the default `admin` with the mascot's own plugin, and `client` with the subclass a
 * project writes for a second panel. The config is set before the providers boot, so that the
 * guards, the routes and the API versions come up the regular way.
 */
abstract class MultiPanelTestCase extends TestCase
{
    protected function defineAdditionalEnvironment($app): void
    {
        parent::defineAdditionalEnvironment($app);

        $app['config']->set('admin.panels', [
            'client' => [
                'path' => 'client',
                'auth' => [
                    'strategy' => 'dedicated',
                    'guard' => 'client',
                    'provider' => 'mascot_test_clients',
                    'model' => ClientUser::class,
                    'table' => 'mascot_test_client_users',
                    'password_broker' => 'mascot_test_clients',
                ],
                'api' => ClientApi::class,
                'plugins' => [ClientMascotPlugin::class],
            ],
        ]);
    }

    protected function setUp(): void
    {
        parent::setUp();

        if (! Schema::hasTable('mascot_test_client_users')) {
            Schema::create('mascot_test_client_users', function (Blueprint $table): void {
                $table->id();
                $table->string('name');
                $table->string('email')->unique();
                $table->string('password');
                $table->boolean('enabled')->default(true);
                $table->timestamps();
            });
        }

        ClientUser::$granted = [];
        ClientApi::clearCache();
        AdminApi::clearCache();
    }
}
