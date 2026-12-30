<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Tests\MultiPanelTestCase;
use Dskripchenko\LaravelAdminMascot\Tests\TestCase;

pest()->extend(TestCase::class)->in('Feature', 'Unit');
pest()->extend(MultiPanelTestCase::class)->in('Panels');
