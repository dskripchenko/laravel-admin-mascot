<?php

declare(strict_types=1);

use Dskripchenko\Llm\Models\Provider;
use Dskripchenko\Llm\Models\Route;
use Dskripchenko\Llm\Purpose;
use Illuminate\Support\Facades\Http;

/*
 * The cloud is closed by laravel-llm: a provider that is a cloud one has to be enabled by the administrator. The
 * mascot has no lock of its own, so this runs the real routing and fakes only the network.
 */
function cloudRoute(): Provider
{
    $provider = Provider::query()->create(['name' => 'openai', 'base_url' => 'https://api.cloud.test/v1', 'is_cloud' => true]);
    Route::query()->create(['purpose' => Purpose::Chat, 'provider_id' => $provider->id, 'model' => 'gpt', 'scenario' => 'mascot.help']);

    return $provider;
}

function completionBody(string $content): array
{
    return [
        'id' => 'chatcmpl-1',
        'object' => 'chat.completion',
        'choices' => [['index' => 0, 'message' => ['role' => 'assistant', 'content' => $content], 'finish_reason' => 'stop']],
        'usage' => ['prompt_tokens' => 10, 'completion_tokens' => 5, 'total_tokens' => 15],
    ];
}

it('does not reach a cloud provider that the administrator has not enabled, and answers that it is unavailable', function (): void {
    Http::preventStrayRequests();
    Http::fake(['*' => Http::response(completionBody('From the cloud.'))]);
    personWhoAsks();
    faqSource();
    cloudRoute();

    askQuestion()->assertOk()->assertExactJson(['success' => true, 'payload' => ['answer' => null, 'reason' => 'unavailable']]);

    Http::assertNothingSent();
});

it('answers the same question once the administrator has enabled the cloud provider', function (): void {
    Http::fake(['api.cloud.test/*' => Http::response(completionBody('From the cloud.'))]);
    personWhoAsks();
    faqSource();
    $provider = cloudRoute();

    askQuestion()->assertOk()->assertJsonPath('payload.reason', 'unavailable');
    $provider->forceFill(['cloud_enabled' => true])->save();

    askQuestion()->assertOk()->assertJsonPath('payload.answer', 'From the cloud.');
    Http::assertSentCount(1);
    Http::assertSent(static fn ($request): bool => str_starts_with($request->url(), 'https://api.cloud.test/v1/'));
});

it('does not send the excerpts anywhere when no excerpt is found, cloud or not', function (): void {
    Http::preventStrayRequests();
    Http::fake(['*' => Http::response(completionBody('From the cloud.'))]);
    personWhoAsks();
    cloudRoute()->forceFill(['cloud_enabled' => true])->save();

    askQuestion('how do I brew coffee')->assertOk()->assertJsonPath('payload.reason', 'no_sources');

    Http::assertNothingSent();
});
