<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Screens;

use Dskripchenko\LaravelAdmin\Action\Button;
use Dskripchenko\LaravelAdmin\Demo\DemoMode;
use Dskripchenko\LaravelAdmin\Field\Checkbox;
use Dskripchenko\LaravelAdmin\Field\Select;
use Dskripchenko\LaravelAdmin\Field\Switcher;
use Dskripchenko\LaravelAdmin\Layout\Layout;
use Dskripchenko\LaravelAdmin\Panel\Panels;
use Dskripchenko\LaravelAdmin\Resource\ActionFailedException;
use Dskripchenko\LaravelAdmin\Screen\Screen;
use Dskripchenko\LaravelAdminMascot\Models\MascotPreference;
use Dskripchenko\LaravelAdminMascot\Permissions;
use Dskripchenko\LaravelAdminMascot\Personality;
use Dskripchenko\LaravelAdminMascot\Reactions;
use Dskripchenko\LaravelAdminMascot\Support\MascotConfig;
use Dskripchenko\LaravelAdminMascot\Support\Preferences;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

/**
 * "Mascot": a person's own settings, at `/screens/mascot`. It stays open when
 * the mascot is off, so that a person can bring it back from here.
 *
 * A panel besides the first one gets a subclass with its own slug (see
 * MascotPlugin::screenClass()).
 */
class MascotScreen extends Screen
{
    public static function slug(): string
    {
        return 'mascot';
    }

    public function name(): string
    {
        return 'Mascot';
    }

    public function description(): ?string
    {
        return 'Your own settings of the mascot. They follow you to every browser.';
    }

    public function permission(): string
    {
        return Permissions::VIEW;
    }

    public function saveMethod(): ?string
    {
        return 'save';
    }

