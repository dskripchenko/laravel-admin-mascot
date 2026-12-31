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

/**
 * The phrases a language must have: all of them, but for the remarks of the character in a language whose remarks a
 * native speaker has not read yet (CHR-09, O-23).
 *
 * @return list<string>
 */
function requiredIn(string $locale): array
{
    $keys = array_keys(phrasesOf('en'));

    return in_array($locale, ['de', 'zh'], true)
        ? array_values(array_filter($keys, static fn (string $key): bool => ! str_starts_with($key, 'grumble.') && ! str_starts_with($key, 'season.')))
        : $keys;
}

it('has the same phrases in every language', function (string $locale): void {
    expect(array_keys(phrasesOf($locale)))->toEqualCanonicalizing(requiredIn($locale));
})->with(['ru', 'de', 'zh']);

it('has the same number of variants in every language', function (string $locale): void {
    $english = array_map('count', variantsOf('en'));

    expect(array_map('count', variantsOf($locale)))->toEqual(array_intersect_key($english, array_flip(requiredIn($locale))));
})->with(['ru', 'de', 'zh']);

it('leaves the remarks of the character in German and Chinese until a native speaker has read them', function (string $locale): void {
    expect(array_filter(array_keys(phrasesOf($locale)), static fn (string $key): bool => str_starts_with($key, 'grumble.') || str_starts_with($key, 'season.')))->toBe([]);
})->with(['de', 'zh']);

it('has no empty phrase', function (string $locale): void {
    foreach (variantsOf($locale) as $key => $texts) {
        foreach ($texts as $text) {
            expect(trim($text))->not->toBe('', "{$locale}: {$key} is empty");
        }
    }
})->with(['en', 'ru', 'de', 'zh']);

it('puts nothing of the person in a phrase, apart from the name in the greeting and the key in the search hint', function (): void {
    // The remark about speed carries numbers and nothing else: the time, the number of queries.
    $allowed = [
        'welcome' => ['name'], 'hint.search' => ['key'],
        'lens.line' => ['parts', 'server', 'total'], 'lens.short' => ['server', 'total'], 'lens.db' => ['time'],
        'lens.db-count' => ['count', 'time'], 'lens.http' => ['time'], 'lens.seconds' => ['n'], 'lens.millis' => ['n'],
    ];

    foreach (['en', 'ru', 'de', 'zh'] as $locale) {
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
            // The card of a question and the remark about speed explain more than a remark of the character does.
            $long = str_starts_with($key, 'ask.') || str_starts_with($key, 'lens.');
            expect(mb_strlen($shown))->toBeLessThanOrEqual($long ? 140 : 60, "{$locale}: {$key}: {$text}");
            expect($text)->not->toContain('!!', "{$locale}: {$key}: {$text}");
            // A remark is a line, not a paragraph: two short sentences at most (the catalogue has a few of those).
            expect(preg_match_all('/[.?!]\s+\p{Lu}/u', $text))->toBeLessThanOrEqual(1, "{$locale}: {$key}: {$text}");
        }
    }
})->with(['en', 'ru', 'de', 'zh']);

it('gives the phrases with variants at least the number of variants the character needs', function (string $locale): void {
    $few = ['grumble.poke.1', 'grumble.poke.2', 'grumble.poke.3', 'grumble.quiet'];
    foreach (['new-year', 'valentines-day', 'defenders-day', 'womens-day', 'programmers-day', 'halloween'] as $season) {
        $few[] = "season.{$season}.greeting";
        $few[] = "season.{$season}.poke";
    }
    $single = ['error', 'danger', 'hint.search', 'notification', 'concern'];

    foreach (variantsOf($locale) as $key => $texts) {
        if (str_starts_with($key, 'menu.') || str_starts_with($key, 'help.') || str_starts_with($key, 'ask.') || str_starts_with($key, 'lens.') || in_array($key, $single, true)) {
            expect($texts)->toHaveCount(1, "{$locale}: {$key}");
        } else {
            expect(count($texts))->toBeGreaterThanOrEqual(in_array($key, $few, true) ? 2 : 3, "{$locale}: {$key}");
        }
    }
})->with(['en', 'ru', 'de', 'zh']);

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

/**
 * The readable texts of the settings page, the screen, the permissions and the menu in the language of the header.
 *
 * @return list<string>
 */
function panelTextsIn(string $locale): array
{
    $headers = ['X-Admin-Locale' => $locale];
    $texts = [];

    $texts[] = readableTexts(test()->getJson('/api/admin/settings_mascot/meta', $headers)->assertOk()->json());
    $texts[] = readableTexts(test()->getJson('/api/admin/mascot/state', $headers)->assertOk()->json());
    app(SettingsStorage::class)->save('mascot', ['lock_user_prefs' => true]);
    $texts[] = readableTexts(test()->getJson('/api/admin/mascot/state', $headers)->assertOk()->json());
    app(SettingsStorage::class)->save('mascot', ['lock_user_prefs' => false]);
    $texts[] = readableTexts(test()->getJson('/api/admin/system/permissions', $headers)->assertOk()->json('payload'));
    $texts[] = readableTexts(test()->getJson('/api/admin/system/menu', $headers)->assertOk()->json('payload'));

    return array_values(array_unique(array_merge(...$texts)));
}

it('keeps the labels of the panel in every language one for one with the Russian ones', function (string $locale): void {
    $dir = dirname(__DIR__, 2).'/resources/lang';
    $russian = json_decode((string) file_get_contents("{$dir}/ru.json"), true, 512, JSON_THROW_ON_ERROR);
    $labels = json_decode((string) file_get_contents("{$dir}/{$locale}.json"), true, 512, JSON_THROW_ON_ERROR);

    expect(array_keys($labels))->toBe(array_keys($russian));
    foreach ($labels as $source => $text) {
        expect(trim($text))->not->toBe('', "{$locale}: {$source}");
        expect(placeholdersOf($text))->toBe(placeholdersOf($source), "{$locale}: {$source}");
    }
})->with(['de', 'zh']);

it('keeps the settings and the screen in German and in Chinese, down to the last label', function (string $locale): void {
    config(['admin.ui.available_locales' => ['ru', 'en', 'de', 'zh']]);
    $this->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::SETTINGS_VIEW]);
    $sources = array_keys(json_decode((string) file_get_contents(dirname(__DIR__, 2)."/resources/lang/{$locale}.json"), true, 512, JSON_THROW_ON_ERROR));

    // Not texts of this package: the name of the built-in pack, and the title the core gives to every confirmation
    // (the core translates it only into the languages it ships).
    $foreign = ['Ball (0.2.0)', 'Подтверждение'];

    $texts = array_values(array_diff(panelTextsIn($locale), $foreign));
    $untranslated = array_values(array_filter(
        $texts,
        static fn (string $text): bool => in_array($text, $sources, true) || ($locale === 'zh' && preg_match('/\p{Han}/u', $text) !== 1),
    ));

    expect($texts)->not->toBeEmpty()->and($untranslated)->toBe([]);
})->with(['de', 'zh']);
