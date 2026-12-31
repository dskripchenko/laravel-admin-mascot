<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Pack\PackValidator;
use Dskripchenko\LaravelAdminMascot\Tests\Support\PackFiles;

afterEach(fn () => PackFiles::clean());

function check(string $directory): Dskripchenko\LaravelAdminMascot\Pack\PackReport
{
    return app(PackValidator::class)->validate($directory);
}

/**
 * @param  list<string>  $errors
 */
function mentions(array $errors, string $needle): bool
{
    foreach ($errors as $error) {
        if (str_contains($error, $needle)) {
            return true;
        }
    }

    return false;
}

it('accepts the built-in pack and the smallest valid pack', function (): void {
    $ball = check(PackRepository::builtInDirectory());
    expect($ball->errors)->toBe([])
        ->and($ball->valid())->toBeTrue()
        ->and($ball->manifest['id'])->toBe('ball');

    $tiny = check(PackFiles::make());
    expect($tiny->errors)->toBe([])
        ->and($tiny->valid())->toBeTrue();
});

it('hands over a drawing rebuilt from the allowed nodes, not the source text', function (): void {
    $svg = '<?xml version="1.0"?><!-- an editor comment --><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">'
        ."\n  <!-- inside -->\n  <title>Tiny</title>\n  <rect class=\"body\" x=\"1\" y=\"2\" width=\"3\" height=\"4\"/>\n</svg>";
    $report = check(PackFiles::make(svg: $svg));

    expect($report->errors)->toBe([])
        ->and($report->svg)->toBe('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><title>Tiny</title><rect class="body" x="1" y="2" width="3" height="4"/></svg>');
});

it('refuses a folder that is not a pack', function (): void {
    expect(check('/no/such/folder')->errors[0])->toContain('is not a folder');

    $empty = PackFiles::temp();
    expect(check($empty)->errors)->toBe(['mascot.json: the file is not there']);

    $broken = PackFiles::make();
    file_put_contents($broken.'/mascot.json', '{"schema": 1,');
    expect(check($broken)->errors[0])->toContain('not valid JSON');

    file_put_contents($broken.'/mascot.json', '[1, 2]');
    expect(check($broken)->errors)->toBe(['mascot.json: the manifest must be a JSON object']);
});

it('rejects a manifest that breaks the format', function (array $manifest, string $message): void {
    $report = check(PackFiles::make($manifest));

    expect($report->valid())->toBeFalse()
        ->and(mentions($report->errors, $message))->toBeTrue(implode("\n", $report->errors));
})->with([
    'no id' => [['id' => null, 'name' => ['en' => 'Tiny']], 'id: is required'],
    'a bad id' => [['id' => 'Tiny Pack'], 'id: must be 2 to 32'],
    'schema 2' => [['schema' => 2], 'schema: version 2 is not supported'],
    'schema as text' => [['schema' => '1'], 'schema: must be an integer'],
    'no english name' => [['name' => ['ru' => 'Малыш']], 'name.en: is required'],
    'a bad language' => [['name' => ['en' => 'Tiny', 'Russian' => 'Малыш']], 'name.Russian: is not a language code'],
    'no version' => [['version' => null], 'version: is required'],
    'not semver' => [['version' => 'one'], 'version: must be a semantic version'],
    'no author' => [['author' => null], 'author: is required'],
    'no licence' => [['license' => null], 'license: is required'],
    'a bad licence' => [['license' => 'my own <b>'], 'license: must be the SPDX'],
    'a renderer nobody installed' => [['renderer' => 'lottie'], 'renderer: "lottie" is not installed (installed: svg)'],
    'another renderer nobody installed' => [['renderer' => 'canvas'], 'renderer: "canvas" is not installed (installed: svg)'],
    'a renderer that is not a name' => [['renderer' => 7], 'renderer: must be the id of a renderer (installed: svg)'],
    'a look that is not known' => [['seasons' => ['easter']], 'seasons: "easter" is not a known look'],
    'a look twice' => [['seasons' => ['halloween', 'halloween']], 'seasons: lists a look twice'],
    'no looks in the list' => [['seasons' => []], 'seasons: must be a list of the looks the pack draws'],
    'looks as an object' => [['seasons' => ['a' => 'halloween']], 'seasons: must be a list of the looks the pack draws'],
    'no states' => [['states' => null], 'states: is required'],
    'no idle' => [['states' => ['thinking' => []]], 'states.idle: is required'],
    'an unknown state' => [['states' => ['idle' => [], 'dancing' => []]], 'states.dancing: unknown state'],
    'an unknown field in a state' => [['states' => ['idle' => ['script' => 'alert(1)']]], 'states.idle.script: unknown field'],
    'a bad duration' => [['states' => ['idle' => [], 'success' => ['duration' => 5]]], 'states.success.duration'],
    'an unknown field' => [['onload' => 'alert(1)'], 'onload: unknown field'],
    'a path that climbs out' => [['files' => ['image' => '../tiny.svg', 'styles' => 'tiny.css']], 'files.image: must be a relative path'],
    'an absolute path' => [['files' => ['image' => '/etc/passwd.svg', 'styles' => 'tiny.css']], 'files.image: must be a relative path'],
    'a wrong extension' => [['files' => ['image' => 'tiny.png', 'styles' => 'tiny.css']], 'files.image: must be a relative path'],
    'no styles' => [['files' => ['image' => 'tiny.svg']], 'files.styles: is required'],
    'a tiny size' => [['size' => ['width' => 4, 'height' => 96]], 'size.width'],
    'an anchor out of range' => [['anchor' => ['x' => 2, 'y' => 0.5]], 'anchor.x'],
    'an unknown pose' => [['moves' => ['dance' => ['duration' => 500]]], 'moves.dance: unknown pose'],
    'a pose that is too long' => [['moves' => ['yawn' => ['duration' => 3000]]], 'moves.yawn.duration'],
    'a pose without duration' => [['moves' => ['yawn' => []]], 'moves.yawn.duration: is required'],
    'a chain for a drawn state' => [['fallbacks' => ['idle' => ['sleep']]], 'fallbacks.idle: the pack draws this state'],
    'a chain to an unknown state' => [['fallbacks' => ['shrug' => ['dancing']]], '"dancing" is not a known state'],
    'a chain that loops' => [['fallbacks' => ['shrug' => ['lost'], 'lost' => ['shrug']]], 'the chain leads back'],
    'a state that replaces itself' => [['fallbacks' => ['shrug' => ['shrug']]], 'its own replacement'],
    'an empty chain' => [['fallbacks' => ['shrug' => []]], 'must be a list of 1 to 8 states'],
    'variables without dark' => [['variables' => ['light' => ['--mascot-body' => '#fff']]], 'variables.dark: is required'],
    'a variable outside the namespace' => [['variables' => ['light' => ['--body' => '#fff'], 'dark' => ['--body' => '#000']]], 'a name must start with --mascot-'],
    'a url in a variable' => [['variables' => ['light' => ['--mascot-body' => 'url(https://evil.test/x)'], 'dark' => ['--mascot-body' => '#000']]], 'with no url()'],
    'variables that differ' => [['variables' => ['light' => ['--mascot-body' => '#fff'], 'dark' => ['--mascot-accent' => '#000']]], 'has no --mascot-body that light has'],
    'an unknown phrase' => [['phrases' => ['en' => ['bogus' => 'Hi']]], 'phrases.en.bogus: unknown phrase'],
    'a menu label as a phrase' => [['phrases' => ['en' => ['menu.hide' => 'Go away']]], 'phrases.en.menu.hide: unknown phrase'],
    'too many variants' => [['phrases' => ['en' => ['error' => array_fill(0, 9, 'Oops')]]], 'must be a text or a list of 1 to 8 texts'],
    'a phrase that is too long' => [['phrases' => ['en' => ['error' => str_repeat('a', 161)]]], 'every text must be 1 to 160 characters'],
]);

