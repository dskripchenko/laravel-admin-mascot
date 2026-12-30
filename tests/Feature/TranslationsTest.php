<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Permissions;

/**
 * @return array<string, string> The phrase keys of a language, flattened, with their texts.
 */
function phrasesOf(string $locale): array
{
    return Illuminate\Support\Arr::dot(require dirname(__DIR__, 2)."/resources/lang/{$locale}/mascot.php");
}

/** @return list<string> */
function placeholdersOf(string $text): array
{
    preg_match_all('/:([a-z_]+)/i', $text, $found);
    sort($found[1]);

    return $found[1];
}

/**
 * Every text of the kind a person reads in a payload of the panel.
 *
 * @return list<string>
 */
function readableTexts(mixed $node, array $keys = ['title', 'help', 'label', 'description', 'confirm', 'content', 'message', 'text']): array
{
    $out = [];
    if (! is_array($node)) {
        return $out;
    }
    foreach ($node as $key => $value) {
        if (is_string($value) && in_array($key, $keys, true) && trim($value) !== '') {
            $out[] = $value;
        } else {
            $out = [...$out, ...readableTexts($value, $keys)];
        }
    }

    return $out;
}

it('has the same phrases in every language', function (): void {
    expect(array_keys(phrasesOf('ru')))->toEqualCanonicalizing(array_keys(phrasesOf('en')));
});

it('has no empty phrase', function (string $locale): void {
    foreach (phrasesOf($locale) as $key => $text) {
        expect(trim($text))->not->toBe('', "{$locale}: {$key} is empty");
    }
})->with(['en', 'ru']);

it('puts nothing of the person in a phrase, apart from the name in the greeting and the key in the search hint', function (): void {
    $allowed = ['welcome' => ['name'], 'hint.search' => ['key']];

    foreach (['en', 'ru'] as $locale) {
        foreach (phrasesOf($locale) as $key => $text) {
            expect(placeholdersOf($text))->toBe($allowed[$key] ?? [], "{$locale}: {$key}");
        }
    }
});

it('keeps the settings and the screen in Russian, down to the last label', function (): void {
    $me = $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::SETTINGS_VIEW]);
    $headers = ['X-Admin-Locale' => 'ru'];
    $texts = [];

    $texts[] = readableTexts($this->getJson('/api/admin/settings_mascot/meta', $headers)->assertOk()->json());
    $texts[] = readableTexts($this->getJson('/api/admin/mascot/state', $headers)->assertOk()->json());
    app(SettingsStorage::class)->save('mascot', ['lock_user_prefs' => true]);
    $texts[] = readableTexts($this->getJson('/api/admin/mascot/state', $headers)->assertOk()->json());
    $texts[] = readableTexts($this->getJson('/api/admin/system/permissions', $headers)->assertOk()->json('payload'));
    $texts[] = readableTexts($this->getJson('/api/admin/system/menu', $headers)->assertOk()->json('payload'));
    unset($me);

    $texts = array_values(array_unique(array_merge(...$texts)));
    $english = array_values(array_filter($texts, static fn (string $text): bool => preg_match('/\p{Cyrillic}/u', $text) !== 1));

    expect($texts)->not->toBeEmpty()->and($english)->toBe([]);
});
