<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Notes;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Dskripchenko\LaravelAdmin\Demo\DemoMode;
use Dskripchenko\LaravelAdmin\Permission\PermissionCheck;
use Dskripchenko\LaravelAdminMascot\Http\MascotRoutes;
use Dskripchenko\LaravelAdminMascot\Models\MascotNote;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Support\PhraseBook;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;
use Throwable;

/**
 * The personal notes of a person (ADR-010): who may use them, what a note looks like on its way to the browser, and
 * the few writes there are. Every query starts at MascotNote::ownedBy(), so another person's note is never reached.
 *
 * The text of a note is read here and goes to the browser; it is not logged, not kept anywhere but the table and not
 * given to any other part of the package (SAF-13).
 *
 * @phpstan-type Note array{id: int, title: string|null, text: string|null, remind_at: string|null, reminded: bool, unreadable: bool}
 */
final class NoteBook
{
    /** The browser's clock may run a little ahead of the server's: a reminder this close to its time is handed over. */
    public const CLAIM_TOLERANCE_SECONDS = 2;

    /** How far ahead a reminder may be set, and how far a snooze may go. */
    public const REMIND_MAX_DAYS = 366;

    public const SNOOZE_MAX_DAYS = 3;

    private ?bool $table = null;

    public function __construct(private readonly MascotConfig $config) {}

    /**
     * The one rule for the item "Notes", for the notes API and for the reminders: switched on in the config, not
     * switched off as a reaction by the administrator or by the person, a person with the right to see the mascot,
     * and the table is there (the migration has been run).
     */
    public function allows(?Model $user, string $panel): bool
    {
        if ($user === null) {
            return false;
        }

        return $this->permitted($user, $panel, $this->config->effective($panel, $user)['disabled_reactions']);
    }

    /**
     * What the page tells the browser: where the notes API is and whether a reminder is waiting. Null when the
     * person has no notes. Nothing of any note is in it.
     *
     * @param  list<string>  $disabled  The reactions the person and the administrator switched off
     * @return array{api: string, pending: bool}|null
     */
    public function forBrowser(?Model $user, string $panel, string $apiPath, array $disabled): ?array
    {
        if ($user === null || ! $this->permitted($user, $panel, $disabled)) {
            return null;
        }

        return [
            'api' => MascotRoutes::notesPath($apiPath),
            // A demo that takes no writes cannot hand a reminder over, so there is none to wait for.
            'pending' => ! DemoMode::readonly() && MascotNote::ownedBy($user, $panel)->whereNotNull('remind_at')->whereNull('reminded_at')->exists(),
        ];
    }

    /**
     * The notes of the person, the newest change first.
     *
     * @return list<Note>
     */
    public function list(Model $user, string $panel): array
    {
        $notes = MascotNote::ownedBy($user, $panel)
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get();

        return array_values($notes->map(fn (MascotNote $note): array => $this->present($note))->all());
    }

    /**
     * The reminders that have not been handed over, by time, and the server's clock. No text: the browser needs the
     * times to set its timer, and fetches nothing else until a reminder is due.
     *
     * @return array{now: string, reminders: list<array{id: int, at: string}>}
     */
    public function due(Model $user, string $panel): array
    {
        $reminders = [];
        if (! DemoMode::readonly()) {
            $rows = MascotNote::ownedBy($user, $panel)
                ->whereNotNull('remind_at')
                ->whereNull('reminded_at')
                ->orderBy('remind_at')
                ->orderBy('id')
                ->limit(NoteText::LIMIT)
                ->get(['id', 'remind_at']);
            foreach ($rows as $row) {
                $reminders[] = ['id' => $row->id, 'at' => (string) self::iso($row->remind_at)];
            }
        }

        return ['now' => (string) self::iso(now()), 'reminders' => $reminders];
    }

    /**
     * A new note, or the key of what is wrong with it.
     */
    public function create(Model $user, string $panel, ?string $text, ?CarbonInterface $remindAt): MascotNote|string
    {
        if (($problem = NoteText::problem($text)) !== null) {
            return $problem;
        }
        if ($remindAt !== null && ($problem = $this->timeProblem($remindAt, self::REMIND_MAX_DAYS)) !== null) {
            return $problem;
        }
        if (MascotNote::ownedBy($user, $panel)->count() >= NoteText::LIMIT) {
            return 'notes_limit';
        }

        return MascotNote::query()->create([
            'owner_type' => $user->getMorphClass(),
            'owner_id' => MascotNote::ownerKey($user),
            'panel' => $panel,
            'body' => (string) $text,
            'remind_at' => $remindAt,
        ]);
    }

    /**
     * Changes a note. A new time (or none) starts the reminder afresh; the same time leaves it as it is. Null when
     * the person has no such note.
     *
     * @param  bool  $timeGiven  Whether the request spoke of the time at all; if not, the time stays
     */
    public function update(Model $user, string $panel, int $id, ?string $text, bool $timeGiven, ?CarbonInterface $remindAt): MascotNote|string|null
    {
        $note = MascotNote::ownedBy($user, $panel)->whereKey($id)->first();
        if ($note === null) {
            return null;
        }
        if (($problem = NoteText::problem($text)) !== null) {
            return $problem;
        }

        $values = ['body' => (string) $text];
        if ($timeGiven) {
            $same = ($remindAt === null && $note->remind_at === null)
                || ($remindAt !== null && $note->remind_at !== null && $remindAt->getTimestamp() === $note->remind_at->getTimestamp());
            if (! $same) {
                if ($remindAt !== null && ($problem = $this->timeProblem($remindAt, self::REMIND_MAX_DAYS)) !== null) {
                    return $problem;
                }
                $values['remind_at'] = $remindAt;
                $values['reminded_at'] = null;
            }
        }
        $note->forceFill($values)->save();

        return $note;
    }