it('accepts the optional parts of a manifest', function (): void {
    $report = check(PackFiles::make([
        'name' => ['en' => 'Tiny', 'ru' => 'Малыш'],
        'anchor' => ['x' => 0.5, 'y' => 0.2],
        'look' => ['group' => 'eyes', 'radius' => 3],
        'moves' => ['yawn' => ['duration' => 1500]],
        'states' => ['idle' => [], 'success' => ['duration' => 1200]],
        'fallbacks' => ['shrug' => ['success', 'idle'], 'lost' => ['shrug']],
        'variables' => ['light' => ['--mascot-body' => '#18181b', '--mascot-size' => '12px'], 'dark' => ['--mascot-body' => 'rgb(0 0 0 / 50%)', '--mascot-size' => '12px']],
        'phrases' => ['en' => ['error' => ['Oops', 'Not again'], 'grumble.wait' => 'Hm.'], 'ru' => ['welcome' => 'Привет, :name']],
    ]));

    expect($report->errors)->toBe([]);
});

it('wants the pupils group of the manifest to exist in the drawing', function (): void {
    $report = check(PackFiles::make(['look' => ['group' => 'pupils', 'radius' => 3]]));

    expect($report->errors)->toBe(['mascot.json: look.group: the drawing has no element with the id "pupils"']);
});

it('refuses the files a manifest names when they are missing', function (): void {
    $directory = PackFiles::make();
    unlink($directory.'/tiny.css');

    expect(check($directory)->errors)->toBe(['tiny.css: the file is not there']);
});

it('keeps the limits of the sizes', function (): void {
    $svg = check(PackFiles::make(svg: str_replace('</svg>', '<!-- '.str_repeat('x', 101 * 1024).' --></svg>', PackFiles::SVG)));
    expect(mentions($svg->errors, 'tiny.svg: the file is'))->toBeTrue()
        ->and(mentions($svg->errors, 'the limit is 100 KB'))->toBeTrue();

    $css = check(PackFiles::make(css: '/* '.str_repeat('x', 51 * 1024).' */'.PackFiles::CSS));
    expect(mentions($css->errors, 'the limit is 50 KB'))->toBeTrue();

    $whole = PackFiles::make();
    file_put_contents($whole.'/extra.bin', str_repeat('x', 200 * 1024));
    file_put_contents($whole.'/extra2.bin', str_repeat('x', 100 * 1024));
    expect(mentions(check($whole)->errors, 'the pack is'))->toBeTrue()
        ->and(mentions(check($whole)->errors, 'the limit is 300 KB'))->toBeTrue();

    $many = PackFiles::make();
    for ($i = 0; $i < 65; $i++) {
        file_put_contents($many.'/file'.$i.'.txt', 'x');
    }
    expect(mentions(check($many)->errors, 'files, the limit is 64'))->toBeTrue();
});

it('refuses a symbolic link inside a pack, and lets dot files be', function (): void {
    $directory = PackFiles::make();
    $outside = PackFiles::temp();
    file_put_contents($outside.'/secret.svg', PackFiles::SVG);
    symlink($outside.'/secret.svg', $directory.'/link.svg');
    file_put_contents($directory.'/.DS_Store', 'x');

    expect(check($directory)->errors)->toBe(['link.svg: a symbolic link is not allowed inside a pack']);

    $swapped = PackFiles::make(['id' => 'swapped']);
    unlink($swapped.'/tiny.svg');
    symlink($outside.'/secret.svg', $swapped.'/tiny.svg');
    expect(mentions(check($swapped)->errors, 'symbolic link'))->toBeTrue();
});
