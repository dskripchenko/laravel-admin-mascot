<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Audit\AuditLog;
use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Personality;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Support\PhraseBook;
use Illuminate\Support\Facades\Schema;

const CHARACTER_SHOW = '/api/admin/mascot_prefs/show';
const CHARACTER_UPDATE = '/api/admin/mascot_prefs/update';
const CHARACTER_RESET = '/api/admin/mascot_prefs/reset';
const CHARACTER_SCREEN = '/api/admin/mascot';

/** @param array<string, mixed> $values */
function characterSettings(array $values): void
{
    app(SettingsStorage::class)->save('mascot', $values);
}

/** @param array<string, mixed> $over */
function characterForm(array $over = []): array
{
    return [...[
        'enabled' => true, 'quiet' => false, 'paused' => false, 'corner' => 'bottom-right', 'size' => 'm',
        'personality' => 'lively', 'dnd' => 'off', 'disabled_reactions' => [],
    ], ...$over];
}

function saveCharacterScreen(array $form)
{
    return test()->postJson(CHARACTER_SCREEN.'/runMethod', ['method' => 'save', 'payload' => $form]);
}

describe('the profile a person gets', function (): void {
    it('is lively on an installation nobody has touched', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        $this->getJson(CHARACTER_SHOW)->assertOk()->assertJsonPath('payload.prefs.personality', 'lively');
        expect(app(MascotConfig::class)->defaults('admin'))->toMatchArray(['personality' => 'lively', 'personality_max' => 'lively']);
    });

    it('follows the config file, and the config of the panel over it', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        config(['admin-mascot.personality' => 'calm']);
        $this->getJson(CHARACTER_SHOW)->assertJsonPath('payload.prefs.personality', 'calm');

        config(['admin-mascot.panels.admin' => ['personality' => 'plain']]);
        $this->getJson(CHARACTER_SHOW)->assertJsonPath('payload.prefs.personality', 'plain');
    });

    it('follows the settings page over the config file', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        config(['admin-mascot.personality' => 'calm']);

        characterSettings(['personality' => 'plain']);

        $this->getJson(CHARACTER_SHOW)->assertJsonPath('payload.prefs.personality', 'plain');
    });

    it('falls back to lively on a value it does not know', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        config(['admin-mascot.personality' => 'grumpy', 'admin-mascot.personality_max' => 'loud']);

        $this->getJson(CHARACTER_SHOW)->assertJsonPath('payload.prefs.personality', 'lively');
    });

    it('is never livelier than the ceiling, whoever chose it', function (string $default, string $ceiling, ?string $own, string $expected): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality' => $default, 'personality_max' => $ceiling]);
        if ($own !== null) {
            MascotPreference::for($me, 'admin')->fill(['personality' => $own])->save();
        }

        $this->getJson(CHARACTER_SHOW)->assertOk()->assertJsonPath('payload.prefs.personality', $expected);
    })->with([
        'default above the ceiling' => ['lively', 'calm', null, 'calm'],
        'choice above the ceiling' => ['plain', 'calm', 'lively', 'calm'],
        'choice under the ceiling' => ['lively', 'calm', 'plain', 'plain'],
        'ceiling of plain' => ['lively', 'plain', 'calm', 'plain'],
        'choice over the default' => ['plain', 'lively', 'lively', 'lively'],
    ]);

    it('keeps the stored choice when the ceiling goes down, and gives it back when the ceiling goes up', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        MascotPreference::for($me, 'admin')->fill(['personality' => 'lively'])->save();

        characterSettings(['personality_max' => 'calm']);
        $this->getJson(CHARACTER_SHOW)->assertJsonPath('payload.prefs.personality', 'calm');
        expect(MascotPreference::existing($me, 'admin')?->personality)->toBe('lively');

        characterSettings(['personality_max' => 'lively']);
        $this->getJson(CHARACTER_SHOW)->assertJsonPath('payload.prefs.personality', 'lively');
    });

    it('is the administrator\'s while the personal settings are locked', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        MascotPreference::for($me, 'admin')->fill(['personality' => 'plain'])->save();
        characterSettings(['personality' => 'calm', 'lock_user_prefs' => true]);

        $this->getJson(CHARACTER_SHOW)->assertOk()->assertJsonPath('payload.prefs.personality', 'calm');
    });

    it('reaches the browser in the config of the panel', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality' => 'calm']);

        $config = $this->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot');

        expect($config['personality'])->toBe('calm');
    });
});

