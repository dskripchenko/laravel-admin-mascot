<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Http\AdminApi;
use Dskripchenko\LaravelAdminMascot\MascotPlugin;
use Dskripchenko\LaravelApi\Services\Linter\LintIssue;
use Dskripchenko\LaravelApi\Services\Linter\OpenApiLinter;

/**
 * @return array<string, mixed>
 */
function mascotSpec(): array
{
    AdminApi::clearCache();

    return json_decode(json_encode(AdminApi::getOpenApiConfig('admin'), JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
}

it('hands the panel the controllers of the personal settings and of the help', function (): void {
    $controllers = (new MascotPlugin)->apiControllers();

    expect(array_keys($controllers))->toBe(['mascot_prefs', 'mascot_help', 'mascot_notes'])
        ->and(array_keys($controllers['mascot_prefs']['actions']))->toBe(['show', 'update', 'reset']);
});

it('keeps the key clear of the screen and of the settings page of the mascot', function (): void {
    $key = array_key_first((new MascotPlugin)->apiControllers());

    expect(AdminApi::getPreparedMethods()['controllers'])->toHaveKey($key);
    // The core fails the start on a taken key, so this registers without a clash: the screen is `mascot`, the page `settings_mascot`.
    expect($key)->not->toBe(Dskripchenko\LaravelAdminMascot\Screens\MascotScreen::slug())
        ->and($key)->not->toBe('settings_'.Dskripchenko\LaravelAdminMascot\Settings\MascotSettings::slug());
});

it('lists the actions in the OpenAPI document of the panel', function (): void {
    $paths = mascotSpec()['paths'];

    expect($paths)->toHaveKeys(['/admin/mascot_prefs/show', '/admin/mascot_prefs/update', '/admin/mascot_prefs/reset'])
        ->and($paths['/admin/mascot_prefs/show'])->toHaveKey('get')
        ->and($paths['/admin/mascot_prefs/update'])->toHaveKey('put')
        ->and($paths['/admin/mascot_prefs/reset'])->toHaveKey('delete');
    expect($paths['/admin/mascot_prefs/update']['put']['security'])->toBe([['AdminSession' => []]]);
});

it('describes what update takes', function (): void {
    $put = mascotSpec()['paths']['/admin/mascot_prefs/update']['put'];
    $body = array_values($put['requestBody']['content'])[0]['schema'];

    expect(array_keys($body['properties']))->toBe([
        'enabled', 'quiet', 'paused', 'corner', 'size', 'personality', 'dnd_until', 'disabled_reactions', 'seen',
    ])->and($body['required'] ?? [])->toBe([]);
});

it('passes the linter of the API', function (): void {
    AdminApi::clearCache();

    $issues = (new OpenApiLinter)->lintVersionList(['admin' => AdminApi::class]);

    expect(array_map(
        static fn (LintIssue $i): string => "{$i->severity} {$i->rule} {$i->where}: {$i->message}",
        $issues,
    ))->toBe([]);
});
