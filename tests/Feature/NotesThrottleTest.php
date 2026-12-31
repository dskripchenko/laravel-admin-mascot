<?php

declare(strict_types=1);

it('limits the requests of the notes like the rest of the API of the mascot', function (): void {
    config(['admin-mascot.throttle' => '2,1']);
    noteTaker();

    $this->getJson(NOTES_URL.'/index')->assertOk();
    $this->getJson(NOTES_URL.'/due')->assertOk();
    $this->getJson(NOTES_URL.'/index')->assertStatus(429);
});

it('has no limit when the limit is empty', function (): void {
    config(['admin-mascot.throttle' => '']);
    noteTaker();

    foreach (range(1, 70) as $ignored) {
        $this->getJson(NOTES_URL.'/due')->assertOk();
    }
});
