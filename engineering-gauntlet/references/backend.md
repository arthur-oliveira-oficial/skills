# Backend

## Contents
- API design
- Errors
- Dependency behavior
- Validation and boundaries
- Data and migrations
- Idempotency and concurrency
- Delivery and recovery
- Queues, jobs, and integrations
- Security (OWASP)
- Observability
- Configuration and deploy

## API design

- Follow the style already in use (REST, GraphQL, tRPC, gRPC). Consistency beats preference.
- REST: plural resources, methods with correct semantics (GET safe, PUT/DELETE idempotent, POST not), precise status codes (201 created, 204 no body, 400 invalid input, 401 unauthenticated, 403 forbidden, 404, 409 conflict, 422 business rule, 429 rate limit).
- Cursor pagination for growing lists; a maximum page size.
- Stable names for filters, sorting, and fields.
- Versioning or compatible evolution: add fields; don't rename or remove without a deprecation period.
- Contract described (OpenAPI, GraphQL schema, shared types) and tested.

## Errors

- One structured format; for HTTP prefer **RFC 9457 (Problem Details)**: `type`, `title`, `status`, `detail`, `instance` + a stable machine-readable code.
- Messages useful to the client, with no stack traces, SQL, or internal details.
- Classify errors by the API contract. Correct rejected input. For transient failures including rate limits, retry only replay-safe requests within a bounded deadline, honoring `Retry-After`. An interrupted write can have an unknown outcome.
- Preserve the cause internally when adding context or translating errors. Choose the layer that owns the failure to log it once with safe correlation data. Name the owner in the change. For example, if the service terminates a failed job, it records one diagnostic. The adapter preserves the cause and the caller avoids logging it again. Count reports for one injected failure.

## Dependency behavior

Identify the version actually loaded by the affected process. Match official documentation to that version and adapter. On a discrepancy, compare the installed API and runtime configuration before considering an upgrade. When a decision relies on a library's behavior, write a focused learning test against the installed version in an isolated environment. On upgrade, repeat with the candidate version and compare. Exercise the public adapter too, including the actual router, middleware or driver when those change the result.

Check a successful read, a legitimate empty result and relevant failures. Translate an exception to an empty collection only when the contract makes them equivalent. Keep cancellation, refusal, transient failure and uncertain writes distinct. Verify what the caller sees and what gets logged. Align any test double with the observed contract. Report the integration as unverified if only the double ran.

## Validation and boundaries

