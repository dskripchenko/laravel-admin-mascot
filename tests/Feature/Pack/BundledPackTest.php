<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Pack\Pack;
use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Pack\PackValidator;

const SEASON_LOOKS = ['new-year', 'valentines-day', 'defenders-day', 'womens-day', 'programmers-day', 'halloween'];

function builtInReport(): Dskripchenko\LaravelAdminMascot\Pack\PackReport
{
    return app(PackValidator::class)->validate(PackRepository::builtInDirectory());
}

describe('the built-in character, with its seasonal looks (CHR-14, SCN-143)', function (): void {
    it('passes the same check as the pack of an author, and draws with the built-in renderer', function (): void {
        $report = builtInReport();

        expect($report->errors)->toBe([])
            ->and($report->pack(Pack::CONFIG)?->renderer())->toBe('svg')
            ->and($report->manifest['license'] ?? null)->toBe('MIT');
    });

    it('says which looks it draws, the six of the closed list', function (): void {
        expect(builtInReport()->manifest['seasons'] ?? null)->toBe(SEASON_LOOKS);
    });

    it('draws every look as a group of its own and shows it by the attribute of the host', function (string $look): void {
        $report = builtInReport();

        expect($report->svg)->toContain('class="season s-'.$look.'"')
            ->and($report->css)->toContain('svg[data-season="'.$look.'"] .s-'.$look);
    })->with(SEASON_LOOKS);

    it('keeps every look hidden until its season', function (): void {
        expect(builtInReport()->css)->toMatch('/\.season\s*\{\s*opacity:\s*0/');
    });

    it('keeps the files within the budget of the built-in pack, 30 KB gzip (PRF-03)', function (): void {
        $size = 0;
        foreach (glob(PackRepository::builtInDirectory().'/*') ?: [] as $file) {
            $size += strlen((string) gzencode((string) file_get_contents($file), 9));
        }

        expect($size)->toBeLessThan(30 * 1024);
    });
});
