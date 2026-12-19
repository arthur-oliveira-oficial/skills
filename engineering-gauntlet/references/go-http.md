# Go HTTP services with Fiber and Gin

Read `go.mod`, `go.work` when present, the selected toolchain, route registration and middleware chain. Check the selected module version with `go list -m`. Avoid changing framework majors to fix a handler. Inspect [shared API contracts](backend.md) for status codes, authorization and idempotency.

## Pick the matching handler

- [Fiber](https://docs.gofiber.io/) uses fasthttp. Check the import path before adapting examples. A v3 handler takes `fiber.Ctx` and returns an error. A v2 handler commonly takes `*fiber.Ctx`. Return binding and response errors through the configured error handler. Copy borrowed request data before retaining it beyond the handler. Verify middleware compatibility before using net/http handlers.
- [Gin](https://gin-gonic.com/en/docs/) uses net/http. If the service owns its validation envelope, use [ShouldBind](https://gin-gonic.com/en/docs/binding/) or the format-specific method, handle the returned error and return immediately. In denial middleware abort the chain and return from the current function. Verify that no protected handler ran.
- Distinguish missing fields from valid zero values. Check body limits, media types, route parameters and allowed methods on the actual router. Keep request cancellation separate from durable background work. Pass owned values to asynchronous tasks.

## Exercise the router

Construct the router without listening on a port. Use a fresh request per case. For Fiber check both the test error and HTTP response, then close the body. For Gin record the response with [httptest](https://gin-gonic.com/en/docs/testing/).

```go
// Fiber, inside a test using the application's configured app.
res, err := app.Test(httptest.NewRequest("GET", "/ping", nil))
if err != nil { t.Fatal(err) }
defer res.Body.Close()
if res.StatusCode != http.StatusOK { t.Fatal(res.StatusCode) }
```

```go
// Gin, inside a test using the application's configured router.
w := httptest.NewRecorder()
router.ServeHTTP(w, httptest.NewRequest("GET", "/ping", nil))
if w.Code != http.StatusOK { t.Fatal(w.Code) }
```

Assert headers, body and persisted effects for the target contract. Include malformed input and a rejected request. Run `go test ./...` from the affected module, and `go test -race ./...` for shared mutable state where supported. Use a real listener for proxy, streaming or disconnect behavior.
