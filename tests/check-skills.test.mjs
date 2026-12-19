import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const checker = join(repo, 'scripts/check-skills.mjs');

function fixture(t, skill = 'frontend-engineering', ...others) {
  const dir = mkdtempSync(join(tmpdir(), 'skills-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const name of [skill, ...others]) cpSync(join(repo, name), join(dir, name), { recursive: true });
  return {
    edit(path, from, to, name = skill) {
      const file = join(dir, name, path);
      const body = readFileSync(file, 'utf8');
      assert.ok(body.includes(from), 'Missing test input in ' + path);
      writeFileSync(file, body.replace(from, to));
    },
    check(status, expected) {
      const run = spawnSync(process.execPath, [checker, dir], { encoding: 'utf8', timeout: 15000 });
      assert.ifError(run.error);
      assert.equal(run.signal, null);
      assert.equal(run.status, status, run.stdout + run.stderr);
      assert.match(run.stdout, expected);
      return run.stdout;
    }
  };
}

for (const skill of ['engineering-gauntlet', 'frontend-engineering', 'mobile-engineering']) {
  test(skill + ' works as a standalone package', t => fixture(t, skill).check(0, /ok: 1 skill/));
}

const description = readFileSync(join(repo, 'frontend-engineering', 'SKILL.md'), 'utf8')
  .match(/^description: .*$/m)[0];

for (const value of ['Café # note', '"Café \\"mobile\\" #1" # note', "'L''écran #1'", '"#"', 'build#1', '"null"', '"true"']) {
  test('accepts a description with ' + value, t => {
    const f = fixture(t);
    f.edit('SKILL.md', description, 'description: ' + value);
    f.check(0, /ok: 1 skill/);
  });
}

for (const [value, reason] of [
  ['"unfinished', 'invalid'], ["'unfinished", 'invalid'], ["'a'b'", 'invalid'],
  ['"valid" extra', 'invalid'], ['"" # note', 'missing'], ['# note', 'missing'],
  ["'  '", 'missing'], ['"\\t"', 'missing'], ['|\n  wrapped', 'unsupported'],
  ['first\n  continuation', 'unsupported'], ['[one, two]', 'unsupported'],
  ['- item', 'unsupported'], ['? key', 'unsupported'], ['@reserved', 'unsupported'],
  ['null # empty', 'unsupported'], ['~', 'unsupported'], ['true', 'unsupported'], ['42', 'unsupported'],
  ['first\ndescription: second', 'duplicate']
]) {
  test('reports ' + reason + ' description for ' + JSON.stringify(value), t => {
    const f = fixture(t);
    f.edit('SKILL.md', description, 'description: ' + value);
    f.check(1, new RegExp('frontend-engineering/SKILL.md: ' + reason + ' description'));
  });
}

for (const key of ['description ', '"name"', "'description'"]) {
  test('rejects unsupported key spelling ' + JSON.stringify(key), t => {
    const f = fixture(t);
    f.edit('SKILL.md', description, description + '\n' + key + ': second');
    f.check(1, /SKILL.md: unsupported frontmatter key/);
  });
}

test('metadata and comments cannot add Markdown links or override required fields', t => {
  const f = fixture(t);
  f.edit('SKILL.md', 'metadata:', "metadata:\n  name: nested\n  description: '[ignore](no-file.md)'");
  f.edit('SKILL.md', description, 'description: sample # [ignore](no-file.md)');
  f.check(0, /ok: 1 skill/);
});

test('a frontmatter link cannot replace a direct guide in the body', t => {
  const f = fixture(t, 'engineering-gauntlet');
  const link = '[architecture.md](references/architecture.md)';
  f.edit('SKILL.md', link, 'Architecture');
  f.edit('SKILL.md', 'license: MIT', 'license: MIT # ' + link);
  f.check(1, /missing direct link: references\/architecture.md/);
});

test('reports a repeated name even if the last value matches', t => {
  const f = fixture(t);
  f.edit('SKILL.md', 'name: ', 'name: first\nname: ');
  f.check(1, /SKILL.md: duplicate name/);
});

test('preserves quoted # and checks the decoded value without its comment', t => {
  const f = fixture(t);
  f.edit('SKILL.md', description, 'description: "Café # \\u003c" # note');
  f.check(1, /description must not contain/);
});

test('reports invalid escapes and independent problems in other packages', t => {
  const f = fixture(t, 'frontend-engineering', 'mobile-engineering');
  f.edit('SKILL.md', description, 'description: "bad\\q"');
  f.edit('SKILL.md', 'references/pwa.md', 'references/absent.md', 'mobile-engineering');
  const report = f.check(1, /frontend-engineering\/SKILL.md: invalid description/);
  assert.match(report, /mobile-engineering\/SKILL.md: broken link: references\/absent.md/);
});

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
  ['engineering-gauntlet', 'Usability', 'discovery.md#evaluate-a-user-task'],
  ['engineering-gauntlet', 'Usability', 'verification-and-evidence.md#verification-before-completion'],
  ['frontend-engineering', 'Ambiguous visual grouping', 'quality-checklist.md#design'],
  ['frontend-engineering', 'Direct links', 'browser-verification.md#direct-entry'],
  ['frontend-engineering', 'Component consolidation', 'design-md.md#pattern-inventory'],
  ['frontend-engineering', 'Participant studies', 'ux-laws.md#evidence-for-usability'],
  ['frontend-engineering', 'Participant studies', 'proposals.md#comparing-options-with-participants'],
  ['mobile-engineering', 'Wrong taps', 'verification.md#intent-and-orientation'],
  ['mobile-engineering', 'Reminders', 'app-interactions.md#voluntary-exit'],
  ['mobile-engineering', 'Shared components', 'design-sources.md#compare-tasks-across-platforms'],
  ['engineering-gauntlet', 'Legacy refactoring', 'contract-and-tdd.md#characterize-existing-behavior'],
  ['engineering-gauntlet', 'SDK upgrades', 'backend.md#dependency-behavior'],
  ['engineering-gauntlet', 'Consumer shutdown', 'operations.md#consumer-shutdown'],
  ['frontend-engineering', 'UI bug', 'quality-checklist.md#forcing-states'],
  ['frontend-engineering', 'Injected failures', 'browser-verification.md#errors-console-network'],
  ['mobile-engineering', 'Late callbacks', 'verification.md#leaving-and-reopening-a-screen'],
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
