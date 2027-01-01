<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Http\AdminApi;
use Dskripchenko\LaravelAdmin\Http\OpenApi\ScreenCommandSchema;
use Dskripchenko\LaravelAdminMascot\Screens\MascotScreen;
use Dskripchenko\LaravelApi\Services\Linter\LintIssue;
use Dskripchenko\LaravelApi\Services\Linter\OpenApiLinter;

/**
 * `runMethod` serves every screen, so the reference learns what a command
 * reads from the docblock of its method.
 */
it('describes every command of the settings screen', function (): void {
    expect(ScreenCommandSchema::undeclared(MascotScreen::class))->toBe([]);
});

it('says what saving reads', function (): void {
    AdminApi::clearCache();
    $spec = json_decode(json_encode(AdminApi::getOpenApiConfig('admin'), JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
    $content = $spec['paths']['/admin/'.MascotScreen::slug().'/runMethod']['post']['requestBody']['content'];
    $body = array_values($content)[0]['schema'];

    expect($body['properties']['method']['enum'])->toBe(['reset', 'save']);
    $save = collect($body['oneOf'])->firstWhere('title', 'save');

    expect(array_keys($save['properties']['payload']['properties']))->toBe([
        'enabled', 'quiet', 'paused', 'corner', 'size', 'personality', 'dnd', 'disabled_reactions',
    ])->and($save['properties']['payload']['required'])->toBe(['corner', 'size'])
        ->and($save['properties']['payload']['properties']['corner']['enum'])->toBe(['bottom-right', 'bottom-left', 'top-right', 'top-left']);
});

it('keeps the linter quiet about the screen commands', function (): void {
    AdminApi::clearCache();

    $issues = (new OpenApiLinter)->lintVersionList(['admin' => AdminApi::class]);

    expect(array_map(
        static fn (LintIssue $i): string => "{$i->severity} {$i->rule} {$i->where}: {$i->message}",
        $issues,
    ))->toBe([]);
});