    public function commandBar(): array
    {
        if ($this->locked()) {
            return [];
        }

        return [
            Button::make('Reset to the administrator\'s values')
                ->withName('reset')
                ->method('reset')
                ->confirm('Your own choices will be removed and the mascot follows the administrator again.'),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function query(mixed ...$params): array
    {
        $panel = Panels::current()->id;
        $effective = app(MascotConfig::class)->effective($panel, $this->user());

        return [
            'enabled' => $effective['enabled'],
            'quiet' => $effective['quiet'],
            'paused' => $effective['paused'],
            'corner' => $effective['corner'],
            'size' => $effective['size'],
            'personality' => $effective['personality'],
            'disabled_reactions' => $effective['disabled_reactions'],
            'dnd' => $effective['hidden_until'] === null ? 'off' : 'keep',
            'locked' => $effective['locked'],
        ];
    }

    public function layout(): array
    {
        $locked = $this->locked();
        $active = $this->dndActive();

        $layouts = [];
        if ($locked) {
            $layouts[] = Layout::markdown(__('The administrator has locked the personal settings. Pause and Hide in the mascot\'s menu still work, in this browser only.'));
        }

        $dnd = ['off' => 'Off', 'hour' => 'For one hour', 'day' => 'Until the end of the day'];
        if ($active) {
            $dnd = ['keep' => 'Keep the current one', ...$dnd];
        }

        $layouts[] = Layout::block('Appearance', [
            Layout::rows([
                Switcher::make('enabled')->title('Show the mascot')->disabled($locked),
                Select::make('corner')
                    ->title('Corner')
                    ->options([
                        'bottom-right' => 'Bottom right',
                        'bottom-left' => 'Bottom left',
                        'top-right' => 'Top right',
                        'top-left' => 'Top left',
                    ])
                    ->disabled($locked),
                Select::make('size')
                    ->title('Size')
                    ->options(['s' => 'Small', 'm' => 'Medium', 'l' => 'Large'])
                    ->disabled($locked),
            ]),
        ]);

        $options = Personality::options();
        $allowed = array_intersect_key($options, array_flip(Personality::upTo($this->ceiling())));

        $layouts[] = Layout::block('Behaviour', [
            Layout::rows([
                Select::make('personality')
                    ->title('Character')
                    ->help('How much the mascot lives on its own. The administrator sets the most it may do.')
                    ->options($allowed)
                    ->disabled($locked),
                Switcher::make('quiet')->title('Quiet mode')->help('No bubbles with phrases. The character still reacts.')->disabled($locked),
                Switcher::make('paused')->title('Pause the animation')->disabled($locked),
                Select::make('dnd')
                    ->title('Do not disturb')
                    ->help('The mascot is hidden for this long and comes back by itself.')
                    ->options($dnd)
                    ->disabled($locked),
                Checkbox::make('disabled_reactions')
                    ->title('Reactions I switch off')
                    ->options(Reactions::options())
                    ->multiple()
                    ->disabled($locked),
            ]),
        ]);

        return $layouts;
    }

    /**
     * Saves the person's own settings of the mascot on this panel.
     *
     * Refused while the administrator has locked the personal settings, and on a demo stand.
     *
     * @input boolean ?$enabled Show the mascot.
     * @input boolean ?$quiet Quiet mode: no bubbles with phrases, the character still reacts.
     * @input boolean ?$paused Pause the animation.
     * @input string $corner The corner of the page [bottom-right, bottom-left, top-right, top-left]
     * @input string $size The size of the character [s, m, l]
     * @input string ?$personality How much the mascot lives on its own, up to the most the administrator allows [plain, calm, lively]
     * @input string ?$dnd Hide the mascot for a while, and bring it back by itself; keep leaves a pause that is running as it is [keep, off, hour, day]
     * @input array ?$disabled_reactions The reactions the person switched off, by their names.
     *
     * @param  array<string, mixed>  $state
     * @return array<string, mixed>
     */
    public function save(array $state): array
    {
        $user = $this->writableUser();

        /** @var array<string, mixed> $form */
        $form = validator($state, [
            'enabled' => ['boolean'],
            'quiet' => ['boolean'],
            'paused' => ['boolean'],
            'corner' => ['required', Rule::in(MascotConfig::CORNERS)],
            'size' => ['required', Rule::in(MascotConfig::SIZES)],
            'personality' => ['sometimes', Rule::in(Personality::upTo($this->ceiling()))],
            'dnd' => ['in:keep,off,hour,day'],
            'disabled_reactions' => ['nullable', 'array'],
            'disabled_reactions.*' => ['string', Rule::in(Reactions::ALL)],
        ])->validate();

        app(Preferences::class)->applyForm($user, Panels::current()->id, $form);

        return ['message' => __('Saved'), 'refresh' => true];
    }

    /**
     * Removes the person's own choices: the mascot follows the administrator's values again.
     *
     * Refused while the administrator has locked the personal settings, and on a demo stand.
     *
     * @return array<string, mixed>
     */
    public function reset(): array
    {
        $user = $this->writableUser();
        app(Preferences::class)->reset($user, Panels::current()->id);

        return ['message' => __('Reset'), 'refresh' => true];
    }

    private function locked(): bool
    {
        return app(MascotConfig::class)->administrator(Panels::current()->id)['lock_user_prefs'];
    }

    private function ceiling(): string
    {
        return app(MascotConfig::class)->administrator(Panels::current()->id)['personality_max'];
    }

    private function dndActive(): bool
    {
        $row = MascotPreference::existing($this->user(), Panels::current()->id);

        return $row?->dnd_until?->isFuture() === true;
    }

    private function user(): ?Model
    {
        $user = Auth::guard(Panels::currentGuard())->user();

        return $user instanceof Model ? $user : null;
    }

    private function writableUser(): Model
    {
        // The same refusal as the API of the personal settings: a demo stand is shared, so one visitor must not change it for the next.
        if (DemoMode::readonly()) {
            throw new ActionFailedException(__('Demo mode: this action is disabled.'));
        }
        if ($this->locked()) {
            throw new ActionFailedException(__('The administrator has locked the personal settings.'));
        }

        return $this->user() ?? throw new ActionFailedException(__('Unauthenticated'));
    }
}
