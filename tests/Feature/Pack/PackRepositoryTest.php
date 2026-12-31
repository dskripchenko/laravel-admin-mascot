<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Pack\Pack;
use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Pack\PackValidator;
use Dskripchenko\LaravelAdminMascot\Tests\Support\PackFiles;
use Illuminate\Support\Facades\Log;

afterEach(fn () => PackFiles::clean());

function repository(?string $installed = null): PackRepository
{
    return new PackRepository(app(PackValidator::class), $installed ?? PackFiles::temp().'/none.json');
}

it('has the built-in pack and nothing else by default', function (): void {
    $repository = repository();

    expect(array_keys($repository->all()))->toBe(['ball'])
        ->and($repository->get('ball')?->source)->toBe(Pack::BUILT_IN)
        ->and($repository->problems())->toBe([])
        ->and($repository->get('nothing'))->toBeNull();
});

it('finds the packs of the config: a pack, or a folder of packs', function (): void {
    $folder = PackFiles::temp();
    PackFiles::make(['id' => 'forest', 'name' => ['en' => 'Forest', 'ru' => 'Лес']], parent: $folder);
    PackFiles::make(['id' => 'ocean'], parent: $folder);
    $single = PackFiles::make(['id' => 'desert']);
    config(['admin-mascot.packs' => [$folder, $single]]);

    $repository = repository();

    expect(array_keys($repository->all()))->toBe(['ball', 'forest', 'ocean', 'desert'])
        ->and($repository->get('forest')?->source)->toBe(Pack::CONFIG)
        ->and($repository->get('forest')?->name('ru'))->toBe('Лес')
        ->and($repository->get('forest')?->name('de'))->toBe('Forest')
        ->and($repository->get('ocean')?->name('ru'))->toBe('Tiny')
        ->and($repository->problems())->toBe([]);
});

it('resolves a relative path against the project', function (): void {
    $relative = 'storage/mascot-test-'.bin2hex(random_bytes(4));
    $absolute = base_path($relative);
    PackFiles::make(['id' => 'rel'], parent: $absolute);
    config(['admin-mascot.packs' => [$relative]]);

    try {
        expect(array_keys(repository()->all()))->toBe(['ball', 'rel']);
    } finally {
        PackFiles::clean();
        @rmdir($absolute);
    }
});

it('leaves out a pack with a problem and says why', function (): void {
    Log::spy();
    $bad = PackFiles::make(['id' => 'broken'], css: '.body { position: fixed; }');
    $missing = PackFiles::temp().'/nothing-here';
    config(['admin-mascot.packs' => [$bad, $missing]]);

    $repository = repository();

    expect(array_keys($repository->all()))->toBe(['ball'])
        ->and($repository->problems())->toHaveCount(2)
        ->and($repository->problems()[0]['errors'][0])->toContain('tiny.css:1: the property position is not allowed')
        ->and($repository->problems()[0]['source'])->toBe(Pack::CONFIG)
        ->and($repository->problems()[1]['errors'])->toBe(['"'.$missing.'" is not a folder']);

    Log::shouldHaveReceived('warning')->twice();
});

it('keeps the first pack of an id and the id of the built-in one', function (): void {
    $first = PackFiles::make(['id' => 'twin']);
    $second = PackFiles::make(['id' => 'twin']);
    $ball = PackFiles::make(['id' => 'ball']);
    config(['admin-mascot.packs' => [$first, $second, $ball]]);

    $repository = repository();

    expect(array_keys($repository->all()))->toBe(['ball', 'twin'])
        ->and($repository->get('twin')?->directory)->toBe(realpath($first))
        ->and($repository->get('ball')?->source)->toBe(Pack::BUILT_IN)
        ->and($repository->problems()[0]['errors'][0])->toContain('"twin" is already used by the pack in')
        ->and($repository->problems()[1]['errors'][0])->toContain('"ball" belongs to the pack that ships with the package');
});

it('finds the packs that installed packages name', function (): void {
    $vendor = PackFiles::temp();
    $root = $vendor.'/acme/skin';
    PackFiles::make(['id' => 'acme-skin'], parent: $root.'/resources/mascot');
    PackFiles::make(['id' => 'stolen'], parent: $vendor.'/other');
    mkdir($vendor.'/composer', 0777, true);
    file_put_contents($vendor.'/composer/installed.json', json_encode(['packages' => [
        ['name' => 'acme/skin', 'install-path' => '../acme/skin', 'extra' => ['admin-mascot' => ['packs' => ['resources/mascot', '../../other/stolen', 'no/such']]]],
        ['name' => 'acme/plain', 'install-path' => '../acme/plain', 'extra' => ['laravel' => ['providers' => []]]],
        ['name' => 'acme/odd', 'install-path' => '../acme/odd', 'extra' => ['admin-mascot' => ['packs' => 'resources']]],
    ]]));

    $repository = repository($vendor.'/composer/installed.json');

    expect(array_keys($repository->all()))->toBe(['ball', 'acme-skin'])
        ->and($repository->get('acme-skin')?->source)->toBe(Pack::COMPOSER);
});

