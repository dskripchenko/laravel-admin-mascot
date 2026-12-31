<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Tests;

use Dskripchenko\LaravelAdmin\Testing\Concerns\ActsAsAdmin;
use Dskripchenko\LaravelAdmin\Testing\PackageTestCase;
use Dskripchenko\LaravelAdminMascot\MascotServiceProvider;
use Dskripchenko\Llm\LlmServiceProvider;

abstract class TestCase extends PackageTestCase
{
    use ActsAsAdmin;

    protected function additionalProviders(): array
    {
        // laravel-llm is a suggested package; the answers of the language model are tested through its fake.
        return [MascotServiceProvider::class, LlmServiceProvider::class];
    }

    /**
     * The core's base case runs on an in-memory SQLite; the package's tests run
     * on PostgreSQL (STACK-03), the connection coming from the environment.
     */
    protected function defineAdditionalEnvironment($app): void
    {
        $app['config']->set('database.connections.testing', [
            'driver' => 'pgsql',
            'host' => env('DB_HOST', '127.0.0.1'),
            'port' => env('DB_PORT', '5432'),
            'database' => env('DB_DATABASE', 'mascot_test'),
            'username' => env('DB_USERNAME', 'postgres'),
            'password' => env('DB_PASSWORD', 'postgres'),
            'charset' => 'utf8',
            'prefix' => '',
            'search_path' => 'public',
            'sslmode' => 'prefer',
        ]);
        $app['config']->set('cache.default', 'array');
    }
}
