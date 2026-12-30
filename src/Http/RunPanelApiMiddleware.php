<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Http;

use Closure;
use Dskripchenko\LaravelAdmin\Panel\Panels;
use Illuminate\Contracts\Container\Container;
use Illuminate\Http\Request;
use Illuminate\Pipeline\Pipeline;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Routing\Router;
use Symfony\Component\HttpFoundation\Response;

/**
 * Runs the global middleware of the panel's API class (the demo guard, a
 * panel's own additions such as activating its tenant layer) on the mascot's
 * routes. The core adds them only for URLs of the `{controller}/{action}`
 * shape, which these are not.
 *
 * The panel's own request limit is left out: it is shared by everything a
 * person does in the panel, and the mascot's few calls must not spend it. The
 * routes take a limit of their own, `admin-mascot.throttle`, counted apart.
 */
final class RunPanelApiMiddleware
{
    public function __construct(private readonly Container $container, private readonly Router $router) {}

    public function handle(Request $request, Closure $next): Response
    {
        $apiClass = Panels::current()->apiClass;
        $methods = method_exists($apiClass, 'getPreparedMethods') ? (array) $apiClass::getPreparedMethods() : [];
        /** @var array<int, string> $stack */
        $stack = array_values(array_filter((array) ($methods['middleware'] ?? []), 'is_string'));
        $stack = array_values(array_filter($stack, static fn (string $m): bool => ! self::isThrottle($m)));

        $limit = config('admin-mascot.throttle', '60,1');
        if (is_string($limit) && $limit !== '') {
            $stack[] = ThrottleRequests::class.':'.$limit.',admin-mascot-'.Panels::current()->id;
        }
        $stack = $this->router->resolveMiddleware($stack);

        if ($stack === []) {
            /** @var Response $response */
            $response = $next($request);

            return $response;
        }

        /** @var Response $response */
        $response = (new Pipeline($this->container))
            ->send($request)
            ->through($stack)
            ->then(static function (Request $req) use ($next): Response {
                /** @var Response $inner */
                $inner = $next($req);

                return $inner;
            });

        return $response;
    }

    /** A request limit: `throttle:…` or ThrottleRequests (or a subclass) with its parameters. */
    private static function isThrottle(string $middleware): bool
    {
        $name = explode(':', $middleware, 2)[0];

        return $name === 'throttle' || is_a($name, ThrottleRequests::class, true);
    }
}
