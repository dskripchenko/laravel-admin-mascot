<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Tests\Support\PackFiles;

afterEach(fn () => PackFiles::clean());

/** @return array<string, mixed> What the panel's shell hands the script about the pack. */
function bootstrapPack(): array
{
    return test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.pack');
}

function useProjectPack(array $manifest = [], ?string $css = null): string
{
    $directory = PackFiles::make($manifest, css: $css);
    config(['admin-mascot.packs' => [$directory], 'admin-mascot.pack' => $manifest['id'] ?? 'tiny']);

    return $directory;
}

function packUrl(string $id, string $hash): string
{
    return '/api/admin/mascot/pack/'.$id.'/'.$hash;
}

describe('what the shell hands the script', function (): void {
    it('names the built-in pack alone, the runtime carries it', function (): void {
        expect(bootstrapPack())->toBe(['id' => 'ball']);
    });

    it('says where to fetch a pack of the project, with a stamp of its content', function (): void {
        useProjectPack();
        $pack = app(PackRepository::class)->get('tiny');

        expect($pack)->not->toBeNull()
            ->and(bootstrapPack())->toBe([
                'id' => 'tiny',
                'version' => '1.0.0',
                'hash' => $pack?->hash(),
                'url' => packUrl('tiny', (string) $pack?->hash()),
            ]);
    });

    it('changes the stamp when the pack changes', function (): void {
        $directory = useProjectPack();
        $before = bootstrapPack()['hash'];

        file_put_contents($directory.'/tiny.css', '.body { fill: red; }');
        app(PackRepository::class)->forget();

        expect(bootstrapPack()['hash'])->not->toBe($before);
    });

    it('gives way to the built-in pack when the chosen one is gone or failed the check', function (string $case): void {
        if ($case === 'unknown') {
            config(['admin-mascot.pack' => 'not-installed']);
        } else {
            useProjectPack(css: '.body { position: fixed; }');
        }

        expect(bootstrapPack())->toBe(['id' => 'ball']);
    })->with(['unknown', 'broken']);

    it('takes anything but an id for the built-in pack', function (): void {
        config(['admin-mascot.pack' => '../../etc/passwd']);

        expect(bootstrapPack())->toBe(['id' => 'ball']);
    });

    it('lets one panel have a pack of its own', function (): void {
        $directory = PackFiles::make();
        config(['admin-mascot.packs' => [$directory], 'admin-mascot.panels.admin.pack' => 'tiny']);

        expect(bootstrapPack()['id'])->toBe('tiny');
    });
});