describe('the personal API', function (): void {
    it('saves the character of the person and gives it back', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        $this->putJson(CHARACTER_UPDATE, ['personality' => 'calm'])
            ->assertOk()
            ->assertJsonPath('payload.prefs.personality', 'calm');

        expect(MascotPreference::existing($me, 'admin')?->personality)->toBe('calm');
    });

    it('hands the choice back to the administrator with null', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality' => 'calm']);

        $this->putJson(CHARACTER_UPDATE, ['personality' => 'plain'])->assertJsonPath('payload.prefs.personality', 'plain');
        $this->putJson(CHARACTER_UPDATE, ['personality' => null])->assertOk()->assertJsonPath('payload.prefs.personality', 'calm');
    });

    it('refuses a character above the ceiling and stores nothing', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality_max' => 'calm']);

        $this->putJson(CHARACTER_UPDATE, ['personality' => 'lively'])->assertStatus(422)->assertJsonPath('payload.errorKey', 'validation')->assertJsonStructure(['payload' => ['messages' => ['personality']]]);
        $this->putJson(CHARACTER_UPDATE, ['personality' => 'calm'])->assertOk();

        expect(MascotPreference::existing($me, 'admin')?->personality)->toBe('calm');
    });

    it('refuses a character it does not know', function (mixed $value): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        $this->putJson(CHARACTER_UPDATE, ['personality' => $value])->assertStatus(422);
    })->with(['a word' => ['grumpy'], 'a number' => [2], 'a list' => [['calm']]]);

    it('takes the three new reactions to switch off', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        $this->putJson(CHARACTER_UPDATE, ['disabled_reactions' => ['poke', 'grumble', 'life']])
            ->assertOk()
            ->assertJsonPath('payload.prefs.disabled_reactions', ['life', 'grumble', 'poke']);
    });

    it('takes the switch of the seasonal looks as one more reaction, in the order of the list (SCN-138)', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        $this->putJson(CHARACTER_UPDATE, ['disabled_reactions' => ['seasons', 'poke']])
            ->assertOk()
            ->assertJsonPath('payload.prefs.disabled_reactions', ['poke', 'seasons']);

        expect(MascotPreference::existing($me, 'admin')?->disabled_reactions)->toBe(['poke', 'seasons']);
    });

    it('goes back to the administrator\'s character on a reset', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality' => 'calm']);
        MascotPreference::for($me, 'admin')->fill(['personality' => 'plain'])->save();

        $this->deleteJson(CHARACTER_RESET)->assertOk()->assertJsonPath('payload.prefs.personality', 'calm');

        expect(MascotPreference::existing($me, 'admin')?->personality)->toBeNull();
    });
});

describe('the Mascot screen', function (): void {
    it('shows the effective character and offers the profiles up to the ceiling', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality_max' => 'calm', 'personality' => 'calm']);

        $response = $this->getJson(CHARACTER_SCREEN.'/state')->assertOk();
        $encoded = json_encode($response->json(), JSON_THROW_ON_ERROR);

        expect($response->json('payload.state.personality'))->toBe('calm')
            ->and($encoded)->toContain('Calm: idle life')->toContain('Plain: as before')
            ->and($encoded)->not->toContain('Lively: also remarks');
    });

    it('offers the switch of the seasonal looks next to the other reactions, and saves it (SCN-138)', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        $encoded = json_encode($this->getJson(CHARACTER_SCREEN.'/state')->assertOk()->json(), JSON_THROW_ON_ERROR);
        saveCharacterScreen(characterForm(['disabled_reactions' => ['seasons']]))->assertOk();

        expect($encoded)->toContain('Seasonal looks and holiday remarks')
            ->and(MascotPreference::existing($me, 'admin')?->disabled_reactions)->toBe(['seasons']);
    });

    it('saves the character the person chose', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality' => 'lively']);

        saveCharacterScreen(characterForm(['personality' => 'plain']))->assertOk();

        expect(MascotPreference::existing($me, 'admin')?->personality)->toBe('plain');
    });

    it('stores nothing for the profile the administrator already gives', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        saveCharacterScreen(characterForm())->assertOk();

        expect(MascotPreference::existing($me, 'admin')?->personality)->toBeNull();
    });

    it('treats the administrator\'s profile under the ceiling as the one to follow', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality' => 'lively', 'personality_max' => 'calm']);

        saveCharacterScreen(characterForm(['personality' => 'calm']))->assertOk();

        expect(MascotPreference::existing($me, 'admin')?->personality)->toBeNull();
    });

    it('refuses a profile above the ceiling', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        characterSettings(['personality_max' => 'calm']);

        saveCharacterScreen(characterForm(['personality' => 'lively']))->assertStatus(422);

        expect(MascotPreference::existing($me, 'admin'))->toBeNull();
    });

    it('lets the form of an older browser through without a character', function (): void {
        $me = $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        MascotPreference::for($me, 'admin')->fill(['personality' => 'plain'])->save();

        $form = characterForm();
        unset($form['personality']);
        saveCharacterScreen($form)->assertOk();

        expect(MascotPreference::existing($me, 'admin')?->personality)->toBe('plain');
    });
});

