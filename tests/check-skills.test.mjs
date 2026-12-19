import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const checker = join(repo, 'scripts/check-skills.mjs');

function fixture(t, skill = 'frontend-engineering') {
  const dir = mkdtempSync(join(tmpdir(), 'skills-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(join(repo, skill), join(dir, skill), { recursive: true });
  return {
    edit(path, from, to) {
      const file = join(dir, skill, path);
      const body = readFileSync(file, 'utf8');
      assert.ok(body.includes(from), 'Missing test input in ' + path);
      writeFileSync(file, body.replace(from, to));
    },
    check(status, expected) {
      const run = spawnSync(process.execPath, [checker, dir], { encoding: 'utf8' });
      assert.equal(run.status, status, run.stdout + run.stderr);
      assert.match(run.stdout, expected);
    }
  };
}

for (const skill of ['engineering-gauntlet', 'frontend-engineering', 'mobile-engineering']) {
  test(skill + ' works as a standalone package', t => fixture(t, skill).check(0, /ok: 1 skill/));
}

test('a missing guide fails', t => {
  const f = fixture(t, 'mobile-engineering');
  f.edit('SKILL.md', 'references/pwa.md', 'references/no-file.md');
  f.check(1, /broken link: references\/no-file.md/);
});

test('a bad section in an existing guide fails', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '#mobile-and-touch', '#no-such-section');
  f.check(1, /broken anchor: .*#no-such-section/);
});

test('an intra-file link cannot point into a fenced example', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '## Workflow', '## Workflow\n[skip](#just-an-example)\n```md\n## Just an example\n```');
  f.check(1, /broken anchor: #just-an-example/);
});

test('handles duplicate, accented and inline-code headings, ignores example links', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '## Workflow', [
    '## Workflow', '### Use `GET`!', '### Use GET', '### Café', '[a](#use-get)',
    '[b](#use-get-1)', '[c](#caf%C3%A9)', '`[ignore](#missing)`', '~~~md', '[ignore](#none)', '~~~'
  ].join('\n'));
  f.check(0, /ok: 1 skill/);
});

test('a transitive link cannot replace a direct guide', t => {
  const f = fixture(t, 'engineering-gauntlet');
  f.edit('SKILL.md', '[architecture.md](references/architecture.md)', 'Architecture');
  f.check(1, /missing direct link: references\/architecture.md/);
});

test('an existing but wrong route fails even with direct links to both guides', t => {
  const f = fixture(t, 'engineering-gauntlet');
  f.edit('SKILL.md', '[architecture.md](references/architecture.md)',
    '[architecture.md](references/backend.md)\n\n[Other](references/architecture.md)');
  f.check(1, /wrong route.*architecture.md/);
});

test('a numeric reference to an obsolete workflow step fails', t => {
  const f = fixture(t, 'engineering-gauntlet');
  f.edit('references/implementation-plan.md', '# Implementation plan', '# Implementation plan\nSee SKILL.md step 999.');
  f.check(1, /use a section link/);
});

test('links must stay inside the package', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '## Workflow', '## Workflow\n[escape](../other.md)');
  f.check(1, /link leaves the skill/);
});

test('malformed escapes identify the source instead of crashing', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '#mobile-and-touch', '#invalid%GG');
  f.check(1, /SKILL.md: malformed link/);
});

// Keep these separate from the general Markdown checker. An existing guide
// may have valid headings and still answer the wrong question.
const routes = [
  ['engineering-gauntlet', 'Domain modeling', 'domain-modeling.md'],
  ['engineering-gauntlet', 'Conflicting terminology', 'domain-modeling.md#map-contexts'],
  ['frontend-engineering', 'Action labels', 'interface-guidelines.md#action-meaning-and-field-values'],
  ['frontend-engineering', 'Lost replies', 'quality-checklist.md#forcing-states'],
  ['mobile-engineering', 'Related edits', 'verification.md#related-edits-and-policy-changes'],
  ['mobile-engineering', 'Unfamiliar states', 'verification.md#release-compatibility'],
  ['engineering-gauntlet', 'Architecture choices', 'architecture-decisions.md'],
  ['engineering-gauntlet', 'Module design', 'architecture.md'],
  ['engineering-gauntlet', 'Unconfirmed writes', 'backend.md#delivery-and-recovery'],
  ['frontend-engineering', 'Lost replies', 'screen-states.md#operation-outcomes'],
  ['frontend-engineering', 'New or shared control', 'apply-design-md.md#new-or-changed-components'],
  ['frontend-engineering', 'New or shared control', 'apply-design-md.md#changing-a-shared-piece'],
  ['frontend-engineering', 'Slow page', 'browser-verification.md'],
  ['mobile-engineering', 'Offline writes', 'verification.md#durable-operations'],
  ['mobile-engineering', 'API compatibility', 'verification.md#release-compatibility'],
  ['mobile-engineering', 'Installable web apps', 'pwa.md']
];
for (const [skill, trigger, destination] of routes) {
  test(skill + ' routes ' + trigger + ' to ' + destination, () => {
    const lines = readFileSync(join(repo, skill, 'SKILL.md'), 'utf8').split('\n');
    const matches = lines.filter(line => line.startsWith('| ' + trigger));
    assert.equal(matches.length, 1);
    assert.ok(matches[0].includes('](references/' + destination + ')'), matches[0]);
  });
}

test('an extra fragment cannot hide behind a valid section', t => {
  const f = fixture(t);
  f.edit('references/react.md', '#workflow', '#workflow#missing');
  f.check(1, /broken anchor: .*#workflow#missing/);
});

test('backticks around a filename preserve the route label', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '[react.md](references/react.md)', '[`react.md`](references/screen-states.md)');
  f.check(1, /wrong route for react.md/);
});

test('backticks around SKILL.md preserve the step warning', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '## Workflow', '## Workflow\nSee `SKILL.md` step 999.');
  f.check(1, /use a section link/);
});

test('a linked heading uses its visible text', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '## Workflow', '## Workflow\n## [React](references/react.md)\n[Go](#react)');
  f.check(0, /ok: 1 skill/);
});

test('each behavior scenario has one matching evaluation criterion', () => {
  const ids = (file, pattern) => {
    const text = readFileSync(join(repo, 'tests', file), 'utf8');
    const found = Array.from(text.matchAll(pattern), match => match[1]);
    assert.ok(found.length, file);
    assert.equal(new Set(found).size, found.length, 'Duplicate case in ' + file);
    return found.sort();
  };
  assert.deepEqual(
    ids('skill-scenarios.md', /^- ([A-Z]+[0-9]+)\. /gm),
    ids('skill-expectations.md', /^\| ([A-Z]+[0-9]+) \| /gm)
  );
});