describe('the pack route', function (): void {
    it('hands a guest the checked pack, to be kept for good', function (): void {
        useProjectPack();
        $pack = app(PackRepository::class)->get('tiny');
        $response = $this->getJson(packUrl('tiny', (string) $pack?->hash()))->assertOk();

        $response->assertJsonPath('success', true)
            ->assertJsonPath('payload.manifest.id', 'tiny')
            ->assertJsonPath('payload.css', PackFiles::CSS)
            ->assertHeaderMissing('Set-Cookie');
        $cache = (string) $response->headers->get('Cache-Control');
        expect($cache)->toContain('public')->toContain('immutable')->toContain('max-age=31536000')
            ->and($response->headers->get('X-Content-Type-Options'))->toBe('nosniff')
            ->and($response->json('payload.svg'))->toContain('<svg')->not->toContain('<script');
    });

    it('hands over the cleaned drawing, not the file as it lies in the folder', function (): void {
        $source = str_replace('<rect', '<!-- a note for the author --><rect', PackFiles::SVG);
        config(['admin-mascot.packs' => [PackFiles::make(['id' => 'noted'], svg: $source)]]);
        $pack = app(PackRepository::class)->get('noted');

        $svg = (string) $this->getJson(packUrl('noted', (string) $pack?->hash()))->assertOk()->json('payload.svg');

        expect($source)->toContain('a note for the author')->and($svg)->toContain('<rect')->not->toContain('a note for the author');
    });

    it('answers 404 to a stamp that is not the pack\'s own, an unknown id and a pack that failed the check', function (): void {
        $good = useProjectPack();
        $hash = (string) app(PackRepository::class)->get('tiny')?->hash();
        $bad = PackFiles::make(['id' => 'broken'], css: '.body { position: fixed; }');
        config(['admin-mascot.packs' => [$good, $bad]]);

        $this->getJson(packUrl('tiny', str_repeat('0', 12)))->assertNotFound()->assertJsonPath('success', false);
        $this->getJson(packUrl('nothing', $hash))->assertNotFound();
        $this->getJson(packUrl('broken', $hash))->assertNotFound();
        // The shape of the URL is checked before anything is looked up.
        $this->getJson(packUrl('tiny', 'ABCDEF123456'))->assertNotFound();
        $this->getJson(packUrl('..%2f..', $hash))->assertNotFound();
    });

    it('does not tell a stale stamp from a missing pack', function (): void {
        $directory = useProjectPack();
        $old = (string) app(PackRepository::class)->get('tiny')?->hash();
        file_put_contents($directory.'/tiny.css', '.body { fill: red; }');
        app(PackRepository::class)->forget();

        $this->getJson(packUrl('tiny', $old))->assertNotFound();
        $this->getJson(packUrl('tiny', (string) app(PackRepository::class)->get('tiny')?->hash()))->assertOk();
    });

    it('limits how often one address asks', function (): void {
        useProjectPack();
        $url = packUrl('tiny', (string) app(PackRepository::class)->get('tiny')?->hash());

        for ($i = 0; $i < 120; $i++) {
            $this->getJson($url)->assertOk();
        }
        $this->getJson($url)->assertStatus(429);
    });
});

describe('the settings page', function (): void {
    function packField(): array
    {
        $fields = test()->getJson('/api/admin/settings_mascot/meta')->assertOk()->json('payload.fields');

        return collect($fields)->firstWhere('name', 'pack') ?? [];
    }

    /** @return array<string, string> The options of the pack field, by id. */
    function packOptions(array $headers = []): array
    {
        $fields = test()->getJson('/api/admin/settings_mascot/meta', $headers)->assertOk()->json('payload.fields');

        return collect(collect($fields)->firstWhere('name', 'pack')['attributes']['options'] ?? [])->pluck('label', 'value')->all();
    }

    it('offers the packs that passed the check, by name in the language of the panel', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);
        useProjectPack(['name' => ['en' => 'Tiny', 'ru' => 'Малыш']]);

        expect(packOptions())->toBe(['ball' => 'Ball (0.1.0)', 'tiny' => 'Tiny (1.0.0)'])
            ->and(packOptions(['X-Admin-Locale' => 'ru']))->toBe(['ball' => 'Шарик (0.1.0)', 'tiny' => 'Малыш (1.0.0)'])
            ->and(packField()['defaultValue'])->toBe('tiny');
    });

    it('says which pack was left out and why, and that the chosen one is gone', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW]);
        $broken = PackFiles::make(['id' => 'broken'], css: '.body { position: fixed; }');
        config(['admin-mascot.packs' => [$broken], 'admin-mascot.pack' => 'broken']);

        $help = (string) packField()['help'];
        expect($help)->toContain('Left out')->toContain('broken: tiny.css:1')
            ->toContain('The chosen pack "broken" is not available')
            ->and(packField()['defaultValue'])->toBe('ball')
            ->and(array_keys(packOptions()))->toBe(['ball']);
    });

    it('saves the choice and the panel follows it', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);
        useProjectPack();
        config(['admin-mascot.pack' => 'ball']);
        expect(bootstrapPack())->toBe(['id' => 'ball']);

        $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues(['pack' => 'tiny'])])->assertOk();

        expect(bootstrapPack()['id'])->toBe('tiny');
    });

    it('refuses a pack that is not on offer', function (string $id): void {
        $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

        $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues(['pack' => $id])])->assertStatus(422);
    })->with(['an unknown id' => 'nothing', 'a path' => '../x', 'an empty one' => '']);
});
