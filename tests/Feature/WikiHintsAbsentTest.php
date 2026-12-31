<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HintResolver;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;
use Dskripchenko\LaravelAdminMascot\Help\WikiHints;
use Dskripchenko\LaravelAdminMascot\Permissions;

/*
 * Without laravel-admin-wiki: the hints of the code work as they always did. The tests that have the wiki run in
 * processes of their own (WikiHintsTest), so the service of the wiki does not exist in this one.
 */
it('does not see a wiki that is not installed', function (): void {
    $user = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

    expect(class_exists('Dskripchenko\\LaravelAdminWiki\\Services\\PageHelp'))->toBeFalse();
    expect(app(WikiHints::class)->available())->toBeFalse()
        ->and(app(WikiHints::class)->keys($user))->toBe([])
        ->and(app(WikiHints::class)->hint('r/clients', $user))->toBeNull();
});

it('serves the hints of the code with no error', function (): void {
    $user = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
    Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'The cards.'));

    $resolver = app(HintResolver::class);

    expect($resolver->keys(null, $user))->toBe(['r/clients'])
        ->and($resolver->card('r/clients', null, $user))->toBe(['title' => 'Clients', 'text' => 'The cards.', 'url' => null, 'point' => null])
        ->and($resolver->card('r/orders', null, $user))->toBeNull();
    $this->getJson('/api/admin/mascot_help/hint?key=r/clients')->assertOk()->assertJsonPath('payload.title', 'Clients');
});

it('gives nobody a card, and no key, when nobody is signed in', function (): void {
    Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'The cards.'));
    $resolver = app(HintResolver::class);

    expect($resolver->keys(null, null))->toBe([])->and($resolver->card('r/clients', null, null))->toBeNull();
});
