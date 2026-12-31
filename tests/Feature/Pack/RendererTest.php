<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Pack\Pack;
use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Pack\PackValidator;
use Dskripchenko\LaravelAdminMascot\Pack\RendererCheck;
use Dskripchenko\LaravelAdminMascot\Pack\RendererRegistry;
use Dskripchenko\LaravelAdminMascot\Tests\Support\PackFiles;
use Dskripchenko\LaravelAdminMascot\Tests\Support\StubRenderer;

afterEach(fn () => PackFiles::clean());

const SCENE = '{"frames": 24, "name": "stub"}';

/**
 * @param  array<string, mixed>  $manifest
 */
function adapterPackDir(array $manifest = [], string $scene = SCENE): string
{
    return PackFiles::make(
        [...['renderer' => 'stub', 'files' => ['scene' => 'tiny.json']], ...$manifest],
        extra: ['tiny.json' => $scene],
    );
}

function installRenderer(?StubRenderer $renderer = null): StubRenderer
{
    $renderer ??= new StubRenderer;
    Mascot::renderers()->add($renderer);

    return $renderer;
}

/**
 * @param  list<string>  $errors
 */
function errorsMention(array $errors, string $needle): bool
{
    foreach ($errors as $error) {
        if (str_contains($error, $needle)) {
            return true;
        }
    }

    return false;
}

function useAdapterPack(array $manifest = []): void
{
    config(['admin-mascot.packs' => [adapterPackDir($manifest)], 'admin-mascot.pack' => 'tiny']);
}

describe('the registry of renderers', function (): void {
    it('holds only the built-in renderer until an adapter is installed', function (): void {
        $registry = Mascot::renderers();

        expect($registry)->toBeInstanceOf(RendererRegistry::class)
            ->and($registry->all())->toBe([])
            ->and($registry->ids())->toBe(['svg'])
            ->and($registry->get('svg'))->toBeNull();
    });

    it('is one list for the whole application', function (): void {
        installRenderer();

        expect(app(RendererRegistry::class))->toBe(Mascot::renderers())
            ->and(Mascot::renderers()->ids())->toBe(['svg', 'stub'])
            ->and(Mascot::renderers()->get('stub'))->toBeInstanceOf(StubRenderer::class);
    });

    it('names the installed renderers in order, the built-in one first', function (): void {
        installRenderer(new StubRenderer(id: 'zeta'));
        installRenderer(new StubRenderer(id: 'alpha'));

        expect(Mascot::renderers()->ids())->toBe(['svg', 'alpha', 'zeta']);
    });

    it('refuses an adapter that breaks the contract, and says why', function (StubRenderer $renderer, string $message): void {
        expect(fn () => Mascot::renderers()->add($renderer))->toThrow(InvalidArgumentException::class, $message);
    })->with([
        'the built-in id' => [new StubRenderer(id: 'svg'), 'must be 2 to 32'],
        'a capital in the id' => [new StubRenderer(id: 'Lottie'), 'must be 2 to 32'],
        'an id that is too short' => [new StubRenderer(id: 'x'), 'must be 2 to 32'],
        'an id that starts with a digit' => [new StubRenderer(id: '1d'), 'must be 2 to 32'],
        'a module on another site' => [new StubRenderer(module: 'https://evil.example/x.js'), 'must be a path of this site'],
        'a module without a scheme' => [new StubRenderer(module: '//evil.example/x.js'), 'must be a path of this site'],
        'a module that is a script' => [new StubRenderer(module: 'javascript:alert(1)'), 'must be a path of this site'],
        'a module that is not absolute' => [new StubRenderer(module: 'vendor/x.js'), 'must be a path of this site'],
        'a version with spaces' => [new StubRenderer(version: '1 0'), 'The version of the renderer'],
        'an empty version' => [new StubRenderer(version: ''), 'The version of the renderer'],
        'a capability nobody knows' => [new StubRenderer(capabilities: ['sound']), 'unknown capabilities: sound'],
        'no files' => [new StubRenderer(files: []), 'at least one file'],
        'an entry that is not a name' => [new StubRenderer(files: ['not valid' => 'json']), 'is not valid'],
        'an extension that is not one' => [new StubRenderer(files: ['scene' => '.json']), 'is not valid'],
    ]);

    it('refuses the same id twice', function (): void {
        installRenderer();

        expect(fn () => installRenderer())->toThrow(InvalidArgumentException::class, 'already registered');
    });

    it('puts the version of the adapter into the address of the module, so that an update is fetched again', function (): void {
        $registry = Mascot::renderers();
        $one = new StubRenderer(version: '1.0.0');
        $two = new StubRenderer(version: '1.0.1', module: '/vendor/stub/stub.js?x=1');

        expect($registry->moduleUrl($one))->toBe('/vendor/stub/stub.js?v=1.0.0')
            ->and($registry->moduleUrl($two))->toBe('/vendor/stub/stub.js?x=1&v=1.0.1');
    });

    it('has a stamp that changes with what is installed', function (): void {
        $empty = (new RendererRegistry)->stamp();
        $one = (new RendererRegistry)->add(new StubRenderer(version: '1.0.0'))->stamp();
        $updated = (new RendererRegistry)->add(new StubRenderer(version: '1.0.1'))->stamp();
        $same = (new RendererRegistry)->add(new StubRenderer(version: '1.0.0'))->stamp();

        expect($one)->not->toBe($empty)->and($updated)->not->toBe($one)->and($same)->toBe($one);
    });
});

