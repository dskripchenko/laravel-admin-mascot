<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Support\PhraseBook;

/**
 * @return array<string, string|list<string>> The phrase keys of a language, flattened, with their texts or variants.
 */
function phrasesOf(string $locale): array
{
    return PhraseBook::flatten(require dirname(__DIR__, 2)."/resources/lang/{$locale}/mascot.php");
}

/**
 * @return array<string, list<string>> Every phrase of a language as a list of its variants.
 */
function variantsOf(string $locale): array
{
    return array_map(static fn (string|array $text): array => (array) $text, phrasesOf($locale));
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

it('has the same number of variants in every language', function (): void {
    expect(array_map('count', variantsOf('ru')))->toEqual(array_map('count', variantsOf('en')));
});

it('has no empty phrase', function (string $locale): void {
    foreach (variantsOf($locale) as $key => $texts) {
        foreach ($texts as $text) {
            expect(trim($text))->not->toBe('', "{$locale}: {$key} is empty");
        }
    }
})->with(['en', 'ru']);

it('puts nothing of the person in a phrase, apart from the name in the greeting and the key in the search hint', function (): void {
    $allowed = ['welcome' => ['name'], 'hint.search' => ['key']];

    foreach (['en', 'ru'] as $locale) {
        foreach (variantsOf($locale) as $key => $texts) {
            foreach ($texts as $text) {
                expect(placeholdersOf($text))->toBe($allowed[$key] ?? [], "{$locale}: {$key}");
            }
        }
    }
});

it('keeps the phrases short and calm, in every variant', function (string $locale): void {
    foreach (variantsOf($locale) as $key => $texts) {
        foreach ($texts as $text) {
            // The name or the shortcut takes its place later: count the longest it may be.
            $shown = str_replace([':name', ':key'], ['Aleksandr', 'Ctrl+K'], $text);
            expect(mb_strlen($shown))->toBeLessThanOrEqual(60, "{$locale}: {$key}: {$text}");
            expect($text)->not->toContain('!!', "{$locale}: {$key}: {$text}");
            // A remark is a line, not a paragraph: two short sentences at most (the catalogue has a few of those).
            expect(preg_match_all('/[.?!]\s+\p{Lu}/u', $text))->toBeLessThanOrEqual(1, "{$locale}: {$key}: {$text}");
        }
    }
})->with(['en', 'ru']);

it('gives the phrases with variants at least the number of variants the character needs', function (string $locale): void {
    $few = ['grumble.poke.1', 'grumble.poke.2', 'grumble.poke.3', 'grumble.quiet'];
    $single = ['error', 'danger', 'hint.search', 'notification', 'concern'];

    foreach (variantsOf($locale) as $key => $texts) {
        if (str_starts_with($key, 'menu.') || in_array($key, $single, true)) {
            expect($texts)->toHaveCount(1, "{$locale}: {$key}");
        } else {
            expect(count($texts))->toBeGreaterThanOrEqual(in_array($key, $few, true) ? 2 : 3, "{$locale}: {$key}");
        }
    }
})->with(['en', 'ru']);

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
