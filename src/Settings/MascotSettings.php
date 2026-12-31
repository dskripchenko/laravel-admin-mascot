<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Settings;

use Dskripchenko\LaravelAdmin\Audit\AuditLog;
use Dskripchenko\LaravelAdmin\Field\Checkbox;
use Dskripchenko\LaravelAdmin\Field\Field;
use Dskripchenko\LaravelAdmin\Field\Number;
use Dskripchenko\LaravelAdmin\Field\Select;
use Dskripchenko\LaravelAdmin\Field\Switcher;
use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdmin\Settings\SettingsResource;
use Dskripchenko\LaravelAdmin\Settings\Storage\SettingsStorage;
use Dskripchenko\LaravelAdminMascot\Pack\PackRepository;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Personality;
use Dskripchenko\LaravelAdminMascot\Reactions;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Illuminate\Support\Facades\Auth;

/**
 * The administrator's settings page of the mascot: one group of the core's
 * admin_settings table, opened under `admin.mascot.settings.view` and saved
 * under `admin.mascot.settings.update`.
 *
 * A panel besides the first one gets a subclass with its own slug, so that its
 * values are stored apart (see MascotPlugin::settingsClass()).
 */
class MascotSettings extends SettingsResource
{
    public static function slug(): string
    {
        return 'mascot';
    }

    public static function permission(): string
    {
        return Permissions::SETTINGS;
    }

    public static function label(): string
    {
        // The core hands the label over as it is, so the translation happens here.
        return __('Mascot');
    }

    /**
     * @return list<Field>
     */
    public function fields(): array
    {
        $d = app(MascotConfig::class)->defaults(Panels::current()->id);
        $d['pack'] = app(MascotConfig::class)->administrator(Panels::current()->id)['pack'];
        [$thinkingMin, $thinkingMax] = MascotConfig::THRESHOLDS['thinking_ms'];
        [$longMin, $longMax] = MascotConfig::THRESHOLDS['long_wait_ms'];
        [$sleepMin, $sleepMax] = MascotConfig::THRESHOLDS['sleep_ms'];

        return [
            Switcher::make('enabled')
                ->title('Show the mascot')
                ->help('Switched off, the mascot is gone for everyone and nothing of it is loaded.')
                ->default($d['enabled'])
                ->rules(['boolean']),
            Switcher::make('show_on_login')
                ->title('Show on the sign-in page')
                ->help('The mascot is there before anyone has signed in.')
                ->default($d['show_on_login'])
                ->rules(['boolean']),
            Select::make('corner')
                ->title('Corner')
                ->options([
                    'bottom-right' => 'Bottom right',
                    'bottom-left' => 'Bottom left',
                    'top-right' => 'Top right',
                    'top-left' => 'Top left',
                ])
                ->default($d['corner'])
                ->rules(['required', 'in:'.implode(',', MascotConfig::CORNERS)]),
            Select::make('size')
                ->title('Size')
                ->options(['s' => 'Small', 'm' => 'Medium', 'l' => 'Large'])
                ->default($d['size'])
                ->rules(['required', 'in:'.implode(',', MascotConfig::SIZES)]),
            $this->packField($d['pack']),
            Select::make('personality')
                ->title('Character')
                ->help('What people get unless they choose their own. It cannot be livelier than the ceiling below.')
                ->options(Personality::options())
                ->default($d['personality'])
                ->rules(['required', 'in:'.implode(',', Personality::ALL)]),
            Select::make('personality_max')
                ->title('Character ceiling')
                ->help('The liveliest character anyone may choose. A higher default or choice is lowered to it.')
                ->options(Personality::options())
                ->default($d['personality_max'])
                ->rules(['required', 'in:'.implode(',', Personality::ALL)]),
            Switcher::make('quiet')
                ->title('Quiet mode for everyone')
                ->help('No bubbles with phrases. The character still reacts.')
                ->default($d['quiet'])
                ->rules(['boolean']),
            Switcher::make('lens')
                ->title('Remarks about slow requests')
                ->help('The mascot says how long a slow request took and, when the server reports it (Server-Timing, for example from laravel-telemetry), where the time went. Only people with the permission to hear remarks about slow requests get them.')
                ->default($d['lens'])
                ->rules(['boolean']),
            Switcher::make('lock_user_prefs')
                ->title('Forbid personal settings')
                ->help('People cannot change the mascot for themselves. Pause and Hide still work, in their own browser only.')
                ->default($d['lock_user_prefs'])
                ->rules(['boolean']),
            Number::make('thinking_ms')
                ->title('Thinking after, ms')
                ->help('How long a request runs before the mascot starts to think.')
                ->integer()->min($thinkingMin)->max($thinkingMax)->step(100)
                ->default($d['thresholds']['thinking_ms'])
                ->required(),
            Number::make('long_wait_ms')
                ->title('Long wait after, ms')
                ->integer()->min($longMin)->max($longMax)->step(500)
                ->default($d['thresholds']['long_wait_ms'])
                ->required(),
            Number::make('sleep_ms')
                ->title('Falls asleep after, ms')
                ->help('Without any input for this long the mascot sleeps.')
                ->integer()->min($sleepMin)->max($sleepMax)->step(1000)
                ->default($d['thresholds']['sleep_ms'])
                ->required(),
            Checkbox::make('disabled_reactions')
                ->title('Reactions switched off for everyone')
                ->options(Reactions::options())
                ->multiple()
                ->default($d['disabled_reactions']),
        ];
    }

