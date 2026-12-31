<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HintRegistry;
use Dskripchenko\LaravelAdminMascot\Help\MascotHint;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Illuminate\Http\Request;

it('is one registry for the whole application, reached through the facade', function (): void {
    Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'The cards of the clients.'));

    expect(app(HintRegistry::class))->toBe(Mascot::hints())
        ->and(array_map(static fn (MascotHint $hint): string => $hint->key(), app(HintRegistry::class)->all()))->toBe(['r/clients']);
});

it('refuses a second hint for the same key', function (): void {
    Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'One.'));

    expect(fn () => Mascot::hints()->add(MascotHint::make('r/clients', 'Clients', 'Two.')))->toThrow(InvalidArgumentException::class);
});

it('keeps a whole batch out when one of its hints is refused', function (): void {
    $registry = new HintRegistry;
    $registry->add(MascotHint::make('r/a', 'A', 'a'));

    try {
        $registry->add(MascotHint::make('r/b', 'B', 'b'), MascotHint::make('r/a', 'A', 'again'));
    } catch (InvalidArgumentException) {
        // The first of the batch is in already: registering is once, at the start, so a duplicate stops the start.
    }

    expect(array_map(static fn (MascotHint $hint): string => $hint->key(), $registry->all()))->toBe(['r/a', 'r/b']);
});

it('gives a hint only to the person who may see it', function (): void {
    $this->actingAsAdmin(permissions: [Permissions::VIEW, 'clients.view']);
    $registry = new HintRegistry;
    $registry->add(
        MascotHint::make('r/clients', 'C', 'c')->permission('clients.view'),
        MascotHint::make('r/orders', 'O', 'o')->permission('orders.view'),
        MascotHint::make('r/hidden', 'H', 'h')->visible(fn (): bool => false),
        MascotHint::make('dashboard', 'D', 'd'),
    );
    $request = Request::create('/x');

    expect($registry->visible('r/clients', $request)?->key())->toBe('r/clients')
        ->and($registry->visible('r/orders', $request))->toBeNull()
        ->and($registry->visible('r/hidden', $request))->toBeNull()
        ->and($registry->visible('r/none', $request))->toBeNull()
        ->and($registry->visibleKeys($request))->toBe(['r/clients', 'dashboard']);
});

it('asks the rule again each time: nothing is kept', function (): void {
    $this->actingAsAdmin();
    $open = true;
    $registry = new HintRegistry;
    $registry->add(MascotHint::make('r/clients', 'C', 'c')->visible(function () use (&$open): bool {
        return $open;
    }));

    expect($registry->visible('r/clients', null))->not->toBeNull();
    $open = false;
    expect($registry->visible('r/clients', null))->toBeNull()->and($registry->visibleKeys(null))->toBe([]);
});
