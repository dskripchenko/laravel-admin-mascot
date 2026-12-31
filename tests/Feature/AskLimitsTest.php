<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdminMascot\Help\AskLimits;
use Dskripchenko\Llm\Facades\Llm;

it('takes a question of 3 to 500 characters, after the blanks at the ends are cut', function (string $question): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    faqSource();

    askQuestion($question)->assertOk()->assertJsonPath('payload.answer', 'Yes.');
    $fake->assertSentCount(1);
})->with([
    'three characters' => ['why'],
    'blanks around three' => ["  why \n"],
    'five hundred characters' => [str_repeat('q', 500)],
    'five hundred and the blanks' => ['  '.str_repeat('q', 500).'  '],
    'five hundred letters of Cyrillic' => [str_repeat('я', 500)],
]);

it('refuses a question that is too short, too long or not a text, with 422, and does not call the model', function (mixed $question): void {
    $fake = Llm::fake(['mascot.help' => 'Yes.']);
    personWhoAsks();
    faqSource();

    $this->postJson(ASK_URL, ['question' => $question])->assertStatus(422)
        ->assertJsonPath('payload.errorKey', 'validation')
        ->assertJsonStructure(['payload' => ['messages' => ['question']]]);
    $fake->assertNothingSent();
})->with([
    'two characters' => ['ab'],
    'two and the blanks' => ['  ab  '],
    'nothing' => [''],
    'blanks' => ['     '],
    'five hundred and one characters' => [str_repeat('q', 501)],
    'five hundred and one letters of Cyrillic' => [str_repeat('я', 501)],
    'a list' => [['how do refunds work']],
    'a number' => [12345],
    'null' => [null],
]);

it('refuses a body with no question', function (): void {
    personWhoAsks();

    $this->postJson(ASK_URL, [])->assertStatus(422)->assertJsonStructure(['payload' => ['messages' => ['question']]]);
});

describe('the limits', function (): void {
    it('stop the sixth question in a minute, with the time to wait, and the model is not called for it', function (): void {
        $fake = Llm::fake(['mascot.help' => 'Yes.']);
        personWhoAsks();
        faqSource();

        foreach (range(1, 5) as $n) {
            askQuestion()->assertOk();
        }
        $sixth = askQuestion()->assertStatus(429);

        expect($sixth->json('payload.errorKey'))->toBe('too_many_questions')
            ->and((int) $sixth->headers->get('Retry-After'))->toBeGreaterThan(0)->toBeLessThanOrEqual(60);
        $fake->assertSentCount(5);
    });

    it('count a question that is turned away for being too short as no question', function (): void {
        Llm::fake(['mascot.help' => 'Yes.']);
        personWhoAsks();
        faqSource();

        foreach (range(1, 10) as $n) {
            $this->postJson(ASK_URL, ['question' => 'x'])->assertStatus(422);
        }
        foreach (range(1, 5) as $n) {
            askQuestion()->assertOk();
        }
        askQuestion()->assertStatus(429);
    });

    it('let the person ask again when the minute is over', function (): void {
        Llm::fake(['mascot.help' => 'Yes.']);
        personWhoAsks();
        faqSource();
        foreach (range(1, 5) as $n) {
            askQuestion()->assertOk();
        }
        askQuestion()->assertStatus(429);

        $this->travel(61)->seconds();

        askQuestion()->assertOk();
    });

    it('stop the fifty-first question in a day, though no minute is full', function (): void {
        $fake = Llm::fake(['mascot.help' => 'Yes.']);
        personWhoAsks();
        faqSource();

        foreach (range(1, 50) as $n) {
            askQuestion()->assertOk();
            if ($n % 5 === 0) {
                $this->travel(61)->seconds();
            }
        }
        $last = askQuestion()->assertStatus(429);

        expect((int) $last->headers->get('Retry-After'))->toBeGreaterThan(3600);
        $fake->assertSentCount(50);

        $this->travelTo(now()->addDay()->addSecond());
        askQuestion()->assertOk();
    });

    it('are counted for each person and for each panel', function (): void {
        $first = $this->actingAsAdmin();
        $second = Panels::current()->authModel()::query()->create(['name' => 'Second', 'email' => 'second@example.test', 'password' => 'secret']);
        $limits = app(AskLimits::class);

        foreach (range(1, 5) as $n) {
            expect($limits->hit('admin', $first))->toBeNull();
        }

        expect($limits->hit('admin', $first))->toBeInt()->toBeGreaterThan(0)
            ->and($limits->hit('admin', $second))->toBeNull()
            ->and($limits->hit('other', $first))->toBeNull();
    });

    it('follow the config file', function (): void {
        config(['admin-mascot.help.ask_per_minute' => 2]);
        Llm::fake(['mascot.help' => 'Yes.']);
        personWhoAsks();
        faqSource();

        askQuestion()->assertOk();
        askQuestion()->assertOk();
        askQuestion()->assertStatus(429);
    });

    it('cannot be switched off by a value that is not a whole number above zero', function (mixed $value): void {
        config(['admin-mascot.help.ask_per_minute' => $value]);
        Llm::fake(['mascot.help' => 'Yes.']);
        personWhoAsks();
        faqSource();

        foreach (range(1, 5) as $n) {
            askQuestion()->assertOk();
        }
        askQuestion()->assertStatus(429);
    })->with(['zero' => [0], 'negative' => [-3], 'a word' => ['many'], 'null' => [null], 'a fraction' => [2.5], 'false' => [false]]);
});
