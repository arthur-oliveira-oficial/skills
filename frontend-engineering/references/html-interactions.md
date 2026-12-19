# Astro, htmx, Alpine and Vite

Use this guide when requested or present in the repository. Identify the rendering owner of each route, the source of the HTML, the asset pipeline and which layer owns interactive state. Preserve the established stack. A Vite dependency alone does not imply a React SPA.

## Astro rendering and islands

- Inspect `astro.config.*`, the adapter, pages, layouts, integrations and the route's prerender choice. Decide whether data is available at build time or requires a request. For personalized data use an appropriate [on-demand route](https://docs.astro.build/en/guides/on-demand-rendering/) and compatible adapter. Keep secrets out of generated HTML and client props.
- Keep content in Astro templates when no browser interaction is needed. For [interactive islands](https://docs.astro.build/en/concepts/islands/) choose a [client directive](https://docs.astro.build/en/reference/directives-reference/) matching urgency. Use `client:load` for immediate controls or `client:visible` for deferrable ones. Check initial HTML, behavior before hydration and first interaction after hydration. Avoid giving two renderers ownership of the same subtree.
- Run the installed check script or `astro check` where configured and the production build. Check the versions of Astro, its checker and TypeScript together. In a local Astro 7.5.2 fixture, TypeScript 7.1.2 built the site but the checker rejected that compiler. The same check passed with TypeScript 6.0.3. Treat a tool mismatch as an unverified check and use a supported checker for the project. Avoid silently downgrading the app. Test direct loads, internal navigation, assets and actual request-time behavior on the matching adapter. [Astro getting started](https://docs.astro.build/en/getting-started/)

## HTML fragments and local state

For [htmx](https://htmx.org/docs/) trace the trigger, verb, URL, target, swap and expected HTML. For [Alpine](https://alpinejs.dev/start-here) place state in the smallest [x-data scope](https://alpinejs.dev/directives/data) that must survive. For example, with both libraries already loaded:

```html
<section x-data="{ count: 0 }">
  <button type="button" x-on:click="count++" x-text="'Count ' + count">Count</button>
  <button type="button" hx-get="/part.html" hx-target="#result" hx-swap="innerHTML">Load</button>
  <div id="result" aria-live="polite"></div>
</section>
```

Increment, load twice and verify that the result changes without resetting the count or duplicating handlers. Swapping the ancestor can discard local state. Check focus, announcements, pending feedback, validation errors and late responses. Test the configured handling of non-2xx responses rather than assuming they swap.

For an edit, deliver a stale fragment after a newer input and after navigation. Before swapping, check the active edit identity and target. Release handlers owned by the replaced fragment. Reopen it, activate once and count callbacks and requests. Preserve the newer draft and focus. Verify that an obsolete fragment cannot re-enable an action after eligibility changes. If a save response disappears, [reconcile its status](screen-states.md#operation-outcomes) before replacing the form or offering resubmission.

If one URL serves a document and a fragment based on `HX-Request`, include that dimension in `Vary`. Serve a full document for history restoration and direct navigation. For htmx 2 check `historyRestoreAsHxRequest`. If the server also selects a representation with `HX-History-Restore-Request`, include both headers in `Vary` on both cacheable responses, preserving existing dimensions. With a warm cache test fragment then restore, the reverse order, and direct entry. Check the response body and the final target for each. Keep private responses out of shared caches. Treat request headers as client input. Enforce authorization and CSRF protection on the server, escape untrusted values and keep sensitive data out of history snapshots. Use text bindings for untrusted content.

## Vite and HTML delivery

Read [Vite's guide](https://vite.dev/guide/) for the installed major. Check Node compatibility, root, base path, public directory, plugins, SSR entry and output directory. In a framework-managed app run its own commands. For standalone Vite run the configured type checks separately, build and serve the resulting files with `vite preview` for local verification. Check nested URLs, refresh, missing assets and the production base path. A static preview cannot run a backend or validate platform rewrites.

For server HTML from [Hono JSX](https://hono.dev/docs/guides/jsx), match the response to the swap target and check the Content-Type. For [Nitro](https://nitro.build/docs/quick-start), verify the route on its server preset. Use the installed engineering-gauntlet guide for server contracts and [browser verification](browser-verification.md) for the interaction.
