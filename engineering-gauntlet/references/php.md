# PHP frameworks and FrankenPHP

Inspect composer.json and its lockfile, PHP version and extensions, public entry point, runtime and test environment. Use the project's Composer scripts. Check `composer check-platform-reqs` against the runtime that will serve the app. A host CLI and a bundled server can use different PHP versions or extensions. Keep cache, queue and database targets isolated during tests.

## Locate the request pipeline

| Stack | Inspect and verify |
| --- | --- |
| [Symfony](https://symfony.com/doc) | Inspect route attributes or config, controller, service wiring and the active environment. Use `php bin/console debug:router` and `php bin/console router:match /path` when available. For [functional tests](https://symfony.com/doc/current/testing.html), use WebTestCase and the configured test client to exercise firewall, validation, redirects and response. Use a kernel test when only container wiring matters. |
| [Laravel](https://laravel.com/docs) | Use `php artisan route:list` to identify the route group and middleware. Trace bindings, form requests, policies and resources. Use the project's [HTTP tests](https://laravel.com/docs/http-tests) to assert the actual browser or JSON contract, including validation errors, denied access and database effects. Inspect the test connection before using database refresh helpers. Check CSRF separately where test middleware bypasses it. |
| [Slim 4](https://www.slimframework.com/docs/v4/) | Identify the PSR-7 implementation, response factory and PSR-15 chain. [Middleware](https://www.slimframework.com/docs/v4/concepts/middleware.html) wraps in reverse registration order. Add error handling last when it must wrap routing and parsing. Return the response from immutable header and status operations. Exercise `$app->handle($request)` with the configured request factory, including 404, 405 and body parsing. |

Route matching alone does not exercise authentication, persistence or a full application boot. Verify the deployed path through the configured front controller when rewriting or proxy rules change.

## Long-running workers

[FrankenPHP](https://frankenphp.dev/docs/) is the serving runtime. Inspect the Caddy configuration, document root, classic versus [worker mode](https://frankenphp.dev/docs/worker/) and the framework's integration. Keep bootstrap work separate from per-request state. Clear mutable user, tenant, locale and request references, including after exceptions. Release transactions and resources on every path. Reuse the framework's reset hooks.

For a worker regression, configure one disposable worker and confirm the same worker handles consecutive requests. Send an authenticated fixture, a failed request and a second identity or anonymous request. Check response data and logs for state leakage. Repeat after restart. A single CLI invocation cannot exercise cross-request state.