describe('a pack of an installed renderer', function (): void {
    it('passes the checks of the manifest and of the renderer, and carries the renderer\'s data and no drawing', function (): void {
        installRenderer();
        $report = app(PackValidator::class)->validate(adapterPackDir());

        expect($report->errors)->toBe([])
            ->and($report->valid())->toBeTrue()
            ->and($report->svg)->toBe('')
            ->and($report->css)->toBe('')
            ->and(json_decode((string) json_encode($report->data), true))->toBe(['scene' => ['frames' => 24, 'name' => 'stub']]);
    });

    it('is refused while the adapter is not installed, naming the renderer and the ones that are', function (): void {
        $report = app(PackValidator::class)->validate(adapterPackDir());

        expect($report->valid())->toBeFalse()
            ->and(errorsMention($report->errors, 'renderer: "stub" is not installed (installed: svg)'))->toBeTrue(implode("\n", $report->errors));
    });

    it('names every installed renderer in the refusal', function (): void {
        installRenderer(new StubRenderer(id: 'other'));
        $report = app(PackValidator::class)->validate(adapterPackDir());

        expect(errorsMention($report->errors, '(installed: svg, other)'))->toBeTrue(implode("\n", $report->errors));
    });

    it('takes the pack of the built-in renderer as it did before, with no change', function (): void {
        installRenderer();
        $report = app(PackValidator::class)->validate(PackFiles::make());

        expect($report->errors)->toBe([])->and($report->svg)->toContain('<svg')->and($report->data)->toBeNull();
    });

    it('refuses a field the renderer did not declare, naming the field and the renderer', function (string $field, mixed $value): void {
        installRenderer();
        $report = app(PackValidator::class)->validate(adapterPackDir([$field => $value]));

        expect($report->valid())->toBeFalse()
            ->and(errorsMention($report->errors, $field.': the renderer "stub" does not support '.$field))->toBeTrue(implode("\n", $report->errors));
    })->with([
        'look' => ['look', ['group' => 'eyes', 'radius' => 3]],
        'moves' => ['moves', ['nod' => ['duration' => 600]]],
        'seasons' => ['seasons', ['halloween']],
        'variables' => ['variables', ['light' => ['--mascot-body' => '#fff']]],
    ]);

    it('accepts the same fields from a renderer that declared them', function (): void {
        installRenderer(new StubRenderer(capabilities: ['look', 'moves', 'seasons', 'variables']));
        $report = app(PackValidator::class)->validate(adapterPackDir([
            'moves' => ['nod' => ['duration' => 600]],
            'seasons' => ['halloween'],
            'variables' => ['light' => ['--mascot-body' => '#fff'], 'dark' => ['--mascot-body' => '#000']],
        ]));

        expect($report->errors)->toBe([]);
    });

    it('lets the fields every renderer shares through', function (): void {
        installRenderer();
        $report = app(PackValidator::class)->validate(adapterPackDir([
            'anchor' => ['x' => 0.5, 'y' => 0.2],
            'states' => ['idle' => [], 'success' => ['duration' => 900]],
            'fallbacks' => ['shrug' => ['idle']],
            'phrases' => ['en' => ['welcome' => 'Ahoy, :name']],
        ]));

        expect($report->errors)->toBe([]);
    });

    it('wants the files the renderer names, and no others', function (array $files, string $message): void {
        installRenderer();
        $report = app(PackValidator::class)->validate(adapterPackDir(['files' => $files]));

        expect(errorsMention($report->errors, $message))->toBeTrue(implode("\n", $report->errors));
    })->with([
        'the image of the built-in renderer' => [['scene' => 'tiny.json', 'image' => 'tiny.svg'], 'files.image: unknown field'],
        'no scene' => [[], 'files.scene: is required'],
        'a scene with another extension' => [['scene' => 'tiny.svg'], 'files.scene: must be a relative path inside the pack that ends in .json'],
        'a scene that climbs out' => [['scene' => '../tiny.json'], 'files.scene: must be a relative path'],
    ]);

    it('says when the file the manifest names is not there', function (): void {
        installRenderer();
        $report = app(PackValidator::class)->validate(adapterPackDir(['files' => ['scene' => 'gone.json']]));

        expect($report->valid())->toBeFalse()->and(errorsMention($report->errors, 'gone.json'))->toBeTrue(implode("\n", $report->errors));
    });

    it('is refused with the words of the renderer when it finds a fault in the file', function (): void {
        installRenderer();
        $report = app(PackValidator::class)->validate(adapterPackDir(scene: '[1, 2]'));

        expect($report->valid())->toBeFalse()
            ->and($report->errors)->toContain('scene.json: the scene is not a JSON object')
            ->and($report->data)->toBeNull();
    });

    it('is refused when the renderer throws, and nothing unchecked goes on', function (): void {
        installRenderer(new StubRenderer(checker: static fn (): RendererCheck => throw new RuntimeException('the parser fell over')));
        $report = app(PackValidator::class)->validate(adapterPackDir());

        expect($report->valid())->toBeFalse()
            ->and(errorsMention($report->errors, 'the renderer "stub" failed while checking the pack: the parser fell over'))->toBeTrue()
            ->and($report->data)->toBeNull();
    });

    it('is refused when the renderer finds nothing wrong and gives the browser nothing', function (): void {
        installRenderer(new StubRenderer(checker: static fn (): RendererCheck => new RendererCheck));
        $report = app(PackValidator::class)->validate(adapterPackDir());

        expect($report->valid())->toBeFalse()
            ->and(errorsMention($report->errors, 'gave the browser no data'))->toBeTrue();
    });

    it('does not ask the renderer about a manifest that is already wrong', function (): void {
        $asked = 0;
        installRenderer(new StubRenderer(checker: static function () use (&$asked): RendererCheck {
            $asked++;

            return RendererCheck::passed(['x' => 1]);
        }));
        $report = app(PackValidator::class)->validate(adapterPackDir(['files' => ['scene' => '../x.json']]));

        expect($report->valid())->toBeFalse()->and($asked)->toBe(0);
    });

    it('reads the data as the file wrote it: an empty object stays an object', function (): void {
        installRenderer();
        $report = app(PackValidator::class)->validate(adapterPackDir(scene: '{"layers": {}, "list": []}'));

        expect(json_encode($report->data))->toBe('{"scene":{"layers":{},"list":[]}}');
    });
});

