# TypeScript, Bun and Hono

Identify the workspace package, scripts, lockfile, actual production runtime, test runner and deployment adapter. These choices are independent. A Bun lockfile alone does not establish which runtime serves requests. Preserve the existing toolchain.

## TypeScript project boundaries

- Start at the [TypeScript docs](https://www.typescriptlang.org/) and inspect the [effective project](https://www.typescriptlang.org/docs/handbook/tsconfig-json.html), including inherited settings, references and generated declarations. Use the repository's type-check command. For a standalone project with a local compiler, use `tsc -p tsconfig.json --noEmit`. Check referenced projects with the configured build script or `tsc -b` when emit is intended. Confirm the changed file belongs to a checked project.
- Match [module resolution](https://www.typescriptlang.org/docs/handbook/modules/reference.html) to the loader. Check package exports, ESM/CJS boundaries and runtime aliases in the built artifact. TypeScript path mappings alone cannot make a runtime resolve an alias.
- Separate ambient globals per environment. If Bun and Vite disagree on `ImportMeta.hot` or `env`, inspect `types`, triple-slash references and file inclusion. Scope `bun` to the server/tests, `vite/client` to browser source and `node` to Node-based tooling where applicable. Run each config. Avoid masking conflicts with casts or a new `skipLibCheck` exemption.
- Narrow unknown external values through runtime validation. Use discriminated unions for mutually exclusive states. Include rejected inputs in tests even if client types prevent constructing them normally.

## Bun

Use the [Bun docs](https://bun.com/docs) for the installed version. When Bun manages this workspace and its lockfile is committed, use [bun install --frozen-lockfile](https://bun.com/docs/pm/cli/install) for reproducible CI installs. Preserve the workspace root and lockfile format. Investigate a missing native binary or blocked install script before trusting a dependency.

When the project uses Bun as its script runner, run declared scripts with `bun run <script>`. Verify the production entry point under its configured runtime separately. For the Bun test runner use `bun test` with a focused path first. Executing [TypeScript in Bun](https://bun.com/docs/runtime/typescript) or building a bundle does not establish type correctness. Run the compiler separately. For a runtime migration exercise process startup, environment loading, driver compatibility and shutdown on the actual target.

## Hono HTTP contracts

Follow the [Hono framework](https://hono.dev/) and the target's [runtime entry point](https://hono.dev/docs/getting-started/bun). Keep application construction importable without opening a port. Check route grouping and middleware order, especially across nested routers. Return the intended Response and verify the final status, headers and body after middleware.

Use [request validation](https://hono.dev/docs/guides/validation) at the route boundary. For JSON include the correct Content-Type in tests and exercise wrong media type, malformed input and missing fields separately. When applicable cover denied access, tenant scope, unknown routes and sanitized error responses. Keep runtime bindings and credentials out of shared browser modules.

Adapt this [in-process test](https://hono.dev/docs/guides/testing) to the actual app. For a deployed endpoint also verify adapter routing and environment bindings separately.

```ts
import { expect, test } from "bun:test"
import { Hono } from "hono"

const app = new Hono().get("/items/:id", c => {
  const id = c.req.param("id")
  if (!/^[1-9][0-9]*$/.test(id)) return c.json({ error: "invalid id" }, 400)
  return c.json({ id })
})

test("accepts an ID and rejects malformed input", async () => {
  const ok = await app.request("/items/42")
  expect(ok.status).toBe(200)
  expect(await ok.json()).toEqual({ id: "42" })
  expect((await app.request("/items/x")).status).toBe(400)
})
```

## Hono JSX responses

For [Hono JSX](https://hono.dev/docs/guides/jsx) use a TSX entry with the matching transform, typically `jsx: "react-jsx"` and `jsxImportSource: "hono/jsx"`. In a mixed React workspace isolate the server config or use a file-level pragma. Test the actual rendered response, including escaped user text and whether the consumer expects a document or a fragment. Treat raw HTML as a trust boundary.

```tsx
/** @jsxImportSource hono/jsx */
import { Hono } from 'hono'
import { expect, test } from 'bun:test'

const app = new Hono().get('/', c => c.html(<p>{'<demo>'}</p>))
test('HTML response escapes text', async () => {
  const res = await app.request('/')
  expect(res.headers.get('content-type')).toContain('text/html')
  expect(await res.text()).toBe('<p>&lt;demo&gt;</p>')
})
```

## Nitro and Vite

Read the [Nitro quick start](https://nitro.build/docs/quick-start) for the installed major. Distinguish `nitro` v3, older `nitropack` projects and integrations where a parent framework owns discovery. Preserve the existing preset, server directory and plugin configuration. In the v3 Vite setup register `nitro()` from `nitro/vite` once and set `serverDir: "./server"` when using that file layout. Under this configuration `server/api/test.ts` serves `/api/test`.

```ts
import { defineHandler } from "nitro"
export default defineHandler(() => ({ ok: true }))
```

Check the development route and production build separately. For a standalone Node server preset, start the emitted entry such as `node .output/server/index.mjs` on a free loopback port. Confirm status, Content-Type and body. For an edge preset exercise the provider's matching preview and runtime bindings. A static Vite preview alone cannot exercise the server.

For a changed HTML response, exercise the deployed adapter with its real status, headers and fragment contract. When available, use `frontend-engineering` for the consuming page, including late swaps, draft preservation and recovery. Otherwise exercise the page directly or record the unverified interaction.
