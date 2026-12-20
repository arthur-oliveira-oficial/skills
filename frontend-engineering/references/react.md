# React with Vite or Next.js

## Contents
- Detect the stack
- New projects
- Next.js (App Router)
- Vite + React (SPA)
- Tailwind CSS (v3 and v4)
- shadcn/ui
- Components
- Data and loading
- Icons
- Performance
- Responsiveness

## Detect the stack

Verify the combination from the route and build scripts. For Astro, htmx, Alpine or server-rendered Hono HTML see [HTML interactions](html-interactions.md).

| Signal | Conclusion |
|---|---|
| `next` in `package.json`, `next.config.*`, `app/` or `pages/` | Next.js. Check the affected route under the root or `src/`. App and Pages routers can coexist. |
| `vite` in `package.json`, `vite.config.*`, `index.html` at the root, `src/main.tsx` | Confirm the React entry and SPA mode. Vite can also be part of a framework build. |
| `react-router`, `@tanstack/react-router` | Routing dependency. Confirm the bundler and rendering mode from scripts and entry points. |
| `tailwindcss` v4 / `@import "tailwindcss"` / `@tailwindcss/vite` | Tailwind v4 (CSS config via `@theme`) |
| `tailwind.config.*` and `@tailwind base` | Tailwind v3 |
| `components.json` and `components/ui/*` | shadcn/ui installed |
| `@radix-ui/*`, `@base-ui/react`, `@base-ui-components/*`, `react-aria-components`, `@headlessui/react` | Headless primitives |
| `@mui/*`, `antd`, `@chakra-ui/*`, `@mantine/*` | Existing component library |
| `pnpm-lock.yaml` / `yarn.lock` / `bun.lock` / `bun.lockb` / `package-lock.json` | Package manager candidates. Confirm the active workspace, manager pin and CI install command. |

Record the detected combination in the final report. Use the established components and theming when maintaining an existing project.

## New projects

