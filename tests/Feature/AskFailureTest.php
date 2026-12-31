<?php

declare(strict_types=1);

use Dskripchenko\Llm\Exceptions\QuotaExceeded;
use Dskripchenko\Llm\Facades\Llm;
use Dskripchenko\Llm\Testing\FakeResponse;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Http;

const UNAVAILABLE = ['success' => true, 'payload' => ['answer' => null, 'reason' => 'unavailable']];

it('gives one answer whatever went wrong with the model', function (Closure $setUp): void {
    personWhoAsks();
    faqSource();
    $setUp();

    $response = askQuestion()->assertOk()->assertExactJson(UNAVAILABLE);

    expect(strtolower((string) $response->getContent()))->not->toContain('quota')->not->toContain('503')->not->toContain('route')->not->toContain('provider');
})->with([
    'the provider does not answer' => [function (): void {
        Llm::fake(['mascot.help' => FakeResponse::unavailable()]);
    }],
    'the provider refuses the request' => [function (): void {
        Llm::fake(['mascot.help' => FakeResponse::rejected(400, 'context length exceeded')]);
    }],
    'the quota is used up' => [function (): void {
        Llm::fake(['mascot.help' => new QuotaExceeded('tenant', 'main', 1000, 1000)]);
    }],
    'something else breaks' => [function (): void {
        Llm::fake(['mascot.help' => new RuntimeException('Something broke inside the client.')]);
    }],
    'there is no route for the chat' => [function (): void {
        Http::preventStrayRequests();
    }],
]);

it('keeps the panel working after a failure', function (): void {
    Llm::fake(['mascot.help' => FakeResponse::unavailable()]);
    personWhoAsks();
    faqSource();

    askQuestion()->assertOk()->assertExactJson(UNAVAILABLE);

    $this->getJson('/api/admin/system/bootstrap')->assertOk();
    $this->getJson('/api/admin/mascot_help/hint?key=r/clients')->assertNotFound();
});

it('reports the cause to the log of the application', function (): void {
    Exceptions::fake();
    Llm::fake(['mascot.help' => new QuotaExceeded('tenant', 'main', 1000, 1000)]);
    personWhoAsks();
    faqSource();

    askQuestion()->assertOk()->assertExactJson(UNAVAILABLE);

    Exceptions::assertReported(QuotaExceeded::class);
    Exceptions::assertReportedCount(1);
});

it('puts no text of the question in the log of the application', function (): void {
    $lines = [];
    Event::listen(MessageLogged::class, static function (MessageLogged $logged) use (&$lines): void {
        $lines[] = $logged->message.json_encode($logged->context).($logged->context['exception'] ?? '');
    });
    Llm::fake(['mascot.help' => FakeResponse::unavailable()]);
    personWhoAsks();
    faqSource();

    // PHP cuts a string argument in a stack trace to 15 characters, so the words that count come after them.
    askQuestion('please tell me how the refunds work, marker-Quokka-7731')->assertOk()->assertExactJson(UNAVAILABLE);

    expect($lines)->not->toBeEmpty();
    foreach ($lines as $line) {
        expect($line)->not->toContain('Quokka')->not->toContain('refunds');
    }
});
