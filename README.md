# Skills

Agent skills for Claude Code, Codex, Google Antigravity, and OpenCode. All four use the same `SKILL.md` bundles from this repository.

| Skill | Use it for |
|---|---|
| [`frontend-engineering`](frontend-engineering/SKILL.md) | Web design, implementation and audits from plain HTML and server templates to client applications. Covers interaction, accessibility, responsive layout, performance, `DESIGN.md` and browser verification. |
| [`engineering-gauntlet`](engineering-gauntlet/SKILL.md) | Planning, implementing, debugging, reviewing and delivering software across languages. Covers [domain modeling](engineering-gauntlet/references/domain-modeling.md), [architecture decisions](engineering-gauntlet/references/architecture-decisions.md), data, APIs, testing, formal verification and delivery. |
| [`mobile-engineering`](mobile-engineering/SKILL.md) | Native, cross-platform and installed web apps. Covers [interaction patterns](mobile-engineering/references/app-interactions.md), accessibility, device checks, [offline recovery and release compatibility](mobile-engineering/references/verification.md#durable-operations), signing and distribution. |

The skills are written in English and respond in the language of the user's messages (Brazilian Portuguese when it cannot be determined), including report headings; persisted artifacts (commits, PR text, docs, comments) follow the repository's language. Each has a short `SKILL.md` that routes to `references/` files loaded on demand.

## Choosing technologies

An explicit choice takes precedence. For maintenance, trace the affected code to its module, dependency versions, build and runtime. For a new project with an open choice, weigh the product requirements, deployment constraints, performance budget and maintenance cost. Frameworks, languages, styling tools and libraries can be chosen independently.

The references are optional, task-specific guidance. For example, a Gradle wrapper alone does not identify the framework of a mobile screen. A React project can use plain CSS. A Rust or C++ service uses its own toolchain and the same behavioral and risk checks. For version-sensitive decisions consult the relevant official documentation and verify the installed behavior where possible.

## Install

Choose a skill directory for each agent and install the whole skill folder so its references, scripts, and assets are available.

| Agent | User-wide directory | Directory at the project root | To invoke `frontend-engineering` |
|---|---|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | `~/.claude/skills/` | `.claude/skills/` | `/frontend-engineering` |
| [Codex](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills) | `~/.agents/skills/` | `.agents/skills/` | `$frontend-engineering` |
| [Google Antigravity](https://antigravity.google/docs/skills) (App, CLI, and IDE) | `~/.gemini/config/skills/` | `.agents/skills/` | `/frontend-engineering` in the App or CLI |
| [OpenCode](https://opencode.ai/docs/skills/) | `~/.config/opencode/skills/` | `.opencode/skills/` | `@frontend-engineering` |

For a project shared across all four agents, use `.claude/skills/` for Claude Code and `.agents/skills/` for Codex, Antigravity, and OpenCode. OpenCode also discovers user-wide skills from `~/.claude/skills/` and `~/.agents/skills/`.

Run this from the root of this repository. Set `skills_dir` to the user-wide directory or to an absolute project directory from the table. Symlinks pick up repository updates when you run `git pull`.

```bash
skills_dir="$HOME/.agents/skills"
(
  mkdir -p "$skills_dir" || exit 1
  failed=0
  for skill in frontend-engineering engineering-gauntlet mobile-engineering; do
    target="$skills_dir/$skill"
    if [ -e "$target" ] || [ -L "$target" ]; then
      printf 'Keeping existing entry: %s\n' "$target"
    elif [ ! -f "$PWD/$skill/SKILL.md" ] || ! ln -s "$PWD/$skill" "$target"; then
      printf 'Cannot install %s from %s\n' "$skill" "$PWD" >&2
      failed=1
    fi
    if [ ! -f "$target/SKILL.md" ] || [ ! -r "$target/SKILL.md" ]; then
      printf 'Missing or unreadable: %s/SKILL.md\n' "$target" >&2
      failed=1
    fi
  done
  exit "$failed"
)
```

The installer preserves existing entries and returns a nonzero status for broken links or unreadable skills. Inspect any reported entry before replacing it.

To share checked-in skills with teammates, copy the complete folders into the project directories. Start a new agent session after installation if the skills do not appear in the current session.

Each skill folder carries its own MIT `LICENSE`. The [frontend design practices](frontend-engineering/references/design-sources.md) and [mobile design practices](mobile-engineering/references/design-sources.md) credit the Anthropic frontend-design guide and Taste Skill and adapt their principles for this repository.

## Optional dependency: agent-browser

Browser verification, UI bug reproduction, and exploratory QA use [agent-browser](https://github.com/vercel-labs/agent-browser) (Chrome checks tested on 0.45.1):

```bash
npm i -g agent-browser && agent-browser install
```

- Small changes use a short pass (`frontend-engineering/references/browser-quick.md`). Both CLI passes load the version-matched guide with `agent-browser skills get core` once. Use the bundled `dogfood` workflow only for multi-page apps or flows.
- Video recording (`record start`) needs **ffmpeg**; without it, the skills fall back to one screenshot per step.
- Without the agent-browser CLI, the skills use the host's browser tools (agent-browser MCP, built-in browser) when present; otherwise they report browser checks as **NOT VERIFIED**.

Verification artifacts (screenshots, videos) use **absolute paths** (`"$PWD/.verification/…"`); a relative `.verification/x.png` is parsed by agent-browser as a CSS selector and saved elsewhere. Implementation work writes them to `.verification/` in the target project; the skills do not edit a tracked `.gitignore`, so exclude it locally with ``echo .verification/ >> "$(git rev-parse --git-common-dir)/info/exclude"`` (also works in worktrees). Audit-only work writes nothing into the project and keeps evidence outside it.

## Optional verification tools

For transformations and large input domains, use [property-based tests](engineering-gauntlet/references/property-based-testing.md). For precise critical rules or concurrent effects, use [formal verification](engineering-gauntlet/references/formal-verification.md). Frontend and mobile use these routes when relevant. Visual tasks keep their normal checks.

Run the examples from the repository root with Python 3.12. The retry model also needs Java 21 and a local TLA+ tools jar. The [CI workflow](.github/workflows/formal.yml) pins the jar and checks its SHA-256 digest.

```bash
formal=engineering-gauntlet/scripts/formal
work=$(mktemp -d)
python3 -m venv "$work/venv"
source "$work/venv/bin/activate"
python -m pip install -r "$formal/requirements.txt"
export PYTHONDONTWRITEBYTECODE=1 HYPOTHESIS_STORAGE_DIRECTORY="$work/hypothesis"
python "$formal/transfer.py"
python "$formal/test_transfer.py" -v
TLA2TOOLS_JAR=/absolute/path/to/tla2tools.jar python "$formal/check_retry.py"
```

The CI job checks the bundled examples on pull requests, pushes to `main` or `codex/formal-verification` and manual runs. It expects a witness for the first effect in the atomic model and a duplicate effect in the deliberately broken model. Adapt the obligations, imports and state transitions to the target project before relying on them for application changes.

## How the skills were tested

The frontend-engineering and engineering-gauntlet skills were exercised with subagents on fixture projects (a money bug fix, a vague "add auth" request, a static pricing page, and a UX/a11y audit of a broken signup form), scored against the skill's own rules, fixed, and re-run. Notable rules that came out of it:

- **engineering-gauntlet** scales checks by risk and scope. Preserve the user's index and leave local edits unstaged unless authorized. Test mutations in a disposable copy. Resolve consequential business rules such as rounding before implementing dependent behavior.
- **frontend-engineering:** dedicated accessibility-audit route; known axe blind spots (placeholder-only labels, clickable `<div>`s, focus visibility, charset); short verification pass for small changes; 200% text-resize check; wait for animations before evidence screenshots; no invented "most popular" badges, annual prices show the total billed, and links to pages that don't exist are reported as open items.

The [behavior scenarios](tests/skill-scenarios.md) and [evaluation criteria](tests/skill-expectations.md) cover the three skills individually and together. The architecture update was exercised in walkthroughs with three subagents, including a partially staged Git fixture and an interrupted order in SQLite. Walkthroughs assess the instructions. Browser, installed client and server behavior require separate application evidence.

## Validating the skills

```bash
node scripts/check-skills.mjs
node --test tests/check-skills.test.mjs tests/screen-lifecycle.test.mjs
python3 -I -B tests/test_order_recovery.py -v
python3 -I -B tests/test_order_limit.py -v
python3 -I -B tests/test_android_guide.py -v
```

The Node checks require Node 18+ and no packages. They validate frontmatter, names, description length and characters, the 500-line limit, LICENSE, internal destinations, direct links to Markdown guides in `references/` and a Contents section for long guides. Use local inline links to stable ATX headings instead of numbered SKILL.md steps. Tests exercise wrong destinations, broken sections, Markdown comments and code examples, standalone packages and installation in a disposable home on POSIX. The [coverage inventory](tests/skill-coverage.json) keeps prompts and criteria aligned even when both lose the same ID. Run the checks before committing.

Use unquoted top-level keys followed immediately by a colon and a space. Provide one `name` and `description` each, with a nonblank value on one line. Use simple plain text, single quotes with doubled apostrophes, or double quotes with JSON escapes. Quote values containing YAML punctuation and values that look like null, booleans or numbers. Separate a trailing comment with whitespace. The checker inspects these two fields and leaves nested metadata alone. Use a YAML parser for full document validation.

The [Android guide tests](tests/test_android_guide.py) run the documented shell blocks with simulated tools on POSIX systems. They check installation failures, mismatched versions and wireless target selection without contacting a device.

The [screen lifecycle drill](tests/screen-lifecycle.test.mjs) exercises a replaceable read across screen visits. It controls registration order and queued events. Negative controls show how correct content can hide leaked listeners and a correct listener count can hide stale results. Device, browser and plugin behavior need separate checks.

The [SQLite exercise](tests/test_order_recovery.py) uses only the Python standard library. It checks account-scoped replay after a lost acknowledgement, concurrent claims, changed input and a second intentional purchase. A separate fixture with a 24-hour receipt window tests why a missing receipt after expiry cannot establish whether the original order committed. Its forced replay creates a duplicate. The original exercise removes uniqueness in a temporary database and shows that equal receipts can hide duplicate rows. This verifies the exercise under its assumptions. Repeat the drill at the actual service and client boundaries before claiming application guarantees.

The [order limit drill](tests/test_order_limit.py) covers distinct edits against one cap. Independent SQLite connections exercise both commit orders, concurrent submissions, rollback and a review at the exact limit. Its negative control shows why checking each line separately can admit an invalid sum.

## Versions

- **engineering-gauntlet 2.16.0**, **frontend-engineering 2.17.0** and **mobile-engineering 1.16.0** select technology by task and project evidence. The specialist guides remain available on demand. The [technology scenarios](tests/skill-scenarios.md#technology-choices) cover existing and new projects, mixed repositories, unfamiliar stacks and offline verification.

- **engineering-gauntlet 2.15.0** clarifies review scope, planning for small high-risk fixes, mixed Git changes and recovery after receipt expiry. **frontend-engineering 2.16.0** strengthens modal focus, labels, breakpoint interaction, theme checks and cache variants. **mobile-engineering 1.15.0** verifies Android build identity and covers installed updates, late delivery and recovery. The regression suite checks Markdown examples, behavior coverage, delayed callbacks and database rollback.

- **engineering-gauntlet 2.14.0** adds [usability evaluation](engineering-gauntlet/references/discovery.md#evaluate-a-user-task), prototype limits and evidence for conversion claims. **frontend-engineering 2.15.0** covers [shared change scope](frontend-engineering/references/apply-design-md.md#changing-a-shared-piece), pattern inventories, direct entry, visual grouping and neutral comparisons. **mobile-engineering 1.14.0** adds [return and selection checks](mobile-engineering/references/verification.md#intent-and-orientation), platform comparisons and voluntary exit. The [16 UX exercises](tests/skill-scenarios.md#usability-and-interaction) separate technical outcomes from participant observations.

- **engineering-gauntlet 2.13.0** adds [legacy characterization](engineering-gauntlet/references/contract-and-tdd.md#characterize-existing-behavior), test selection evidence, SDK behavior checks, review by consequence and worker shutdown drills. **frontend-engineering 2.14.0** separates [injected failures](frontend-engineering/references/browser-verification.md#errors-console-network) from unexpected errors, verifies submission effects and distinguishes draft and release content. **mobile-engineering 1.13.0** covers [screen reentry](mobile-engineering/references/verification.md#leaving-and-reopening-a-screen), late plugin handles and stale error delivery.

- **engineering-gauntlet 2.12.0** adds [domain modeling](engineering-gauntlet/references/domain-modeling.md), shared invariants and context mapping. **frontend-engineering 2.13.0** covers [action labels and field normalization](frontend-engineering/references/interface-guidelines.md#action-meaning-and-field-values) and the evidence behind status claims. **mobile-engineering 1.12.0** covers [related edits and policy changes](mobile-engineering/references/verification.md#related-edits-and-policy-changes), old clients and authorization on reconnect.

- **engineering-gauntlet 2.11.0** adds architecture trade-offs, ADRs, risk assessment, fitness functions, [delivery recovery](engineering-gauntlet/references/backend.md#delivery-and-recovery) and isolated mutation checks. **frontend-engineering 2.12.0** covers [unconfirmed actions](frontend-engineering/references/screen-states.md#operation-outcomes), partial failure and reproducible performance checks. **mobile-engineering 1.11.0** adds [durable operation and upgrade checks](mobile-engineering/references/verification.md#durable-operations).

- **2.10.0** — engineering-gauntlet adds [Go HTTP](engineering-gauntlet/references/go-http.md), [PHP](engineering-gauntlet/references/php.md), [.NET](engineering-gauntlet/references/dotnet.md) and [SQLite recovery](engineering-gauntlet/references/sqlite.md), and extends FastAPI, Nitro and Hono JSX coverage. frontend-engineering **2.11.0** covers [HTML interactions](frontend-engineering/references/html-interactions.md). mobile-engineering **1.10.0** adds [Capacitor](mobile-engineering/references/capacitor.md).

- **2.10.0** — frontend-engineering updates [React, Next.js and Tailwind with Vite](frontend-engineering/references/react.md). engineering-gauntlet **2.9.0** adds [TypeScript, Bun and Hono](engineering-gauntlet/references/typescript-bun-hono.md), [Python](engineering-gauntlet/references/python.md), [PostgreSQL and MariaDB](engineering-gauntlet/references/databases.md) and [Prisma and Drizzle](engineering-gauntlet/references/orm.md).

- **1.9.0** — mobile-engineering expands [Android](mobile-engineering/references/android.md) and [React Native](mobile-engineering/references/react-native.md) guidance and adds [Expo workflows](mobile-engineering/references/expo.md). engineering-gauntlet **2.8.0** adds [Kotlin build, coroutine and multiplatform checks](engineering-gauntlet/references/kotlin.md).

- **1.8.0** — mobile-engineering adds [Xcode build and test guidance](mobile-engineering/references/xcode.md) and [managed app catalogs](mobile-engineering/references/managed-app-distribution.md). engineering-gauntlet **2.7.0** covers [Swift package compatibility](engineering-gauntlet/references/swift-packages.md) across Apple destinations.

- **2.9.1** — frontend-engineering updates touch emulation, snapshot refs and CLS reporting for agent-browser 0.45.1. Both frontend-engineering and engineering-gauntlet **2.6.1** use the bundled CLI guide and worktree session names.

- **2.6.0** — engineering-gauntlet adds generated tests, symbolic proofs, finite state exploration and CI examples. frontend-engineering **2.9.0** and mobile-engineering **1.7.0** route critical logic to these checks.

- **2.6.0** — frontend-engineering, from a UI/UX survey of 17 component libraries and galleries (shadcn/ui, Radix, React Aria, Base UI, Mantine, MUI, Chakra, Tailwind Catalyst, Flowbite, Preline, HyperUI, daisyUI, Magic UI, Aceternity, Motion Primitives, Mobbin, Refero) and Behance: default type, spacing, radius, control, layout, colour, depth, and motion values for projects without a theme; a product-vs-showcase rule (light neutral product UI with one highlight element per screen; neon, glass, and glow for marketing pages); AI interface patterns (prompt box, streaming with stop, sources, agent progress, confirmation before effects); a dated-patterns check; a short **required** list in `SKILL.md`, because models that read only `SKILL.md` (Haiku 5.5, GPT-6.2-Sol in Codex) skipped every rule kept in the references; stopping only the servers an agent started, by PID (a Haiku run's `pkill` stopped two other apps); and a report that keeps checks, States, the screenshot count, and Not verified even when the host prefers short replies. Tested on the same task app: Haiku went from 0 to 10 tests and 2 to 5 widths with undo and the slow state; Codex gained the slow state, deleted-elsewhere handling, and stable buttons.
- **2.5.1** — frontend-engineering, from comparing Opus 5.5 and Fable 5.2 builds of the same app: the slow state applies to requests to a `localhost` server (only request-free client state is exempt); floating toasts, banners, and fixed bars must not cover the last list item (checked by scrolling to the end); one `--full` capture with content taller than the viewport, so backgrounds and sidebars that stop at `h-screen` are caught; reports state "screenshots: N taken, N looked at".
- **2.5.0** — frontend-engineering only, with ideas adapted from [diego3g/design-skills](https://github.com/diego3g/design-skills): a screen-state catalogue (data, system, activity, people, interaction; concurrency, expired, slow, partial) with applies / doesn't apply / open marking; a Proposals mode (options on different divergence axes, recommendation first, Current beside them, a temporary area, restate on rejection); critique rules for first glance, one colour moment, aligned rows, no size change on loading/label swaps/selection, hover quieter than selected, banner vs inline, closing faster than opening; states matrix and component index for new components; the shared-piece rule (list usages before propagating); DESIGN.md Overview made decidable (never-like, references with take/avoid), Decisions log and Open questions sections with "(assumed)", a brief interview, role token names, and a drift audit; and `scripts/check-skills.mjs`. A/B-tested on a Bun + React + SQLite task app (two runs per version): the new version handled deleted-in-another-tab, offline/server-down, slow ("still saving…" after 2 s), and same-weight selection, which the old version missed; the follow-up fixes made the same-weight check concrete, required a **States** section in the report, added the slow state to the checklist, and capped screenshots (full size matrix for the default state only) to cut the verification cost.
- **2.4.1** — Sixth round, a second multi-agent Fable run with simulated-human scenarios: safe git on uncommitted work (patch-based re-proof, scoped discard, bisect in a scratch worktree, dirty-path baseline); reviewer diffs without commits and an implementer reply contract; one no-human / authorized-to-build rule with high-risk approval and no merge offer while independent review is unverified; defined risk levels; money float hazard with `ceil`/`floor` and rate domain; plan and design files not created or committed unasked; cross-site cookie guidance; zero-dependency test runner when a project has no tests; one commit rule; shorter final reports; frontend checks labeled by strength (`input`/`dom`/`stub`), host browser tools as a fallback for the CLI, baselines only for substantial changes, one default stack, a no-backend 2xx rule, forced states undone, worktree-safe evidence exclusion, and browser-check fixes (dark mode, SPA, stale reloads, zsh viewport pairs, keyboard false failures).
- **2.4.0** — Fifth round, from a multi-agent Fable audit and simulated-human scenario tests: commits only when allowed, with explicit staging; one approval model (ask before building on business rules when a human is present); PASS/FAIL/NOT VERIFIED reports with risk and approval slots, one report when both skills are active, shorter replies; frontend leads UI work and states which gauntlet gates applied; P0/P1/P2 audit labels and an ask-or-assume rule for unverifiable claims; 320px in the default size list; baselines captured before the first edit; DESIGN.md found outside `docs/design/` and user request over DESIGN.md; inline stack detection, lighter inspection, and a short `browser-quick.md` pass; reply and artifact language rules; routing for UI bugs, performance, dark mode/motion, and frontend review; valid YAML descriptions; idempotent install and a LICENSE per skill.
- **2.3.3** — Fourth round: read-only reviewer subagents, per-item vs. total rounding and float half-cases, agent-browser state resets (`a11y`/`vitals` with a URL re-navigate, `set device` UA persists), label-based target size, text-scaling check for px pages, retake (not delete) stale evidence.
- **2.3.2** — Third round: retake evidence after fixes, zsh-safe session wrapper, audit evidence path in setup, missing viewport meta, no-JS defaults, WCAG 2.5.8 exceptions, high-risk step order, handling of reviewer suggestions, displayed vs. charged amounts.
- **2.3.1** — Second round from the retest: bug route covers regression/money/mutation, auth design checklist, compliance findings in audits, 200% text check, lighter responsive subset for content pages.
- **2.3.0** — Fixes from behavioral tests: absolute evidence paths, audit-only evidence outside the project, risk proportionality, commit before delivery, discriminating tests.

## Credits

The usability exercises and guidance draw on Steve Krug's *Don't Make Me Think, Revisited*, Jennifer Preece, Yvonne Rogers and Helen Sharp's *Interaction Design* (including DECIDE), Alla Kholmatova's *Design Systems*, Jon Yablonski's *Laws of UX*, Donald Norman's *The Design of Everyday Things* and Robin Williams's *The Non-Designer's Design Book*. Additional visual examples draw on Brad Frost's *Atomic Design* article and the Bookey summary of *Refactoring UI*.

The domain modeling guidance and adapted purchase order exercise draw on Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software* (2003), especially chapters 2, 5–7, 9–10 and 14–17.

The guidance on architectural characteristics, styles, trade-offs, fitness functions, decision records and risk assessment draws on Mark Richards and Neal Ford, *Fundamentals of Software Architecture*, 2nd edition (O’Reilly, 2025). The examples and evaluation scenarios apply these ideas to the skills in this repository.

Built on ideas from [obra/superpowers](https://github.com/obra/superpowers), [mattpocock/skills](https://github.com/mattpocock/skills), [anthropics/skills](https://github.com/anthropics/skills), [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines), [emilkowalski/skills](https://github.com/emilkowalski/skills), [diego3g/design-skills](https://github.com/diego3g/design-skills) (MIT), and Anthropic's prompting and skill-authoring guides.
