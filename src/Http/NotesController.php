<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Dskripchenko\LaravelAdmin\Demo\DemoMode;
use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdminMascot\Models\MascotNote;
use Dskripchenko\LaravelAdminMascot\Notes\NoteBook;
use Dskripchenko\LaravelAdminMascot\Notes\NoteText;
use Dskripchenko\LaravelApi\Controllers\ApiController;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * A person's own notes (NTE-01 to NTE-14, ADR-010). Everything is about the person behind the session: there is no
 * person in the URL, the text and the identifiers travel in the body of a request (never in the address), and a note
 * of somebody else is the same 404 as one that does not exist. The panel serves it as the controller `mascot_notes`
 * (MascotPlugin::apiControllers()).
 *
 * Notes switched off, a person who may not use them and a database without the table are all the same 404, so that
 * the answer tells nothing about the installation.
 */
final class NotesController extends ApiController
{
    /** The English text of every refusal; the panel translates them. */
    private const MESSAGES = [
        'note_title_empty' => 'The first line of the note is its title and cannot be empty.',
        'note_title_long' => 'The title (the first line) is longer than :max characters.',
        'note_too_long' => 'The note is longer than :max characters.',
        'note_text_invalid' => 'The text of the note is not valid.',
        'notes_limit' => 'You already have :max notes. Delete one to add another.',
        'remind_in_past' => 'The reminder time must be in the future.',
        'remind_too_far' => 'The reminder time is too far ahead.',
        'remind_invalid' => 'The reminder time is not valid.',
    ];

    public function __construct(private readonly NoteBook $book) {}

    /**
     * Returns the notes of the person, the newest change first, with the words of the card in the language of the
     * request.
     *
     * A note whose text cannot be read (the application key has changed) has `unreadable` set and no text.
     *
     * @output object $payload
     * @output array $payload.notes Objects with id, title, text, remind_at (UTC), reminded and unreadable
     * @output integer $payload.limit How many notes a person may keep
     * @output integer $payload.title_max The longest title, in characters
     * @output integer $payload.text_max The longest note, in characters
     * @output object $payload.texts The words of the card and of the reminders
     *
     * @security AdminSession
     */
    public function index(): JsonResponse
    {
        $gate = $this->gate();
        if ($gate instanceof JsonResponse) {
            return $gate;
        }

        return $this->success([
            'notes' => $this->book->list($gate, Panels::current()->id),
            'limit' => NoteText::LIMIT,
            'title_max' => NoteText::TITLE_MAX,
            'text_max' => NoteText::TEXT_MAX,
            'texts' => $this->book->texts(app()->getLocale()),
        ]);
    }

    /**
     * Returns the reminders that have not been handed over: the server's time and, per reminder, the identifier of
     * the note and the time. No text of any note is in it.
     *
     * @output object $payload
     * @output string $payload.now The server's time, UTC
     * @output array $payload.reminders Objects with id and at (UTC), the nearest first
     * @output object $payload.texts The words of the reminders
     *
     * @security AdminSession
     */
    public function due(): JsonResponse
    {
        $gate = $this->gate();
        if ($gate instanceof JsonResponse) {
            return $gate;
        }

        return $this->success([...$this->book->due($gate, Panels::current()->id), 'texts' => $this->book->texts(app()->getLocale())]);
    }

    /**
     * Saves a new note. The text is 1 to 300 characters, its first line is the title (1 to 60 characters), and a person
     * keeps at most 20 notes. The time of the reminder is optional, ISO 8601 with an offset or `Z`, in the future and
     * not more than 366 days ahead.
     *
     * The answer is 422 with `errorKey` one of `note_title_empty`, `note_title_long`, `note_too_long`,
     * `note_text_invalid`, `notes_limit`, `remind_in_past`, `remind_too_far`, `remind_invalid`, and 403
     * (`demo_readonly`) in the demo's read-only mode.
     *
     * @input string $text The note
     * @input string ?$remind_at When to remind
     *
     * @output object $payload
     * @output object $payload.note The saved note
     *
     * @security AdminSession
     */
    public function store(Request $request): JsonResponse
    {
        $gate = $this->gate(write: true);
        if ($gate instanceof JsonResponse) {
            return $gate;
        }

        $moment = NoteBook::moment($request->input('remind_at'));
        if ($moment === false) {
            return $this->refuse('remind_invalid');
        }

        $saved = $this->book->create($gate, Panels::current()->id, NoteText::normalize($request->input('text')), $moment);

        return $saved instanceof MascotNote ? $this->success(['note' => $this->book->present($saved)]) : $this->refuse($saved);
    }