After React is chosen in the [project workflow](../SKILL.md#workflow), select only the sections relevant to the actual router, rendering model, build tools and styling. React can use plain CSS and JavaScript. Adopt TypeScript, a CSS framework or a component or icon library only when requested or justified separately.

## Next.js (App Router)

Check [Next.js docs](https://nextjs.org/docs) for the installed version. Follow the route's actual router. Keep Pages Router data APIs in their existing routes. Verify framework settings such as Cache Components before selecting cache APIs.

- Components are Server Components by default. `"use client"` only where there is interactivity or browser APIs, on the smallest possible component. Never make a whole page client-side because of one control.
- Start independent [server reads](https://nextjs.org/docs/app/getting-started/fetching-data) together after required access checks. Separate request deduplication from persistent caching. Specify freshness per resource and test a second visit after mutation. Keep private data scoped to its owner.
- Across [server and client boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components), pass only serializable, necessary data. Keep credentials and database access on the server. Verify that initial server markup matches the first client render.
- Use route state files with the project's extension (e.g. `loading.tsx`, `error.tsx` and `not-found.tsx`); `<Suspense>` for partial streaming.
- For [Server Actions](https://nextjs.org/docs/app/getting-started/mutating-data), authenticate, authorize the resource and validate input inside the action. A hidden control does not prevent direct requests. Exercise pending, rejected, duplicate and successful submissions. Refresh or invalidate the affected view using the project's cache strategy.
- Run the project's lint, type checks and production build separately. Where supported, [next typegen](https://nextjs.org/docs/app/api-reference/cli/next) generates route types before a standalone check. Check a direct URL load, client navigation and browser hydration.
- `next/image` for images, `next/font` for fonts, `next/link` for navigation, `metadata` for `<title>`.
- Do not import server-only code into client components (use `server-only` when useful).

## Vite + React (SPA)

- For a client-only SPA the browser renders the app. Confirm whether SSR or a framework plugin changes that assumption. Do not use Next APIs (`next/image`, `next/link`, `next/font`).
- **Routing:** use the existing router (React Router, TanStack Router). Navigate with `<Link>`; filter/tab/pagination state in the URL (`useSearchParams` or typed search params).
- **Code splitting:** `React.lazy` + `<Suspense>` per route; load heavy modules on demand.
- **Data:** Follow the project's data pattern for caching, loading, errors, retries and optimistic updates. Use TanStack Query where selected. Avoid scattered manual `useEffect` + `fetch`.
- **Route states:** error boundaries per route/area; `Suspense` fallbacks with skeletons.
- **Images:** explicit `width`/`height`, `loading="lazy"` below the fold, `fetchPriority="high"` in React JSX/TSX for the critical hero (plain HTML uses `fetchpriority="high"`). Use modern formats (AVIF/WebP) and type-check against the installed React types.
- **Fonts:** self-host (e.g. `@fontsource/*` or files in `public/`) with `font-display: swap` and `<link rel="preload">` for critical fonts in `index.html`.
- **Title/meta:** update `document.title` per route (the router usually offers a mechanism).
- **Alias:** confirm `@/` in `vite.config.*` (`resolve.alias`) and `tsconfig` (`paths`) before using it.
- **Environment variables:** inspect the configured [Vite exposure prefix](https://vite.dev/guide/env-and-mode), which defaults to `VITE_`. Treat all values embedded into browser code as public.
- For typed projects, run the [TypeScript](https://www.typescriptlang.org/docs/handbook/tsconfig-json.html) check for each affected project. A root config may contain only references. Use the repository's build-mode script or target the browser config with `tsc -p tsconfig.app.json --noEmit` when appropriate. Check tooling separately. Run lint and `vite build`, then exercise the output with `vite preview`.

For a TypeScript regression check, include this minimal example in a disposable TSX file covered by the app's type check. Confirm the file is selected. With React types enforcing the prop name, lowercasing `fetchPriority` should fail and the original should pass.

```tsx
export const hero = <img alt="Hero" src="hero.webp" width={480} height={240} fetchPriority="high" />
```

## Tailwind CSS (v3 and v4)

For [Tailwind v4 with Vite](https://tailwindcss.com/docs/installation/using-vite), install `tailwindcss` and `@tailwindcss/vite` through the existing package manager. Merge the plugin into the current config, preserving aliases and other plugins. Import the CSS entry containing `@import "tailwindcss";` from the app.

```ts
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({ plugins: [react(), tailwindcss()] })
```

For a Next.js project using v4, follow its [PostCSS integration](https://tailwindcss.com/docs/installation/using-postcss) with `@tailwindcss/postcss`. For either pipeline, map variants to complete literal classes instead of interpolating fragments. Check [source detection](https://tailwindcss.com/docs/detecting-classes-in-source-files) and use `@source` for otherwise excluded shared code. Confirm a representative utility appears in production CSS and takes effect in the browser.

- **v4:** CSS-based config — `@import "tailwindcss";` and tokens in `@theme { --color-primary: …; --radius-md: …; }`. `@tailwindcss/vite` plugin in Vite projects. Dark mode via `@custom-variant dark` if the project uses a class.
- **v3:** tokens in `tailwind.config.*` (`theme.extend`), `@tailwind base/components/utilities` directives, `darkMode: 'class'` when applicable.
- Both: semantic tokens as CSS variables (`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--ring`, `--radius`), consumed through classes (`bg-background`, `text-muted-foreground`). Avoid arbitrary colors (`bg-[#3b82f6]`) outside the tokens.
- Combine classes with `cn()` (`clsx` + `tailwind-merge`) and variants with `cva` when the project already uses it or when there are ≥ 2 real variants.
- Do not mix syntax versions: follow the installed version.

## shadcn/ui

Only initialize `shadcn/ui` when selected. Match the project's language, styling and theme configuration. Customize the generated components to match the visual direction and preserve their accessible behavior.

1. Read `components.json` (style, aliases, `rsc: true/false`, Radix or Base UI base).
2. Inspect the existing `components/ui/*`.
3. Use a compatible CLI version and the project’s package manager. Add only the needed components and review generated changes for unintended overwrites.
4. In **Vite**, confirm `rsc: false` and the `@/` alias are configured; `"use client"` in components is irrelevant.
5. Compose from existing primitives; customize to the visual direction while preserving accessible behavior.
6. Do not hand-recreate a complex primitive (Dialog, Popover, Combobox, DropdownMenu, Tabs, Tooltip) that shadcn already provides.

## Components

- Create a component when there is real reuse, independent behavior, or a clear conceptual boundary. Do not fragment JSX into dozens of files to look architected.
- Semantic names, explicit props, small composable primitives, colocated types, predictable state ownership.
- Prefer composition (children, slots, compound components) over boolean props that multiply variants.
- Follow [React](https://react.dev/) state ownership. Derive values during render, put user-triggered work in event handlers and reserve [Effects](https://react.dev/learn/synchronizing-with-effects) for external synchronization. Clean up subscriptions and cancel or ignore superseded requests. Check remounts and out-of-order results. Use stable keys to preserve identity during reordering.
- For a replaceable read, hold A's completion, unmount and remount as B. Deliver A's error while B loads, then repeat with A's success after B resolves. Gate data, error and loading cleanup on current identity. Count active subscriptions during B and after teardown. A callback already queued can survive unsubscription. Keep [durable writes](screen-states.md#operation-outcomes) tied to the original intent.
- Avoid premature generic systems.

## Data and loading

- Use the established data approach.
- Skeletons shaped like the final content; no spinner for everything. A short show delay and minimum visible time to avoid flicker.
- Scope cached decisions by account, context and relevant parameters. Invalidate stale eligibility when related data changes. Use optimistic updates when reversible. Roll back a definite rejection without losing edits. For a missing reply, [reconcile the operation](screen-states.md#operation-outcomes) before retrying or undoing it. Check list, detail, counters and a second visit.
- State that must survive refresh and sharing goes in the URL.

## Icons

Follow the established icon strategy. Where icons are needed, consider existing assets or an appropriate library such as `lucide-react`. Import icons individually and use a consistent size per context. Provide an accessible name for icon-only controls and set `aria-hidden="true"` on decorative icons. Conventional Lucide icons include `Search`, `Settings`, `Plus`, `Trash2`, `Pencil`, `ExternalLink`, `Ellipsis`, `X`, and `Menu`.

## Performance

- Explicit image dimensions (avoid layout shift); preload only what is above the fold.
- Critical fonts preloaded, subset, few variable axes.
- Code splitting per route; lazy loading only for genuinely heavy modules.
- Minimize JS and re-renders; uncontrolled inputs or cheap controlled updates.
- Large lists: virtualization (`@tanstack/react-virtual` if already present) or `content-visibility: auto`.
- Batch DOM reads/writes; long tasks in Web Workers.
- Test with CPU and network throttling (DevTools) and in Safari; whichever you could not run is reported as NOT VERIFIED.
- Apply the [code checklist](quality-checklist.md#code) for dead code, debug output and draft content.

## Responsiveness

Follow `responsive-layout.md` for size classes, per-device patterns, input modality, and the testing protocol. In code:

- When using mobile-first Tailwind, use base classes for compact, then `sm:`/`md:`/`lg:`/`xl:`.
- Reusable components use container queries (`@container`, `@md:`) instead of viewport breakpoints.
- Layout switches that change the component tree (e.g. sidebar ↔ drawer) prefer CSS; when JS is needed, use a `matchMedia` hook that is SSR-safe in Next.js (render a CSS-hidden fallback first, avoid hydration mismatch).
- Never branch on user agent.
