<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Reactions;

/**
 * The browser and the server keep some lists apart: the reactions a person
 * may switch off, and the mascot's phrases. These tests read the TypeScript
 * sources, so that one side cannot change without the other.
 */
function frontendSource(string $file): string
{
    $source = file_get_contents(dirname(__DIR__, 2).'/resources/ts/'.$file);
    expect($source)->toBeString();

    return (string) $source;
}

/**
 * @return list<string> The quoted ids of `export const NAME = [...] as const`.
 */
function idsOfConst(string $source, string $name): array
{
    expect(preg_match('/export const '.$name.' = \[(.*?)\] as const/s', $source, $block))->toBe(1);
    preg_match_all("/'([a-z.-]+)'/", $block[1], $ids);

    return $ids[1];
}

it('lists the same reactions in the browser and on the server, in the same order', function (): void {
    $source = frontendSource('reactions.ts');

    expect(idsOfConst($source, 'REACTIONS'))->toBe(Reactions::ALL);
    expect(idsOfConst($source, 'HINTS'))->toBe(Reactions::HINTS);
});

it('has a phrase on the server for every phrase the browser knows, and no other', function (): void {
    $source = frontendSource('phrases.ts');
    expect(preg_match('/export type PhraseId =(.*?)\n\nexport type/s', $source, $block))->toBe(1);
    preg_match_all("/'([a-z.-]+)'/", $block[1], $ids);

    $server = array_keys(Illuminate\Support\Arr::dot(require dirname(__DIR__, 2).'/resources/lang/en/mascot.php'));

    expect($ids[1])->toEqualCanonicalizing($server);
});

it('reads the browser\'s last-resort texts the same as the English phrases of the server', function (): void {
    $source = frontendSource('phrases.ts');
    expect(preg_match('/const BUILT_IN: Record<PhraseId, string> = \{(.*?)\n\}/s', $source, $block))->toBe(1);
    preg_match_all("/^\s+'?([a-z.-]+)'?: '(.*)',$/m", $block[1], $pairs, PREG_SET_ORDER);

    $builtIn = [];
    foreach ($pairs as [, $key, $text]) {
        $builtIn[$key] = $text;
    }

    expect($builtIn)->toEqualCanonicalizing(
        Illuminate\Support\Arr::dot(require dirname(__DIR__, 2).'/resources/lang/en/mascot.php'),
    );
});
