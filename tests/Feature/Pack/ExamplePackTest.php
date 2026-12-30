<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Pack\Pack;
use Dskripchenko\LaravelAdminMascot\Pack\PackValidator;

it('keeps the example pack of the guide valid', function (): void {
    $report = app(PackValidator::class)->validate(dirname(__DIR__, 3).'/docs/examples/pebble');
    $pack = $report->pack(Pack::CONFIG);

    expect($report->errors)->toBe([])
        ->and($pack?->id())->toBe('pebble')
        ->and($pack?->name('ru'))->toBe('Камешек')
        ->and($pack?->phrases())->toHaveKeys(['en', 'ru']);
});