describe('a pack of an adapter, delivered', function (): void {
    it('is listed with the pack that holds it and gives way to the built-in pack without the adapter', function (): void {
        config(['admin-mascot.packs' => [adapterPackDir()]]);
        expect(app(PackRepository::class)->get('tiny'))->toBeNull();

        installRenderer();
        app(PackRepository::class)->forget();
        $pack = app(PackRepository::class)->get('tiny');

        expect($pack)->toBeInstanceOf(Pack::class)->and($pack?->renderer())->toBe('stub');
    });

    it('is checked again by the next request when the set of adapters changes, though the folder did not', function (): void {
        config(['admin-mascot.packs' => [adapterPackDir()]]);
        expect(app(PackRepository::class)->get('tiny'))->toBeNull();

        installRenderer();
        app()->forgetInstance(PackRepository::class);

        expect(app(PackRepository::class)->get('tiny'))->not->toBeNull();
    });

    it('tells the page where the module is, by the address of the adapter\'s version, and not the pack', function (): void {
        installRenderer(new StubRenderer(version: '1.2.3'));
        useAdapterPack();
        $pack = app(PackRepository::class)->get('tiny');
        $config = test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.pack');

        expect($config)->toBe([
            'id' => 'tiny',
            'version' => '1.0.0',
            'hash' => $pack?->hash(),
            'url' => '/api/admin/mascot/pack/tiny/'.$pack?->hash(),
            'renderer' => ['id' => 'stub', 'module' => '/vendor/stub/stub.js?v=1.2.3'],
        ]);
    });

    it('does not put the renderer into the page for a pack of the built-in renderer', function (): void {
        installRenderer();
        config(['admin-mascot.packs' => [PackFiles::make()], 'admin-mascot.pack' => 'tiny']);
        $config = test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.pack');

        expect($config)->not->toHaveKey('renderer');
    });

    it('answers the pack route with the data and with no drawing, to be kept for good', function (): void {
        installRenderer();
        useAdapterPack();
        $pack = app(PackRepository::class)->get('tiny');
        $response = test()->getJson('/api/admin/mascot/pack/tiny/'.$pack?->hash())->assertOk();

        $response->assertJsonPath('success', true)
            ->assertJsonPath('payload.manifest.renderer', 'stub')
            ->assertJsonPath('payload.data.scene.frames', 24)
            ->assertJsonMissingPath('payload.svg')
            ->assertJsonMissingPath('payload.css');
        expect((string) $response->headers->get('Cache-Control'))->toContain('immutable');
    });
});
