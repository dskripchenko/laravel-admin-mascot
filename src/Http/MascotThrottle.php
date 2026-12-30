<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Closure;
use Dskripchenko\LaravelAdmin\Panel\Panels;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Symfony\Component\HttpFoundation\Response;

/**
 * The request limit of the mascot's own API (`admin-mascot.throttle`, "attempts,minutes"), counted per person and
 * apart from the panel's own limit. The config is read on every request; an empty limit switches it off.
 */
final class MascotThrottle
{
    public function __construct(private readonly ThrottleRequests $throttle) {}

    public function handle(Request $request, Closure $next): Response
    {
        $limit = config('admin-mascot.throttle', '60,1');
        if (! is_string($limit) || $limit === '') {
            /** @var Response $response */
            $response = $next($request);

            return $response;
        }

        $parts = explode(',', $limit);

        /** @var Response $response */
        $response = $this->throttle->handle($request, $next, (int) $parts[0], (int) ($parts[1] ?? 1), 'admin-mascot-'.Panels::current()->id);

        return $response;
    }
}