    /**
     * Changes a note. A reminder time that came with the request and differs from the saved one starts the reminder
     * afresh; the same time leaves it as it is, and a request without the time leaves it alone. 404 for a note that is
     * not the person's.
     *
     * @input integer $id
     * @input string $text The note
     * @input string ?$remind_at When to remind, null to take the reminder away
     *
     * @output object $payload
     * @output object $payload.note The saved note
     *
     * @security AdminSession
     */
    public function update(Request $request): JsonResponse
    {
        $gate = $this->gate(write: true);
        if ($gate instanceof JsonResponse) {
            return $gate;
        }

        $id = $this->id($request->input('id'));
        $moment = NoteBook::moment($request->input('remind_at'));
        if ($moment === false) {
            return $this->refuse('remind_invalid');
        }

        $saved = $id === null ? null : $this->book->update(
            $gate,
            Panels::current()->id,
            $id,
            NoteText::normalize($request->input('text')),
            $request->has('remind_at'),
            $moment,
        );
        if ($saved === null) {
            return $this->missing();
        }

        return $saved instanceof MascotNote ? $this->success(['note' => $this->book->present($saved)]) : $this->refuse($saved);
    }

    /**
     * Deletes a note. 404 for a note that is not the person's.
     *
     * @input integer $id
     *
     * @output object $payload
     * @output boolean $payload.deleted
     *
     * @security AdminSession
     */
    public function destroy(Request $request): JsonResponse
    {
        $gate = $this->gate(write: true);
        if ($gate instanceof JsonResponse) {
            return $gate;
        }

        $id = $this->id($request->input('id'));
        if ($id === null || ! $this->book->delete($gate, Panels::current()->id, $id)) {
            return $this->missing();
        }

        return $this->success(['deleted' => true]);
    }

    /**
     * Hands reminders to the browser: of the notes named, the ones that are the person's, are due (a moment early is
     * allowed) and have not been handed over get their mark and are returned, with the title. Of two requests for the
     * same reminder only the first gets it. A request that gets nothing is an empty list, not an error.
     *
     * @input array $ids The identifiers of the notes, from 1 to 20
     *
     * @output object $payload
     * @output array $payload.claimed Objects with id and title (null when the text cannot be read)
     *
     * @security AdminSession
     */
    public function claim(Request $request): JsonResponse
    {
        $gate = $this->gate(write: true);
        if ($gate instanceof JsonResponse) {
            return $gate;
        }

        $raw = $request->input('ids');
        $ids = [];
        foreach (is_array($raw) ? $raw : [] as $value) {
            $id = $this->id($value);
            if ($id !== null) {
                $ids[$id] = $id;
            }
        }
        if ($ids === [] || count($ids) > NoteText::LIMIT) {
            return $this->error(['errorKey' => 'invalid', 'message' => __('The request is not valid.')], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return $this->success(['claimed' => $this->book->claim($gate, Panels::current()->id, array_values($ids))]);
    }

    /**
     * Puts a reminder off: the new time (ISO 8601, in the future, not more than 3 days ahead) and the reminder works
     * again. 404 for a note that is not the person's.
     *
     * @input integer $id
     * @input string $at The new time
     *
     * @output object $payload
     * @output object $payload.note The note
     *
     * @security AdminSession
     */
    public function snooze(Request $request): JsonResponse
    {
        $gate = $this->gate(write: true);
        if ($gate instanceof JsonResponse) {
            return $gate;
        }

        $id = $this->id($request->input('id'));
        $moment = NoteBook::moment($request->input('at'));
        $saved = $id === null ? null : ($moment === false || $moment === null ? 'remind_invalid' : $this->book->snooze($gate, Panels::current()->id, $id, $moment));
        if ($saved === null) {
            return $this->missing();
        }

        return $saved instanceof MascotNote ? $this->success(['note' => $this->book->present($saved)]) : $this->refuse($saved);
    }

    /**
     * The person, or the answer that ends the request: 401 without one, 404 when the notes are not for this person,
     * and for a write 403 in the demo's read-only mode.
     */
    private function gate(bool $write = false): Model|JsonResponse
    {
        $user = Auth::guard(Panels::currentGuard())->user();
        if (! $user instanceof Model) {
            return $this->error(['errorKey' => 'unauthenticated', 'message' => __('Unauthenticated')], Response::HTTP_UNAUTHORIZED);
        }
        if (! $this->book->allows($user, Panels::current()->id)) {
            return $this->missing();
        }
        if ($write && DemoMode::readonly()) {
            return $this->error(['errorKey' => 'demo_readonly', 'message' => __('Demo mode: this action is disabled.')], Response::HTTP_FORBIDDEN);
        }

        return $user;
    }

    private function id(mixed $value): ?int
    {
        $id = is_int($value) ? $value : (is_string($value) && ctype_digit($value) ? (int) $value : null);

        return $id !== null && $id > 0 ? $id : null;
    }

    private function refuse(string $key): JsonResponse
    {
        $max = match ($key) {
            'note_title_long' => NoteText::TITLE_MAX,
            'note_too_long' => NoteText::TEXT_MAX,
            default => NoteText::LIMIT,
        };

        return $this->error(
            ['errorKey' => $key, 'message' => __(self::MESSAGES[$key] ?? self::MESSAGES['note_text_invalid'], ['max' => $max])],
            Response::HTTP_UNPROCESSABLE_ENTITY,
        );
    }

    private function missing(): JsonResponse
    {
        return $this->error(['errorKey' => 'not_found', 'message' => __('Not found')], Response::HTTP_NOT_FOUND);
    }
}