- Validate **at system boundaries** (HTTP input, queue messages, external API responses, files) with a schema (Zod, Pydantic, class-validator, etc.). Trust the properties the types actually guarantee.
- Parse, don't validate: convert input into already-valid domain types.
- A well-formed amount can still exceed the current balance. Recheck authorization and state-dependent rules at the authoritative write. For [external models](domain-modeling.md#map-contexts) test which facts each code confirms, including unknown values and lossy conversions.

## Data and migrations

For embedded storage check [SQLite concurrency and recovery](sqlite.md) before choosing a migration or backup procedure.

- Migrations are versioned, reviewed, and reversible when possible.
- Breaking changes via **expand → migrate → contract**: add the new column/table; write to both; backfill in batches; read from the new one; remove the old one in a later deploy.
- Never mass `DROP`/`DELETE` without a verified backup, human confirmation, and a rollback plan.
- Check existing indexes and estimated plans before adding an index. Executed plans run the statement. Review [PostgreSQL and MariaDB locking and execution](databases.md) and [Prisma or Drizzle migration ownership](orm.md) where applicable.
- Database constraints (NOT NULL, UNIQUE, FK, CHECK) for invariants — the application is not the only guardian.
- Avoid N+1; measure.
- Short transactions; no network calls inside a transaction.

## Idempotency and concurrency

- For retryable effects such as payment, sending or creation, define an **idempotency key** and test that a replay cannot duplicate the effect within the supported scope and window.
- Queue consumers assume **at-least-once** delivery: deduplicate by message ID.
- Concurrency: optimistic locks (version column) or pessimistic locks (`SELECT … FOR UPDATE`) depending on contention; unique constraints as the last barrier.
- Choose the concurrency guard for the [whole invariant](domain-modeling.md#protect-the-invariant). Two distinct edits can each pass a line version check and together exceed an order cap. Recompute and enforce the cap atomically across all writers, including batch jobs.
- For conditional updates, verify the expected revision and current authorization at the write boundary, advance the revision on success and check affected rows. Exercise missing or stale versions and verify that rejected edits leave the record unchanged. A replay key alone cannot prevent a different stale edit.
- **Transactional outbox** to publish events consistently with the database write.
- Explicitly test retries and parallel execution of critical operations. Enumerate affected entry points in the [acceptance matrix](contract-and-tdd.md#critical-flow-acceptance-matrix): a replay-safe confirmation says nothing about replay of creation, cancellation or other independent effects. For each retryable entry point test identical and conflicting payloads, concurrent attempts, lost reply, expiry and a separate deliberate intent. Count the authoritative effect/record and confirm its identity, not just response codes.

## Delivery and recovery

For writes that can be retried, check the contract at each boundary. Separate draft, accepted/pending, confirmed, rejected, conflicting and unknown outcomes. A timeout after commit does not establish rejection.

1. Give each user intent a stable operation ID. Scope it to the authenticated account and operation. Define payload equivalence, retention and expiry. Reuse the ID on replay of that intent, reject mismatched input and give a separate intentional purchase a new ID even for identical contents. Authorize every status lookup and replay.
2. Persist the effect and deduplication outcome atomically where possible. Serialize concurrent claims, expose pending work and recover interrupted claims. After an [ambiguous commit](databases.md#driver-and-transaction-tests), look up the authoritative status or replay under a proven idempotency contract. With absent or expired guarantees, a missing receipt is consistent with both no write and a completed write. Hold replay and reconcile the original intent against the authoritative business record before any resend.
3. For durable notification, commit an outbox record with the domain change. Track publishing separately from consumption. Acknowledge after durable processing. Preserve identity through redelivery. For external effects use the provider's supported deduplication or reconcile its receipt before replay. If neither exists, hold uncertain work for investigation. A crash before this attempt's send says nothing about earlier attempts. When a matching success receipt already exists, reconcile it at every restart point and assert zero additional sends. An outbox alone cannot guarantee one external send.
4. Distinguish a command to one owner from a fact available to multiple consumers. Version payloads for overlapping consumers. Choose enough data to avoid synchronous lookups without exposing unrelated fields. Test lag, duplicate and out-of-order messages, poison messages, repair and safe replay. Monitor oldest pending work and correlate the initiating request with the terminal outcome.
5. For a multi-owner invariant, reconsider grouping the writes first. If a saga is needed, identify the coordinator or each event owner, durable progress, compensation and the response to failed compensation. Keep irreversible effects explicit.

**Failure drill.** In a disposable fixture reject before commit (zero effects), drop the response after commit, then race two identical retries within the guarantee. A lookup alone cannot demonstrate safe replay. Count stored orders after the original commit (one), after both retries (one) and after a valid separate purchase with a new key (two, using identical contents only when permitted). For terminal or constrained writes derive the new-intent result and count from the business invariant instead of requiring another effect. Restart the worker between sending and recording its receipt. Check the provider independently. A stub proves only its own boundary. Verify recovery of pending work separately from duplicate suppression.

**Process and storage boundary.** For high-risk concurrent persistence, use independent clients/connections and separate processes when they share the production storage or execution boundary. Set a barrier or fault hook at the actual transaction/acknowledgement gap, rather than relying on timing alone. On disposable persistent storage, terminate the actual worker after the durable effect and before ack, reopen the same database in a fresh process, assert the old receipt and count, then prove completion after recovery. Exercise before-effect termination, acknowledged replay and lease contention where those states exist. Simulated exceptions or an in-memory database establish only logical handling, not persistence across process death. For a remote provider, verify independently or state the missing provider evidence.

**Authorization matrix.** Derive resource access from the contract: shared team data may be visible to peers while a private draft, receipt or operation belongs to its initiating account. Use the same known resource/intent ID with the owner, another member of the same tenant, a member of another tenant, and an unauthenticated actor (when applicable). Test every affected read, write, status and replay route with actual credentials and assert the documented denial and unchanged storage, including no private response fields. Test legitimate shared access as well. Apply the same predicate to cached and durable replay paths after expiry. An organizational filter alone cannot establish account-private access.

## Queues, jobs, and integrations

- Bound each external call by the remaining deadline. Apply backoff and jitter to safe retries and consider a circuit breaker for unstable dependencies.
- Dead-letter queue with alerting.
- Reentrant jobs with persisted progress so they can resume.
- Incoming webhooks: verify the signature, respond fast, process asynchronously, deduplicate.
- Isolate external SDKs behind an adapter in your domain.

## Security (OWASP Top 10)

- **Access control:** authorization checked on the server for **every** endpoint and per resource (avoid IDOR: does this user own this ID?). Deny by default.
- **Injection:** parameterized queries/ORM; never concatenate input into SQL, shell, LDAP, or templates.
- **Authentication:** use established libraries; hash passwords with Argon2id, bcrypt, or the runtime's built-in scrypt; rate limit login and recovery; sessions with `HttpOnly`, `Secure`, `SameSite` cookies.
- **Secrets:** never in code or logs; environment variables or a vault; rotation possible.
- **Sensitive data:** encryption in transit (TLS) and at rest when required; collect the minimum; mask in logs.
- **SSRF:** validate/restrict URLs the server fetches.
- **Dependencies:** lockfile, auditing (`npm audit`, `pip-audit`, Dependabot), no abandoned packages.
- **Configuration:** restricted CORS, security headers, error messages without internal details, debug off in production.
- **Uploads:** validate type and size, store outside the webroot, generated names.
- Negative tests for every authorization rule.

**Adding authentication to an existing API — design checklist** (settle these in discovery, before code; list order is not asking order — ask first what changes the build most):
- **Ownership model:** single shared resource set (just close the door) vs. per-user data (owner column, per-resource checks on every route).
- **Existing data:** what happens to rows without an owner (assign, migrate, delete, keep shared) — this is a migration with a rollback.
- **Client type → mechanism:** browser on the same site (same origin, or the API on a subdomain of the SPA's site, e.g. `app.example.com` + `api.example.com`) → session cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, `Domain` only if subdomains must share it), credentialed CORS for the explicit origin when origins differ, CSRF protection; SPA on a different site → do not rely on cookies: Safari blocks cross-site cookies by default and Firefox partitions them (Total Cookie Protection), so `SameSite=None; Secure` alone is not reliable. Prefer same-site deployment (API on a subdomain of the SPA's site, or proxied under the app's origin), else a bearer token kept in memory; mobile/CLI/service → bearer token or API key (rotation, revocation, storage); third parties → OAuth/OIDC via an established provider.
- **Status codes:** `401` when credentials are missing/invalid, `403` when authenticated but not allowed, `404` instead of `403` when revealing existence leaks data.
- **Lifecycle:** signup, login, logout, password reset, expiry/refresh, lockout/rate limit.
- **Secrets:** from env/secret manager, never in the repo; test credentials only in fixtures.

## Observability

- Structured (JSON) logs with level, correlation/request ID, and domain context; no PII or secrets.
- RED metrics (Rate, Errors, Duration) per endpoint and USE metrics for resources.
- Distributed tracing (OpenTelemetry) across services and queues.
- Honest health checks (liveness/readiness).
- Actionable alerts tied to SLOs, not to every error.

## Configuration and deploy (12-factor)

- Per-environment configuration via variables; the same artifact in every environment.
- Stateless processes; state in backing services.
- Feature flags to decouple deploy from release; remove dead flags.
- Gradual rollout (canary/percentage) for risky changes; tested rollback.
- Graceful shutdown: finish in-flight requests and jobs.