    public function delete(Model $user, string $panel, int $id): bool
    {
        return MascotNote::ownedBy($user, $panel)->whereKey($id)->delete() > 0;
    }

    /**
     * Hands reminders over: the ones among `$ids` that are the person's, are due and have not been handed over yet
     * get the mark, and only those are returned. The rows are locked while the mark is set, so of two requests for
     * the same reminder only the first gets it (NTE-06).
     *
     * @param  list<int>  $ids
     * @return list<array{id: int, title: string|null}>
     */
    public function claim(Model $user, string $panel, array $ids): array
    {
        $connection = (new MascotNote)->getConnection();

        return $connection->transaction(function () use ($user, $panel, $ids): array {
            $now = now();
            $rows = MascotNote::ownedBy($user, $panel)
                ->whereIn('id', $ids)
                ->whereNull('reminded_at')
                ->whereNotNull('remind_at')
                ->where('remind_at', '<=', $now->copy()->addSeconds(self::CLAIM_TOLERANCE_SECONDS))
                ->orderBy('remind_at')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();
            if ($rows->isEmpty()) {
                return [];
            }

            MascotNote::query()->whereIn('id', $rows->modelKeys())->update(['reminded_at' => $now]);

            return array_values($rows->map(static function (MascotNote $note): array {
                $text = $note->readableText();

                return ['id' => $note->id, 'title' => $text === null ? null : NoteText::title($text)];
            })->all());
        });
    }

    /**
     * Puts the reminder of a note off to the given moment. Null when the person has no such note.
     */
    public function snooze(Model $user, string $panel, int $id, CarbonInterface $at): MascotNote|string|null
    {
        $note = MascotNote::ownedBy($user, $panel)->whereKey($id)->first();
        if ($note === null) {
            return null;
        }
        if (($problem = $this->timeProblem($at, self::SNOOZE_MAX_DAYS)) !== null) {
            return $problem;
        }

        $note->forceFill(['remind_at' => $at, 'reminded_at' => null])->save();

        return $note;
    }

    /**
     * A note as the browser gets it. A text that cannot be read (the key of the application has changed) is marked
     * so, and the note can still be deleted.
     *
     * @return Note
     */
    public function present(MascotNote $note): array
    {
        $text = $note->readableText();

        return [
            'id' => $note->id,
            'title' => $text === null ? null : NoteText::title($text),
            'text' => $text,
            'remind_at' => self::iso($note->remind_at),
            'reminded' => $note->reminded_at !== null,
            'unreadable' => $text === null,
        ];
    }

    /**
     * The words of the card and of the reminders in a language, flat. They travel with the answers of the API, so
     * that no page carries them.
     *
     * @return array<string, string>
     */
    public function texts(string $locale): array
    {
        $group = trans('admin-mascot::notes', [], $locale);
        $texts = [];
        foreach (is_array($group) ? PhraseBook::flatten($group) : [] as $key => $text) {
            $texts[$key] = is_array($text) ? (string) ($text[0] ?? '') : $text;
        }

        return $texts;
    }

    /**
     * A moment as a request wrote it: an ISO 8601 time with an offset or `Z`. Null when it was not given, false when
     * it is not one.
     */
    public static function moment(mixed $value): CarbonImmutable|false|null
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (! is_string($value) || preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:\d{2})$/D', $value) !== 1) {
            return false;
        }

        try {
            return CarbonImmutable::parse($value)->utc();
        } catch (Throwable) {
            return false;
        }
    }

    public static function iso(?CarbonInterface $moment): ?string
    {
        return $moment?->copy()->utc()->format('Y-m-d\TH:i:s\Z');
    }

    /**
     * @param  list<string>  $disabled
     */
    private function permitted(Model $user, string $panel, array $disabled): bool
    {
        $admin = $this->config->administrator($panel);
        if (! $admin['enabled'] || ! $admin['notes'] || in_array('notes', $disabled, true)) {
            return false;
        }

        return PermissionCheck::allows(Permissions::VIEW, $user) && $this->tableExists();
    }

    /** Whether the migration has been run; a table that is there stays there, so only "yes" is remembered. */
    private function tableExists(): bool
    {
        if ($this->table === true) {
            return true;
        }

        try {
            if (Schema::hasTable('admin_mascot_notes')) {
                return $this->table = true;
            }
        } catch (Throwable) {
            // No database to ask: no notes.
        }

        return false;
    }

    private function timeProblem(CarbonInterface $at, int $days): ?string
    {
        if ($at->lessThanOrEqualTo(now())) {
            return 'remind_in_past';
        }

        return $at->greaterThan(now()->addDays($days)) ? 'remind_too_far' : null;
    }
}