    /**
     * The pack to choose from: the packs that passed the checks. What was left out, and why, is said in the help, so
     * that a pack that does not show up can be found without the log.
     */
    private function packField(string $chosen): Select
    {
        $packs = app(PackRepository::class);
        $locale = app()->getLocale();
        $options = [];
        foreach ($packs->all() as $id => $pack) {
            $options[$id] = $pack->name($locale).' ('.$pack->version().')';
        }

        $help = [__('The drawing of the character. Packs come from the folders listed in the config and from installed packages.')];
        if ($packs->get($chosen) === null) {
            $help[] = __('The chosen pack ":id" is not available, the built-in one is shown.', ['id' => $chosen]);
        }
        $problems = $packs->problems();
        if ($problems !== []) {
            $left = array_map(
                static fn (array $problem): string => basename($problem['directory']).': '.($problem['errors'][0] ?? ''),
                array_slice($problems, 0, 3),
            );
            $help[] = __('Left out, because they failed the check (run "php artisan mascot:validate <folder>" for the full list): :list', [
                'list' => implode('; ', $left).(count($problems) > 3 ? '; …' : ''),
            ]);
        }

        return Select::make('pack')
            ->title('Character pack')
            ->help(implode(' ', $help))
            ->options($options)
            ->default($packs->get($chosen) === null ? PackRepository::BUILT_IN : $chosen)
            ->rules(['required', 'in:'.implode(',', array_keys($options))]);
    }

    /**
     * @return array<string, list<string>>
     */
    public function validationRules(): array
    {
        return [
            ...parent::validationRules(),
            'disabled_reactions.*' => ['string', 'in:'.implode(',', Reactions::ALL)],
        ];
    }

    /**
     * Saves the known keys only and writes what changed into the core's audit
     * log, with who changed it.
     *
     * @param  array<string, mixed>  $values
     */
    public function write(SettingsStorage $storage, array $values): void
    {
        $known = array_map(static fn (Field $field): string => $field->name(), $this->fields());
        $values = array_intersect_key($values, array_flip($known));

        $before = $this->read($storage);
        parent::write($storage, $values);
        $after = $this->read($storage);

        $this->audit($before, $after);
    }

    /**
     * @param  array<string, mixed>  $before
     * @param  array<string, mixed>  $after
     */
    private function audit(array $before, array $after): void
    {
        if (! (bool) config('admin.audit.enabled', true)) {
            return;
        }

        $changed = array_keys(array_filter(
            $after,
            static fn (mixed $value, string $key): bool => ($before[$key] ?? null) !== $value,
            ARRAY_FILTER_USE_BOTH,
        ));
        if ($changed === []) {
            return;
        }

        $actor = Auth::guard(Panels::currentGuard())->user();

        AuditLog::create([
            'actor_type' => $actor?->getMorphClass(),
            'actor_id' => $actor?->getKey(),
            'event' => 'mascot.settings.updated',
            'changes' => [
                'panel' => Panels::current()->id,
                'before' => array_intersect_key($before, array_flip($changed)),
                'after' => array_intersect_key($after, array_flip($changed)),
            ],
            ...AuditLog::requestContext(),
        ]);
    }
}
