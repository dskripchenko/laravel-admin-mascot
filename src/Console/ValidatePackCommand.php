<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Console;

use Dskripchenko\LaravelAdminMascot\Pack\PackValidator;
use Illuminate\Console\Command;

/**
 * `php artisan mascot:validate {path}`: runs the checks of the server's own
 * loading on one pack folder and lists what is wrong (PCK-08). The exit code
 * is not zero when anything is.
 */
final class ValidatePackCommand extends Command
{
    protected $signature = 'mascot:validate {path : The folder of the pack, the one that holds mascot.json}';

    protected $description = 'Check a mascot pack: the manifest, the SVG, the stylesheet and the limits';

    public function handle(PackValidator $validator): int
    {
        $path = $this->input->getArgument('path');
        $report = $validator->validate(is_string($path) ? $path : '');

        if (! $report->valid()) {
            foreach ($report->errors as $error) {
                $this->line($error);
            }
            $count = count($report->errors);
            $this->error($count === 1 ? '1 problem' : $count.' problems');

            return self::FAILURE;
        }

        $manifest = $report->manifest ?? [];
        $states = is_array($manifest['states'] ?? null) ? count($manifest['states']) : 0;
        $this->info(sprintf(
            'The pack "%s" %s is valid: %d %s, %s KB.',
            is_string($manifest['id'] ?? null) ? $manifest['id'] : '?',
            is_string($manifest['version'] ?? null) ? $manifest['version'] : '',
            $states,
            $states === 1 ? 'state' : 'states',
            round($report->bytes / 1024, 1),
        ));

        return self::SUCCESS;
    }
}