it('puts the packs of the config before those of packages', function (): void {
    $vendor = PackFiles::temp();
    PackFiles::make(['id' => 'shared'], parent: $vendor.'/acme/skin/mascot');
    mkdir($vendor.'/composer', 0777, true);
    file_put_contents($vendor.'/composer/installed.json', json_encode(['packages' => [
        ['name' => 'acme/skin', 'install-path' => '../acme/skin', 'extra' => ['admin-mascot' => ['packs' => ['mascot']]]],
    ]]));
    config(['admin-mascot.packs' => [PackFiles::make(['id' => 'shared'])]]);

    $repository = repository($vendor.'/composer/installed.json');

    expect($repository->get('shared')?->source)->toBe(Pack::CONFIG)
        ->and($repository->problems()[0]['source'])->toBe(Pack::COMPOSER);
});

it('reads the real installed.json of the project without failing', function (): void {
    $repository = new PackRepository(app(PackValidator::class));

    expect(array_keys($repository->all()))->toBe(['ball']);
});

it('looks at the disk again when a file changes, and keeps the answer until then', function (): void {
    $directory = PackFiles::make(['id' => 'moving']);
    config(['admin-mascot.packs' => [$directory]]);
    $repository = repository();
    expect($repository->get('moving')?->css)->toBe(PackFiles::CSS);

    file_put_contents($directory.'/tiny.css', '.body { fill: red; }');
    expect($repository->get('moving')?->css)->toBe(PackFiles::CSS);

    $repository->forget();
    expect($repository->get('moving')?->css)->toBe('.body { fill: red; }');

    file_put_contents($directory.'/tiny.css', '.body { position: fixed; }');
    $repository->forget();
    expect($repository->get('moving'))->toBeNull()
        ->and($repository->problems())->toHaveCount(1);
});

it('gives a pack its name, phrases, stamp and what the browser fetches', function (): void {
    $directory = PackFiles::make([
        'id' => 'chatty',
        'phrases' => ['en' => ['error' => ['Oops', 'Again?'], 'welcome' => 'Hi'], 'ru' => ['error' => 'Ой']],
    ]);
    config(['admin-mascot.packs' => [$directory]]);
    $pack = repository()->get('chatty');

    expect($pack)->not->toBeNull()
        ->and($pack?->version())->toBe('1.0.0')
        ->and($pack?->phrases())->toBe(['en' => ['error' => ['Oops', 'Again?'], 'welcome' => 'Hi'], 'ru' => ['error' => 'Ой']])
        ->and($pack?->hash())->toMatch('/^[0-9a-f]{12}$/')
        ->and($pack?->payload())->toHaveKeys(['manifest', 'svg', 'css'])
        ->and($pack?->payload()['svg'])->toStartWith('<svg xmlns="http://www.w3.org/2000/svg"');

    $plain = repository()->get('ball');
    expect($plain?->phrases())->toBe([])
        ->and($plain?->hash())->not->toBe($pack?->hash());
});

it('runs mascot:validate on a folder', function (): void {
    $good = PackFiles::make(['id' => 'fine']);
    $this->artisan('mascot:validate', ['path' => $good])
        ->expectsOutputToContain('The pack "fine" 1.0.0 is valid: 1 state, ')
        ->assertExitCode(0);

    $bad = PackFiles::make(['id' => 'bad', 'author' => null], css: ".body { position: fixed; }\n.eye { filter: blur(1px); }");
    $this->artisan('mascot:validate', ['path' => $bad])
        ->expectsOutputToContain('mascot.json: author: is required')
        ->expectsOutputToContain('tiny.css:1: the property position is not allowed')
        ->expectsOutputToContain('tiny.css:2: the property filter is not allowed')
        ->expectsOutputToContain('3 problems')
        ->assertExitCode(1);

    $this->artisan('mascot:validate', ['path' => '/no/such/folder'])
        ->expectsOutputToContain('1 problem')
        ->assertExitCode(1);
});

it('validates the built-in pack from the command line too', function (): void {
    $this->artisan('mascot:validate', ['path' => PackRepository::builtInDirectory()])
        ->expectsOutputToContain('The pack "ball" 0.2.0 is valid: 14 states')
        ->assertExitCode(0);
});
