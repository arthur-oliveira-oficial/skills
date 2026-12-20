# Quick browser pass (small changes)

**Use when** the change is small: one component, a style or copy tweak, no new flow, no new route. If an edit changes navigation, submitted values or the number of effects, use [behavior checks](quality-checklist.md#forcing-states) and the full browser pass. If wording changes the actor, effect or commitment, follow [action meaning](interface-guidelines.md#action-meaning-and-field-values) and verify the behavior behind the claim. Anything bigger, a failing command, or a check not listed here: [browser-verification.md](browser-verification.md). Before driving the CLI, load `agent-browser skills get core` once unless its version-matched guide is already in context.

**Tool.** `agent-browser --version`. Missing but the host has other browser tools (agent-browser MCP tools, a built-in browser): run the same checks with them and name the tool. None: report every check below as NOT VERIFIED.

**Rules.** Shell variables and cwd do not persist between tool calls: write literal absolute paths in every command. Get a session name with `agent-browser session id --scope worktree --prefix task` (unique prefix for concurrent tasks). Every browser command carries `--session <name>` (letters, digits, `-`, `_`). Replace `<abs>` with the absolute evidence directory (implementation: `<project>/.verification`; git worktree: `<git-common-dir>/verification/<slug>`; audit-, review- or diagnose-only: the scratchpad, never the project), `<s>` with the session, `<url>` with the route. zsh: for width/height pairs use `while read -r w h` or `bash -c`; `set -- $pair` does not split and the previous viewport is silently kept.

1. **Server.** Reuse an app that is already running. Otherwise start the project's dev server in the background, or for static files `python3 -u -m http.server 0 --bind 127.0.0.1 --directory <abs site dir>` (read the port from its output); record the PID.
2. **Confirm it serves this project:** `curl -s <url> | grep -c '<text unique to this page>'` must be ≥ 1 (client-rendered SPA: grep the `<title>` or bundle name, then confirm after `open` with `wait --text '<page text>'`; route behind login: confirm the final URL, environment, intended role and visible test state using the [authenticated route checks](browser-verification.md#authenticated-routes)). After any edit, reload with a new `?v=N` query and confirm the edit is live (`get text <sel>` or a computed-style `eval` on what you changed); if stale, `close` and reopen, do not re-edit.
3. Follow the [evidence storage rules](browser-verification.md#evidence-and-recording) before creating the directory. Substitute the placeholders, then run the checks.

```bash
V='<abs>'
mkdir -p "$V/screenshots"
agent-browser --session <s> errors --clear
agent-browser --session <s> console --clear
agent-browser --session <s> set viewport 320 568
agent-browser --session <s> open '<url>?v=1'
agent-browser --session <s> wait --load load
printf '%s\n' "320 568" "375 812" "1440 900" | while read -r w h; do
  agent-browser --session <s> set viewport "$w" "$h" </dev/null
  agent-browser --session <s> eval "({width:innerWidth,content:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth})" </dev/null
  agent-browser --session <s> eval "[...document.querySelectorAll('body *')].flatMap(el => { const {left,right,width} = el.getBoundingClientRect(); return width && (left < -1 || right > document.documentElement.clientWidth + 1) ? [[el.tagName,el.id,left,right]] : [] })" </dev/null
  agent-browser --session <s> screenshot --full "$V/screenshots/route-${w}.png" </dev/null
done
agent-browser --session <s> errors          # empty
agent-browser --session <s> console         # no warnings from the changed area
agent-browser --session <s> a11y --selector '<changed area selector>' --tags wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa
ls "$V/screenshots"
```

For any label edit, even a text-only change, compare the rendered wording with the computed accessible name of the intended control in the accessibility tree before and after. Check the role, locale, surrounding context and hidden naming sources. A stale aria-label can override the visible text. Record both values and flag missing or contradictory wording even if axe passes.

4. **Interactive change only:** `snapshot -i`, `press Tab` to the changed control, screenshot the focus ring, activate it with `Enter`/`Space`, then `errors` again.
5. At **each captured width**, confirm the viewport and investigate both excess scroll width and [elements beyond either edge](browser-verification.md#responsive-sizes). A control can be cut off on the left even when the widths match. For CSS changes to hit areas, stacking or overlays, use a real pointer on a safe action at the affected widths and verify the result. A working Enter key cannot establish clickability. If blocked, inspect `document.elementFromPoint(x,y)` at the intended click coordinates and repeat after the fix.
6. **Look** at every screenshot (layout, wrapping, clipping; sibling controls equal height, no uneven wrapping) before calling it PASS. Also capture the width the change targets, both sides of any breakpoint you touched, and each state of any affected toggle. Rerun an invalid or inconclusive measurement (eval error, wrong viewport, stale page) before reporting. If you fix something, rerun step 3 with the next `?v=N`; list older captures of the changed area as stale.
7. **Clean up:** undo forced state (`set media light`, `network unroute`, `set offline off`); `agent-browser --session <s> close`; `kill <your PID>` only for a server you started, then confirm the port is free.

**Report** one line per check, `PASS` / `FAIL` / `NOT VERIFIED` (text, no emoji), with its method (`input` real keyboard/click, `dom` DOM or computed-style read, `stub` scripted), the command, and the absolute screenshot paths. For a gated route, include the confirmed environment, role, and state. No baseline in this pass: report absolute results and "baseline: not captured". Everything this pass skips (other widths, touch, dark mode, reduced motion, full-page axe, CLS) is NOT VERIFIED by choice; say so in one line.

```
PASS  overflow 320px  dom  scrollWidth = clientWidth = 320, edge candidates []
PASS  errors/console  dom  empty after load
PASS  axe (changed area)  dom  0 violations
NOT VERIFIED  other widths, touch, dark mode, CLS (small change); baseline: not captured
Screenshots: <abs>/screenshots/route-320.png, <abs>/screenshots/route-375.png, <abs>/screenshots/route-1440.png
```
