# Engineering skills for coding agents

Use these skills with Codex, Claude Code, Google Antigravity or OpenCode to plan, build, review and verify software. Start with the skill closest to the task. Combine them when a change crosses the browser, an installed app and a service.

[Install](#install) · [Example prompts](#example-prompts) · [How the skills work together](#how-the-skills-work-together) · [Verification](#what-counts-as-evidence) · [Browser setup](#optional-dependency-agent-browser) · [Tests](#validating-the-skills) · [Formal examples](#optional-verification-tools) · [Versions](#versions)

## Choose a skill

| If you need to… | Start with | What to expect |
|---|---|---|
| Fix a bug, design an API, change a business rule, review a migration or ship a release | [`engineering-gauntlet`](#engineering-gauntlet) | A decision or change tied to observable behavior, tests, risk and recovery |
| Build a web page, improve a dashboard, compare designs or audit accessibility | [`frontend-engineering`](#frontend-engineering) | A design or implementation with screen states, interaction checks and browser evidence |
| Build a mobile flow, diagnose an installed app, handle offline work or prepare a store release | [`mobile-engineering`](#mobile-engineering) | A platform-specific journey, device or simulator observations and release checks |

Each skill works independently. Its `SKILL.md` entry point selects the relevant guides on demand. The three packages contain **59 reference guides**. If a companion skill is missing, the agent checks the affected behavior directly where possible and reports any gaps.

## Install

Choose a **user-wide** directory for personal use or a **project** directory to share skills with a team. The examples show how to invoke one skill. Replace `frontend-engineering` with `engineering-gauntlet` or `mobile-engineering` as needed.

| Agent and documentation | User-wide directory | Directory at project root | Example invocation |
|---|---|---|---|
| [Codex CLI or IDE](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills) | `~/.agents/skills/` | `.agents/skills/` | `$frontend-engineering` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `~/.claude/skills/` | `.claude/skills/` | `/frontend-engineering` |
| [Google Antigravity](https://antigravity.google/docs/skills/) | `~/.gemini/config/skills/` | `.agents/skills/` | `/frontend-engineering` in the App or CLI |
| [OpenCode](https://opencode.ai/docs/skills/) | `~/.config/opencode/skills/` | `.opencode/skills/` | `@frontend-engineering` |

For a project shared across all four agents, use `.claude/skills/` for Claude Code and `.agents/skills/` for Codex, Antigravity and OpenCode. OpenCode also discovers skills in `~/.claude/skills/` and `~/.agents/skills/`.

### Local installation with symlinks

If you already have a checkout, open its root. Otherwise clone the repository first.

```sh
git clone https://github.com/arthur-oliveira-oficial/skills.git && cd skills
```

Run the block below in Bash on macOS or Linux. It links all three packages to the Codex user directory by default. Change `skills_dir` to another location from the table, using an absolute path. To install a subset, keep only the desired names in the `for` loop.

```bash
skills_dir="$HOME/.agents/skills"
(
  mkdir -p "$skills_dir" || exit 1
  failed=0
  # Read the single-line fields used by these packages.
  field() {
    awk -v key="$2" 'NR == 1 && $0 != "---" { exit 1 }
      NR > 1 && $0 == "---" { if (n == 1) print value; exit }
      $1 == key { n++; value = $2 }' "$1"
  }
  for skill in frontend-engineering engineering-gauntlet mobile-engineering; do
    target="$skills_dir/$skill"
    if [ -e "$target" ] || [ -L "$target" ]; then
      printf 'Keeping existing entry: %s\n' "$target"
    elif [ ! -f "$PWD/$skill/SKILL.md" ] || ! ln -s "$PWD/$skill" "$target"; then
      printf 'Cannot install %s from %s\n' "$skill" "$PWD" >&2
      failed=1
    fi
    entry="$target/SKILL.md"
    if [ ! -f "$entry" ] || [ ! -r "$entry" ]; then
      printf 'Missing or unreadable: %s\n' "$entry" >&2
      failed=1
      continue
    fi
    version=$(field "$entry" version:)
    if [ "$(field "$entry" name:)" != "$skill" ] || [ -z "$version" ]; then
      printf 'Unexpected package or missing version: %s\n' "$entry" >&2
      failed=1
    elif [ "$version" != "$(field "$skill/SKILL.md" version:)" ]; then
      printf 'Different version preserved: %s (%s)\n' "$skill" "$version" >&2
    fi
    set -- "$skill/LICENSE" "$skill"/references/*.md
    if [ "$skill" = engineering-gauntlet ]; then
      set -- "$@" "$skill"/scripts/*.sh "$skill"/scripts/formal/*.{cfg,tla,py,txt}
    fi
    for source do
      file="$skills_dir/$source"
      if [ ! -f "$file" ] || [ ! -s "$file" ] || [ ! -r "$file" ]; then
        printf 'Missing or unreadable: %s\n' "$file" >&2
        failed=1
      fi
    done
  done
  exit "$failed"
)
```

The script preserves existing entries. It exits with a failure if a link is broken, the package name is wrong, the version is missing or a required file from this checkout is missing, empty or unreadable. A version difference triggers a warning. Inspect the destination if you expected an update. The installer checks presence, identity and readability. Run the package validator for link and content checks.

- **Verify** that the destination contains `<skill-name>/SKILL.md` and `<skill-name>/references/`. Start a fresh agent session and try a prompt below.
- **Update** a linked installation by updating this checkout. If you move the checkout, inspect and replace the affected links.
- **Share a project** or install without symlinks by copying each complete skill directory into your chosen location. Include the bundled scripts and license. Refresh copies when upgrading. Avoid committing machine-specific symlinks.

The skills are written in English. They answer in the user's language, defaulting to Brazilian Portuguese when the language is unclear. Commits, code comments and project documentation follow the repository's language.

## Example prompts

These prompts use Codex syntax. Replace the prefix using the [installation table](#install) and supply the real feature, route or device.

**Plan a change before editing**

> $engineering-gauntlet Plan a migration from a single customer status to separate sales and support rules. Identify readers and writers, compatibility risks, acceptance tests and rollback. Keep the plan in chat and leave the repository unchanged.

**Fix a regression**

> $engineering-gauntlet Two retries can create duplicate invoices. Reproduce the failure in a disposable database, fix the cause and show the stored invoice count before and after. Leave the changes unstaged.

**Compare designs**

> $frontend-engineering Propose two layouts for the product comparison screen. Use our existing DESIGN.md, keep the prototypes outside published routes and explain how we could test which layout helps people choose.

**Audit without editing**

> $frontend-engineering Audit the checkout at /checkout on mobile and desktop. Check keyboard focus, labels, validation, slow responses and duplicate submissions. Use test data, rank the findings and include reproduction steps. Do not edit the project.

**Check an installed update**

> $mobile-engineering Verify that an Android update preserves an unsent draft. Check the installed package and version before launch, reopen offline, then reconnect. Report what you observed on the device and what still needs server evidence.

**Work across all three packages**

> $engineering-gauntlet $frontend-engineering $mobile-engineering Fix order recovery after a lost confirmation. Test browser reload and app restart against the same test service. Show that a retry creates no duplicate and a deliberate second purchase still works.

## How the skills work together

Suppose a customer submits an order, the server saves it and the confirmation never reaches the screen. A retry button, a success message and a database row each answer a different question.

| Responsibility | What the agent checks |
|---|---|
| Engineering | Drop the response after commit in a fixture. Within the deduplication window, replay the same account, input and operation ID. Count stored orders after the first commit, after replay and after a deliberate second order with a new ID. Expect **1 → 1 → 2**. |
| Frontend | Show an uncertain outcome while the result is unknown. Preserve the relevant input, reload, open another tab and confirm both views agree with the authorized order status. |
| Mobile | Terminate and restart the installed app. Confirm the same operation survives, switch accounts and verify the previous user's result cannot appear in the new session. |
| Shared report | Connect browser and device observations to the service record. If the receipt expired and lookup returns nothing, hold resubmission until the original effect can be reconciled. |

For an installed PWA or TWA, mobile leads installation, updates and system navigation. Frontend checks the web experience. Engineering checks persistence and service behavior. A local styling fix usually needs only the focused browser checks.

## Choosing technologies

1. **Respect the request.** Use the chosen stack and any constraints on dependencies, hosting or client scripts. A migration assessment compares options and leaves the project untouched.
2. **Trace existing code.** Follow the affected entry point to its module, dependencies, build, CI job and production runtime. A Bun lockfile alone cannot tell you whether the server runs on Node. An Android wrapper alone cannot identify the framework rendering a screen.
3. **For a new project**, weigh the workload, performance budget, team experience and maintenance cost. A static page may need only HTML and CSS. An offline editing application may justify a client framework and persistent queue. Select styling and component libraries separately.
4. **For an unfamiliar stack**, use the project's own tools. Apply the same business rules, acceptance criteria and risk checks. Resolve uncertain APIs against official documentation for the installed version and a focused local check. When offline, identify what remains uncertain.

## Engineering Gauntlet

[Open `engineering-gauntlet/SKILL.md`](engineering-gauntlet/SKILL.md) · 26 guides

Use this skill when correctness depends on a business rule, a data boundary or the interaction between services. A small bug fix starts with a reproduction. A larger change can produce a specification, architecture decision, implementation plan and release checks.

### From requirements to delivery

| Task | Guides and decisions |
|---|---|
| Understand the problem | [Discovery](engineering-gauntlet/references/discovery.md) separates reversible decisions from missing rules about money, permissions or data. [Implementation planning](engineering-gauntlet/references/implementation-plan.md) maps requirements to acceptance criteria, tasks, risks and evidence. |
| Choose an architecture | Compare a modular monolith, separate services and event-driven communication under the same constraints. Write an [architecture decision record](engineering-gauntlet/references/architecture-decisions.md) with trade-offs, an owner and a measurable review trigger. |
| Model the domain | [Domain-driven design](engineering-gauntlet/references/domain-modeling.md) identifies conflicting terminology, bounded contexts, entities, value objects, aggregates and rules that must hold across records. |
| Refactor safely | [Module design](engineering-gauntlet/references/architecture.md) examines coupling, interfaces and the cost of abstractions. [Behavioral contracts and TDD](engineering-gauntlet/references/contract-and-tdd.md) capture legacy behavior and test the intended change before refactoring. Review names, responsibilities and duplication as the code changes. |
| Investigate a failure | [Systematic debugging](engineering-gauntlet/references/debugging.md) traces the failure to its source, isolates a hypothesis and repeats the original reproduction after the fix. |
| Build a service | [Backend engineering](engineering-gauntlet/references/backend.md) covers API contracts, validation, authentication, authorization, safe error reporting, dependency behavior, queues, idempotency and recovery after uncertain writes. |
| Choose tests | Check [test selection and evidence](engineering-gauntlet/references/verification-and-evidence.md) across unit, integration and end-to-end tests. Detect architectural drift and deliberate regressions. [Generated tests](engineering-gauntlet/references/property-based-testing.md) and [formal verification](engineering-gauntlet/references/formal-verification.md) address larger input spaces and critical invariants. |
| Organize the work | [Execution](engineering-gauntlet/references/execution.md) covers incremental work, checkpoints and authorized delegation. [Prompts and agents](engineering-gauntlet/references/prompts-and-agents.md) cover reusable instructions, skill evaluation, `AGENTS.md` and `CLAUDE.md`. |
| Review and deliver | Use [risk and review guidance](engineering-gauntlet/references/risk-and-review.md) to identify high-impact changes and independent checks. [Delivery](engineering-gauntlet/references/delivery.md) covers review feedback, mixed staged and unstaged edits, commits, branches and pull requests. |
| Operate a release | Follow the [deployment checks](engineering-gauntlet/references/operations.md) for the target revision, migration prerequisites, service health, worker shutdown, rollout signals and recovery. |

### Language, runtime and storage guides

| Area | Specialized coverage |
|---|---|
| HTTP services | [Go](engineering-gauntlet/references/go-http.md) with Fiber and Gin, [PHP](engineering-gauntlet/references/php.md) with Symfony, Laravel, Slim and FrankenPHP, and [.NET](engineering-gauntlet/references/dotnet.md) with ASP.NET Core |
| Application tooling | [Python and FastAPI](engineering-gauntlet/references/python.md) environments, imports, async cleanup and test discovery. [TypeScript, Bun, Hono and Nitro](engineering-gauntlet/references/typescript-bun-hono.md) project boundaries, JSX, runtime and deployment adapters |
| Shared and native code | [Kotlin](engineering-gauntlet/references/kotlin.md) builds, coroutines, Flow and multiplatform code. [Swift packages](engineering-gauntlet/references/swift-packages.md) compiler settings, deployment targets and platform availability |
| Databases | [PostgreSQL and MariaDB](engineering-gauntlet/references/databases.md) plans, indexes, schema changes and transactions. [SQLite](engineering-gauntlet/references/sqlite.md) locking, write-ahead logging, checkpoints and Litestream recovery |
| Object-relational mapping | [Prisma and Drizzle](engineering-gauntlet/references/orm.md) schema changes, migrations, generated clients and verification against the target database |

## Frontend Engineering

[Open `frontend-engineering/SKILL.md`](frontend-engineering/SKILL.md) · 15 guides

Use this skill for a landing page, dashboard, form, checkout, component library or usability review. For new screens, define what someone is trying to do and how they will know it worked. For existing screens, preserve the design system and check other places that share the changed component.

| Task | Guides and decisions |
|---|---|
| Set visual direction | [Web design practices](frontend-engineering/references/design-sources.md) connect the page to the visitor's goal. [Visual direction](frontend-engineering/references/visual-direction.md) covers hierarchy, imagery, typography, spacing, color, surfaces and motion. |
| Compare alternatives | [Design proposals](frontend-engineering/references/proposals.md) keep experiments isolated, identify meaningful differences and set criteria for comparing task completion, errors and preferences. |
| Maintain a design system | [Create or audit DESIGN.md](frontend-engineering/references/design-md.md) for tokens, patterns and open decisions. [Apply it to code](frontend-engineering/references/apply-design-md.md) by mapping roles to components, checking shared consumers and verifying visual changes. |
| Improve interaction | [Interface guidelines](frontend-engineering/references/interface-guidelines.md) cover focus, forms, labels, navigation, feedback, touch and AI interfaces. [UX laws and heuristics](frontend-engineering/references/ux-laws.md) help diagnose friction, hidden choices and misleading interactions. |
| Design for failure and recovery | [Screen states](frontend-engineering/references/screen-states.md) cover data, system, activity, people and interaction. Work through loading, empty results, partial failures, permissions, stale edits, optimistic updates and lost confirmations. |
| Adapt to different screens | [Responsive layout](frontend-engineering/references/responsive-layout.md) maps content to available space, container sizes, input methods and breakpoints. Verify both sides of a layout transition. |
| Implement with the chosen stack | [HTML interactions](frontend-engineering/references/html-interactions.md) cover Astro, htmx, Alpine.js, Hono HTML and Vite. [React](frontend-engineering/references/react.md) covers Next.js boundaries, Vite applications, state, loading, optional styling integrations and performance. |
| Verify in a browser | [Quick checks](frontend-engineering/references/browser-quick.md) target a small edit. [Full browser verification](frontend-engineering/references/browser-verification.md) covers direct links, responsive sizes, real input, modal focus, touch, accessibility, themes, reduced motion, performance, console and network errors. |
| Check the deliverable | [Quality checklist](frontend-engineering/references/quality-checklist.md) tests realistic and extreme data, feedback, stability and release content. [Print verification](frontend-engineering/references/print-verification.md) checks the actual generated PDF or print preview for clipping, pagination and missing content. |

A web audit ranks each finding and includes the affected screen, initial conditions, reproduction steps, expected and observed results, evidence and recommended fix. Check both edges at 320 px. For repeated submissions, capture the full request list before filtering HTTP errors and compare it with stored effects. **P0** flags a blocked task, data exposure or compliance issue. **P1** covers WCAG 2.2 A/AA failures or major friction. **P2** covers polish.

An implementation report distinguishes real input, DOM measurements and simulated responses. For new screens it also records which states were exercised or remain open, how many screenshots were taken and how many were reviewed.

## Mobile Engineering

[Open `mobile-engineering/SKILL.md`](mobile-engineering/SKILL.md) · 18 guides

Use this skill when the installed application, device, operating system or distribution channel changes the result. Trace the user journey from its entry point through the screen, shared logic and native integration. Check what happens after leaving and returning.

| Task | Guides and decisions |
|---|---|
| Design a mobile journey | [Mobile design practices](mobile-engineering/references/design-sources.md) compare the same task across platforms. [UI patterns](mobile-engineering/references/patterns.md) and [mobile design directions](mobile-engineering/references/mobile-design-2026.md) cover visual identity, adaptive layouts and platform conventions. |
| Improve everyday interactions | [Patterns from 20 apps](mobile-engineering/references/app-interactions.md) cover capture, messaging, travel, delivery, playback, recommendations, reminders, opt-outs and interrupted tasks. |
| Verify behavior over time | [Journey verification](mobile-engineering/references/verification.md) covers accessibility, wrong taps, navigation, late callbacks, listener cleanup, account changes, offline queues, conflicts, migrations and older clients. |
| Build for Android | [Android implementation](mobile-engineering/references/android.md) covers Kotlin, Gradle, Compose, Views, lifecycle, system Back, foldables and adaptive navigation. |
| Build for Apple devices | [Apple implementation](mobile-engineering/references/apple.md) covers SwiftUI, UIKit, iPhone and iPad navigation, Dynamic Type and VoiceOver. [Xcode](mobile-engineering/references/xcode.md) checks schemes, SDKs, destinations, selected tests and result bundles. |
| Share code across platforms | [React Native](mobile-engineering/references/react-native.md) traces navigation, shared state and native modules. [Expo](mobile-engineering/references/expo.md) checks development builds, SDK upgrades and the update actually loaded. [Capacitor](mobile-engineering/references/capacitor.md) checks packaged assets, native plugins and callback delivery. |
| Ship an installable web app | [Progressive Web Apps](mobile-engineering/references/pwa.md) cover installation, offline behavior and service worker updates. [Trusted Web Activities](mobile-engineering/references/twa.md) cover Android wrappers, origin association, signing and browser controls. |
| Test a physical Android device | [USB verification](mobile-engineering/references/android-usb.md) checks the APK, installed package, version and launcher component before confirming the activity on screen. [Wireless debugging](mobile-engineering/references/android-wifi.md) distinguishes pairing from a usable connection and verifies the selected device. |
| Prepare distribution | [Google Play](mobile-engineering/references/google-play.md) covers signing, bundles and testing tracks. [App Store and TestFlight](mobile-engineering/references/app-store.md) covers archives and review submission. [Managed App Distribution](mobile-engineering/references/managed-app-distribution.md) covers enterprise catalogs, entitlements and assignments. |

For an upgrade, start with existing data and an open draft. Record the version before and after, interrupt the process where relevant and verify the saved data on return. A clean install answers a separate question. Pausing a rollout leaves already installed versions and migrated data in place.

## What counts as evidence

A useful report states what changed, the exact commands or observations, the result and any remaining risk. A review-only request produces findings without project edits. A plan-only request stops at the plan. Implementation stays local and unstaged unless the user authorizes staging or delivery. A push, a database migration, a store submission and a production rollout are separate actions.

| Claim | Evidence to look for |
|---|---|
| A bug is fixed | The failing behavior was reproduced where feasible, the cause was identified and the same check passed after the change. |
| A test passed | The intended case ran on the relevant build and target. Skipped or filtered cases are accounted for. |
| A web control works | The control receives the intended input and the expected result appears. A visible button may still be covered by a transparent layer. |
| An installed feature works | The intended package, version and device are identified. The journey ran on that target. A simulated camera response leaves physical capture unverified. |
| An operation completed | A record or receipt from the system responsible for the effect confirms the outcome. |
| Users understand a flow | Observed participants complete a neutrally worded task. Automated runs establish technical behavior only. |

Reports use **PASS**, **FAIL** and **NOT VERIFIED**. A missing device, unavailable service or inconclusive proof should appear with its impact. Keep secrets, personal data and session credentials out of shared evidence.

### Choosing verification depth

A copy change may need one focused check. A two-line authorization change can require several. Select the techniques that address the failure mode.

| Technique | Useful question |
|---|---|
| Examples, unit and integration tests | Does the real code handle expected, invalid and boundary inputs? |
| Property-based and differential tests | Does the rule hold across generated inputs and agree with an independent result? |
| Mutation testing | Does the test fail if a critical guard is deliberately removed in a disposable copy? |
| Symbolic checks with Z3 | Can a valid input violate a precisely stated arithmetic or policy rule under these assumptions? |
| State exploration with TLA+ and TLC | Can retries, delayed messages or concurrent transitions break an invariant in the bounded model? |

## Optional dependency: agent-browser

The web guides use [agent-browser](https://github.com/vercel-labs/agent-browser) for interactive checks. If the CLI is unavailable, use the host’s browser tools. If no browser can run, report the affected checks as **NOT VERIFIED**.

```bash
npm install -g agent-browser && agent-browser install
```

The CLI examples were exercised with version 0.45.1. Check `agent-browser --version` and load `agent-browser skills get core` for the installed syntax. Use the bundled `dogfood` workflow for multi-page exploration. Recording requires FFmpeg. Screenshots can document individual steps when recording is unavailable.

Use a separate session for each concurrent task. Confirm the target route, user role and build before collecting evidence. Use absolute paths and review the captures before calling a check complete.

| Context | Evidence location |
|---|---|
| Implementation in the main checkout | `<project-root>/.verification/`, after confirming Git ignores each destination locally. Use temporary storage if uncertain |
| Implementation in a linked worktree | `<git-common-dir>/verification/<task-slug>/` |
| Audit, review or diagnosis only | A temporary directory outside the project |

## Validating the skills

Run each Bash block as a unit from the repository root. The test blocks stop on the first failure in a subshell so your interactive shell stays open. The [Skill verification workflow](.github/workflows/formal.yml) uses Node 22 and Python 3.12 on Linux. The core checks use built-in modules. The installation and Android shell tests target POSIX environments.

```bash
(
set -e
node scripts/check-skills.mjs
node --test tests/*.test.mjs
python3 -I -B tests/test_order_recovery.py -v
python3 -I -B tests/test_order_limit.py -v
python3 -I -B tests/test_android_guide.py -v
python3 -I -B tests/test_behavior.py -v
)
```

| Check | What a passing run establishes |
|---|---|
| [Package validator](scripts/check-skills.mjs) and [regression tests](tests/check-skills.test.mjs) | Required metadata, package size limits, licenses, local links, specialist guide retention, standalone loading and installer behavior in a temporary home |
| [Concurrent edits](tests/concurrent-edits.test.mjs) | A local HTTP fixture checks version conflicts, missing persistence, stale responses, rendering and a lost update. Optional Chrome checks preserve the losing draft in both save orders, across further edit and reload, and require another review if a third writer wins. See the [two-tab drill](frontend-engineering/references/quality-checklist.md#concurrent-edits). |
| [Screen lifecycle](tests/screen-lifecycle.test.mjs) | A queued callback from an old screen cannot overwrite a new result or clear its loading indicator in the example. Listener cleanup is measured separately. Account-transition fixtures challenge stale visible content during delayed or failed loads. |
| [Order recovery](tests/test_order_recovery.py) | The SQLite fixtures distinguish a retry from a new purchase, challenge same-tenant receipt access, demonstrate an ambiguous expired receipt and exercise real process death before/after persistence and acknowledgment. |
| [Order limits](tests/test_order_limit.py) | Independent connections exercise concurrent edits, rollback and the combined order limit in SQLite. |
| [Android guides](tests/test_android_guide.py) | The documented shell commands stop on failed builds or mismatched installs and select a wireless target using simulated tools. |

The [README tests](tests/readme.test.mjs) check local links, anchors, versions, counts and the documented shell commands. The [browser regressions](tests/browser.test.mjs) cover duplicate requests and clipping. Run `BROWSER_TEST=1 node --test tests/browser.test.mjs tests/concurrent-edits.test.mjs` for the live browser checks after [browser setup](#optional-dependency-agent-browser).

Run `python3 -I -B tests/android_emulator.py` for the [optional Android integration test](tests/android_emulator.py). It builds a minimal APK whose launcher omits DEFAULT and verifies the installed version, explicit launch and visible text in a disposable emulator. The build uses Android SDK tools directly. The Gradle and apkanalyzer steps are covered by simulations in the core suite.

Use macOS or Linux, JDK 21, free ports 5682 and 5683, and `ANDROID_HOME` with platform-tools, emulator, build-tools 36.0.0, the android-36 platform and an installed system image. The default is `system-images/android-37.0/google_apis_playstore/arm64-v8a`. Pass `--image` with an SDK-relative path for a compatible alternative.

The [delivery and draft models](tests/delivery.test.mjs) exercise a crash after commit, logical redelivery and simultaneous draft edits. The [Git exercise](engineering-gauntlet/scripts/mixed-index.sh) creates its own repository and checks that a scoped commit preserves staged and unstaged edits. These controlled cases leave actual providers, devices and concurrent editors to be checked in the target project.

### How the skills were tested

The [94 behavior scenarios](tests/skill-scenarios.md) exercise individual packages and cross-platform decisions. The [coverage inventory](tests/skill-coverage.json) assigns each case to the relevant skills. Structural tests check that each prompt and its [evaluation criterion](tests/skill-expectations.md) remain present. The [evaluation runner](scripts/behavior.py) collects answers separately from reviews. Its default six cases cover lost confirmations, expired receipts, account changes, a read-only audit, offline verification and migration assessment.

1. Set `run="$(mktemp -d)/trial"` and run `python3 scripts/behavior.py prepare "$run"`. Append `all` for every scenario or list case IDs such as `M2 Z11`. Give each respondent the applicable skill and its prompt JSON only. Save the answer in `$run/answers/<ID>.md`.
2. Run `python3 scripts/behavior.py review "$run"`. Give each JSON request under `$run/review/` to an independent reviewer. Save its JSON verdict under the same filename in `$run/grades/`. Use separate sessions when possible. Record reused context and repeat the same task on previous and proposed versions in separate directories.
3. Run `python3 scripts/behavior.py score "$run"`. Exit 0 requires every review to pass, 1 indicates a failed case and 2 flags missing, inconclusive or invalid evidence. The runner checks exact quotes and ties grades to the prompt, criterion and answer. A reviewer judges meaning.
4. Exercise critical claims in a disposable project. For example, try a partially staged Git file, a payment calculation with a misleading test filter or a page with a blocked click. Confirm a deliberately broken version fails the check.

Run the full battery twice in separate directories. Use `python3 scripts/behavior.py prepare "$run" all` for the original prompts and append `--variations` for the [88 changed conditions](tests/skill-variations.md). Follow the same review steps and run `python3 scripts/behavior.py score "$run" --expect all` for each. For a subset, pass its IDs after `--expect`. Use `--context` at preparation to record the respondent, reviewer and session reuse. Keep the code revision and package files unchanged through scoring. The runner checks the independent selection, catalog, package fingerprints and exact artifact sets. Keep the original run for comparison. Prepare a new run after changes.

For automated evaluation, add `--runner /absolute/path/to/adapter` to each of the first two commands. Use trusted, separate adapters for answering and judging. Each receives one JSON request on stdin per process and has 300 seconds. The first outputs plain answer text. The second outputs a JSON object with `status` (PASS, FAIL or NOT VERIFIED), `evidence` (a verbatim excerpt) and `reason`. Configure the responder with the relevant skill and a fresh session. The [runner tests](tests/test_behavior.py) exercise the protocol without external services. CI does not send prompts to a model.

### Select by impact

Run `python3 scripts/behavior.py prepare "$run" --since origin/main` in the proposed checkout. This compares the base commit with the working tree, including staged, unstaged and untracked non-ignored files. Alternatively pass the complete path list with `--changed frontend-engineering/references/screen-states.md`. Include both paths for renames. The [impact map](tests/skill-impact.json) groups reference filenames under the sections that route to them. An entry point change includes its entire package inventory. Each automatic run includes Z3, D7, M2, D9, X1, Z1, G6 and F7 for authorization, account isolation, integrity and recovery. Every reason appears on stdout and in selection.json.

An empty diff, unknown path, invalid map or unavailable base triggers all scenarios. A broken catalog blocks evaluation. Update the map alongside the coverage inventory. CI archives the selected prompts and manifest without running an agent. The explicit smoke and manual modes retain their original scope.

### Compare two versions

Use one copy of the runner and catalog from the proposal. Put the old revision in a separate Git checkout. Keep both trees unchanged until comparison. For example, set `pair=$(mktemp -d)`, `baseline=/absolute/path/to/old-checkout` and `conditions='respondent and judge versions, tools, temperature, seed, package assignments and session policy'` with actual values.

1. Run `python3 scripts/behavior.py prepare "$pair/old" all --packages "$baseline" --context "$conditions"` and `python3 scripts/behavior.py prepare "$pair/new" all --context "$conditions"`. For smaller runs use the same IDs or the same proposal-side impact options twice. Repeat separately with `--variations`.
2. Collect and review both runs as above. The answer adapter receives the package checkout in `SKILL_ROOT`. Load only assigned skills from there. Isolate sessions and keep the judge blind to package identity. The runner checks executable hashes and declared conditions. It cannot verify hidden model settings, session isolation or what an adapter actually loaded.
3. Run `python3 scripts/behavior.py compare "$pair/old" "$pair/new" --expect all`. Add `--json > "$pair/report.json"` for CI. Store reports privately alongside the runs. They include prompts, answers, criteria, versions, quoted evidence and reasons. Incompatible runs or unsupported evidence invalidate comparison.

PASS to FAIL is a regression (exit 1), FAIL to PASS an improvement. Both can occur together (`mixed`). Any NOT VERIFIED pair is inconclusive (exit 2 unless a regression takes precedence). Other comparisons exit 0, including unchanged failures. Use `score` separately to require an all-green candidate.

<details>
<summary>Maintaining the package structure</summary>

Keep the full skill directory self-contained. A symlink may install the entire package. Inside it, use portable relative links that stay in the package and avoid cycles. Link its Markdown guides directly from `SKILL.md` and link to stable headings instead of numbered instructions. Keep `SKILL.md` under 500 lines. Include a `## Contents` section in references longer than 100 lines.

Use a single top-level `name` and `description`, each on one line with unquoted keys. Quote values that contain YAML punctuation or resemble numbers, booleans or null. The local checker inspects these fields and leaves nested metadata alone. Use a YAML parser for complete document validation.

When adding a behavior case, update its prompt, rubric and coverage entry together. Explain any intentional removal. Recheck the affected skill in isolation and in combination with its companions.

</details>

## Optional verification tools

The [formal examples](engineering-gauntlet/scripts/formal/) exercise a money transfer and a retry protocol. Use Python 3.12 in a disposable environment. The retry example also requires Java 21 and a local TLA+ tools JAR. The [CI workflow](.github/workflows/formal.yml) includes the download URL and expected SHA-256 digest. Set `TLA2TOOLS_JAR` to the absolute path of the verified JAR, for example `export TLA2TOOLS_JAR="$HOME/tools/tla2tools.jar"`.

```bash
(
set -e
formal=engineering-gauntlet/scripts/formal
work=$(mktemp -d)
python3 -m venv "$work/venv"
source "$work/venv/bin/activate"
python -m pip install -r "$formal/requirements.txt"
export PYTHONDONTWRITEBYTECODE=1 HYPOTHESIS_STORAGE_DIRECTORY="$work/hypothesis"
python "$formal/transfer.py"
python "$formal/test_transfer.py" -v
python "$formal/check_retry.py"
)
```

- [Transfer](engineering-gauntlet/scripts/formal/transfer.py) checks reachability, balance conservation, exact debit and credit, and available funds. [Tests](engineering-gauntlet/scripts/formal/test_transfer.py) challenge the rules with generated inputs and deliberately faulty implementations.
- [Retry model](engineering-gauntlet/scripts/formal/Retry.tla) explores two workers sharing one operation key. The [runner](engineering-gauntlet/scripts/formal/check_retry.py) checks safety, eventual completion and recovery under [bounded failures and weak fairness](engineering-gauntlet/references/formal-verification.md). It requires two reachability witnesses and counterexamples for missing commit protection, lost durable identity after expiry and disabled restart.

CI runs on pull requests, pushes to `main` or `codex/formal-verification` and manual dispatch. The example results apply to the bundled code and model. For a real project, map the assumptions and transitions to its implementation and verify the actual persistence and external effects.

## Versions

**engineering-gauntlet 2.20.0**, **frontend-engineering 2.21.0** and **mobile-engineering 1.20.0** extend shared-session, recovery and verification checks to nested history, independent views and abrupt termination. These releases retain critical-flow acceptance matrices, per-write replay and authorization coverage, deterministic conflict and account-transition checks, process-boundary recovery and explicit local-persistence guarantees. The impact runner includes the new critical scenarios. See the [changelog](CHANGELOG.md).

<details>
<summary>Earlier versions and testing history</summary>

- **engineering-gauntlet 2.16.2**, **frontend-engineering 2.17.2** and **mobile-engineering 1.16.2** strengthen delivery recovery, mixed Git edits, accessible names, dashboard interactions and concurrent draft checks. The evaluation runner verifies the selected inventory and supports a separate variation for every scenario.

- **engineering-gauntlet 2.16.1**, **frontend-engineering 2.17.1** and **mobile-engineering 1.16.1** tighten package validation, formal results, network and layout checks, Android launch verification and standalone reporting. The repository now tests README commands and supports repeatable evaluation of agent responses.

- **engineering-gauntlet 2.17.0**, **frontend-engineering 2.18.0** and **mobile-engineering 1.17.0** add worker failure and replay checks, conditional edits across tabs and revision checks after offline restart. The runner selects by impact and compares evidence across checkouts.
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

</details>

## License

This repository is licensed under the [MIT License](LICENSE). The [engineering](engineering-gauntlet/LICENSE), [frontend](frontend-engineering/LICENSE) and [mobile](mobile-engineering/LICENSE) packages each retain their MIT license for independent distribution. The [web](frontend-engineering/references/design-sources.md) and [mobile](mobile-engineering/references/design-sources.md) design guides document their adaptations and credits.

## Credits

The usability exercises and guidance draw on Steve Krug's *Don't Make Me Think, Revisited*, Jennifer Preece, Yvonne Rogers and Helen Sharp's *Interaction Design* (including DECIDE), Alla Kholmatova's *Design Systems*, Jon Yablonski's *Laws of UX*, Donald Norman's *The Design of Everyday Things* and Robin Williams's *The Non-Designer's Design Book*. Additional visual examples draw on Brad Frost's *Atomic Design* article and the Bookey summary of *Refactoring UI*.

The domain modeling guidance and adapted purchase order exercise draw on Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software* (2003), especially chapters 2, 5–7, 9–10 and 14–17.

The guidance on architectural characteristics, styles, trade-offs, fitness functions, decision records and risk assessment draws on Mark Richards and Neal Ford, *Fundamentals of Software Architecture*, 2nd edition (O’Reilly, 2025). The examples and evaluation scenarios apply these ideas to the skills in this repository.

Built on ideas from [obra/superpowers](https://github.com/obra/superpowers), [mattpocock/skills](https://github.com/mattpocock/skills), [anthropics/skills](https://github.com/anthropics/skills), [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines), [emilkowalski/skills](https://github.com/emilkowalski/skills), [diego3g/design-skills](https://github.com/diego3g/design-skills) (MIT), and Anthropic's prompting and skill-authoring guides.
