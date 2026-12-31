<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Facades\Mascot;
use Dskripchenko\LaravelAdminMascot\Help\HelpSource;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Tests\MultiPanelTestCase;
use Dskripchenko\LaravelAdminMascot\Tests\TestCase;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Testing\TestResponse;

pest()->extend(TestCase::class)->in('Feature');
pest()->extend(MultiPanelTestCase::class)->in('Panels');

/**
 * What the settings page of the mascot saves, every field with its default; a test changes the keys it is about.
 *
 * @param  array<string, mixed>  $over
 * @return array<string, mixed>
 */
function settingsValues(array $over = []): array
{
    return [...[
        'enabled' => true,
        'show_on_login' => false,
        'corner' => 'bottom-right',
        'size' => 'm',
        'pack' => 'ball',
        'personality' => 'lively',
        'personality_max' => 'lively',
        'quiet' => false,
        'lens' => false,
        'lock_user_prefs' => false,
        'thinking_ms' => 1200,
        'long_wait_ms' => 8000,
        'sleep_ms' => 300000,
        'disabled_reactions' => [],
    ], ...$over];
}

const ASK_URL = '/api/admin/mascot_help/ask';

/** Switches the question on and signs in a person who may ask. Returns the person. */
function personWhoAsks(array $permissions = []): Model&Authenticatable
{
    config(['admin-mascot.help.ask' => true]);

    return test()->actingAsAdmin(permissions: [Permissions::VIEW, Permissions::ASK, ...$permissions]);
}

/**
 * Gives the mascot one source of the project that finds the same excerpts for every question.
 *
 * @param  list<array{title: string, text: string, url?: string|null}>|null  $passages
 */
function faqSource(?array $passages = null, string $key = 'faq'): void
{
    $passages ??= [['title' => 'Refunds', 'text' => 'A refund is made within five days.', 'url' => '/screens/faq/refunds']];

    Mascot::sources()->add(HelpSource::make($key)->using(static fn (): array => $passages));
}

/** @param  array<string, string>  $headers */
function askQuestion(string $question = 'how do refunds work', ?string $screen = null, array $headers = []): TestResponse
{
    return test()->postJson(ASK_URL, ['question' => $question] + ($screen === null ? [] : ['key' => $screen]), $headers);
}

const NOTES_URL = '/api/admin/mascot_notes';

/** Signs in a person who may see the mascot, and so use the notes. Returns the person. */
function noteTaker(array $permissions = []): Model&Authenticatable
{
    return test()->actingAsAdmin(permissions: [Permissions::VIEW, ...$permissions]);
}

/** What the page tells the browser about the notes: the address and whether a reminder waits, or null. */
function notesConfig(): mixed
{
    return test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.notes');
}

/** The one body every refusal of the notes has, so that nothing tells why. */
function notesNotFound(): array
{
    return ['success' => false, 'payload' => ['errorKey' => 'not_found', 'message' => 'Not found']];
}

/** Signs in somebody else: the core ties the session to the person who signed in first, so the session starts afresh. */
function anotherNoteTaker(array $permissions = []): Model&Authenticatable
{
    test()->flushSession();

    return noteTaker($permissions);
}

/** Saves a note through the API. */
function saveNote(string $text, ?string $remindAt = null): TestResponse
{
    return test()->postJson(NOTES_URL.'/store', ['text' => $text] + ($remindAt === null ? [] : ['remind_at' => $remindAt]));
}

/** A moment for a reminder as the browser sends it: UTC, ISO 8601, counted from now. */
function noteTime(string $modify = '+1 hour'): string
{
    return now()->modify($modify)->utc()->format('Y-m-d\TH:i:s\Z');
}

/** Whether the browser of the person is told to offer the question. */
function askIsOffered(): bool
{
    return test()->getJson('/api/admin/system/bootstrap')->assertOk()->json('payload.extensions.mascot.help.ask');
}