describe('the administrator\'s settings page', function (): void {
    it('saves the default and the ceiling and writes the change into the audit log', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

        $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues([
            'personality' => 'calm',
            'personality_max' => 'calm',
        ])])->assertOk();

        $admin = app(MascotConfig::class)->administrator('admin');
        $entry = AuditLog::query()->where('event', 'mascot.settings.updated')->latest('id')->first();

        expect($admin)->toMatchArray(['personality' => 'calm', 'personality_max' => 'calm'])
            ->and($entry?->changes['after'] ?? [])->toMatchArray(['personality' => 'calm', 'personality_max' => 'calm'])
            ->and($entry?->changes['before'] ?? [])->toMatchArray(['personality' => 'lively', 'personality_max' => 'lively']);
    });

    it('refuses a profile it does not know', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::SETTINGS_VIEW, Permissions::SETTINGS_UPDATE]);

        $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues(['personality' => 'grumpy'])])->assertStatus(422);
        $this->postJson('/api/admin/settings_mascot/update', ['values' => settingsValues(['personality_max' => 'loud'])])->assertStatus(422);
    });
});

describe('the phrases', function (): void {
    it('go to the browser as a text, or as a list when they have variants', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);

        $en = $this->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.phrases.en');

        expect($en['error'])->toBeString()
            ->and($en['welcome'])->toBeArray()->toHaveCount(3)
            ->and($en['grumble.poke.1'])->toBeArray()->not->toBeEmpty()
            ->and($en['grumble.quiet'])->toBeArray()->not->toBeEmpty()
            ->and(array_key_exists('welcome.0', $en))->toBeFalse();
    });

    it('carry the remarks of the character only for a language that has them', function (): void {
        $this->actingAsAdmin(permissions: [Permissions::VIEW]);
        config(['admin-mascot.locales' => ['en', 'ru', 'de']]);

        $books = $this->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.phrases');
        $remarks = static fn (array $book): array => array_values(array_filter(array_keys($book), static fn (string $key): bool => str_starts_with($key, 'grumble.')));

        expect($remarks($books['en']))->not->toBeEmpty()
            ->and($remarks($books['ru']))->not->toBeEmpty()
            // German is listed but not translated: it still speaks the greeting in English, and keeps quiet of its own.
            ->and($books['de'])->toHaveKey('welcome')
            ->and($remarks($books['de']))->toBe([]);

        app('translator')->addLines(['mascot.grumble.wait' => ['Langsam.']], 'de', 'admin-mascot');
        $books = $this->getJson('/api/admin/system/bootstrap')->json('payload.extensions.mascot.phrases');

        expect($books['de']['grumble.wait'])->toBe(['Langsam.']);
    });

    it('flatten into dotted keys, and a numbered group is a group, not a list', function (): void {
        $flat = PhraseBook::flatten([
            'a' => 'one',
            'b' => ['x', 'y'],
            'c' => ['d' => ['p', 'q'], 'e' => 'z', 'n' => [1 => ['r'], 2 => ['s', 't']]],
            'skip' => [1, 2],
        ]);

        expect($flat)->toBe([
            'a' => 'one',
            'b' => ['x', 'y'],
            'c.d' => ['p', 'q'],
            'c.e' => 'z',
            'c.n.1' => ['r'],
            'c.n.2' => ['s', 't'],
        ]);
    });
});

describe('the profiles', function (): void {
    it('cap at the ceiling', function (): void {
        expect(Personality::cap('lively', 'calm'))->toBe('calm')
            ->and(Personality::cap('plain', 'calm'))->toBe('plain')
            ->and(Personality::cap('calm', 'plain'))->toBe('plain')
            ->and(Personality::cap('nonsense', 'lively'))->toBe('lively')
            ->and(Personality::upTo('plain'))->toBe(['plain'])
            ->and(Personality::upTo('calm'))->toBe(['plain', 'calm'])
            ->and(Personality::upTo('lively'))->toBe(Personality::ALL);
    });

    it('have a column to be kept in', function (): void {
        expect(Schema::hasColumn('admin_mascot_preferences', 'personality'))->toBeTrue();
    });
});
