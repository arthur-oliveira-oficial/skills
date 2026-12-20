import { visibleLines } from '../scripts/markdown-lines.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const checker = join(repo, 'scripts/check-skills.mjs');

function fixture(t, skill = 'frontend-engineering', ...others) {
  const dir = mkdtempSync(join(tmpdir(), 'skills-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  // Preserve relative targets. The default cpSync behavior can point the copy back into the checkout.
  for (const name of [skill, ...others]) {
    cpSync(join(repo, name), join(dir, name), { recursive: true, verbatimSymlinks: true });
  }
  return {
    dir,
    edit(path, from, to, name = skill) {
      const file = join(dir, name, path);
      const body = readFileSync(file, 'utf8');
      assert.ok(body.includes(from), 'Missing test input in ' + path);
      writeFileSync(file, body.replace(from, to));
    },
    check(status, expected, root = dir) {
      const run = spawnSync(process.execPath, [checker, root], { encoding: 'utf8', timeout: 15000 });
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

// Link checks catch an orphan, but deleting both a guide and its link can
// silently drop specialist coverage. Keep the minimum inventory explicit.
const specialistGuides = {
  'engineering-gauntlet': [
    'dotnet', 'go-http', 'kotlin', 'php', 'python', 'swift-packages',
    'typescript-bun-hono', 'databases', 'orm', 'sqlite'
  ],
  'frontend-engineering': ['html-interactions', 'react'],
  'mobile-engineering': ['android', 'apple', 'capacitor', 'expo', 'pwa', 'react-native', 'twa', 'xcode']
};

for (const [skill, names] of Object.entries(specialistGuides)) {
  test(skill + ' retains its specialist guides', () => {
    for (const name of names) {
      const file = join(repo, skill, 'references', name + '.md');
      const lines = visibleLines(readFileSync(file, 'utf8').split(/\r?\n/));
      assert.ok(Array.from(lines).some(({ heading, prose }) =>
        !heading && prose.trim() && !/^(?:TODO|TBD|FIXME)\b/i.test(prose.trim())), 'Empty guide: ' + file);
    }
  });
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

test('an intra-file link cannot point into an HTML comment', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '## Workflow', '## Workflow\n[skip](#hidden)\n<!--\n## Hidden\n-->');
  f.check(1, /broken anchor: #hidden/);
});

for (const [heading, valid] of [
  ['## Contents ', true],
  ['   ##\tContents ###\t', true],
  ['## Contents <!-- note -->', true],
  ['### Contents', false],
  ['## Contents#', false],
  ['    ## Contents', false],
  ['<!--\n## Contents\n-->', false],
  ['```md\n## Contents\n```', false],
  ['~~~~md\n~~~\n## Contents\n~~~~', false],
]) {
  test('long guide ' + (valid ? 'accepts ' : 'rejects ') + JSON.stringify(heading), t => {
    const f = fixture(t);
    f.edit('references/react.md', '## Contents', heading);
    if (valid) f.check(0, /ok: 1 skill/);
    else f.check(1, /references\/react.md: over 100 lines without a "## Contents" section/);
  });
}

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

for (const separator of ['', '\n']) {
  test('a guide link in a ' + (separator ? 'multiline' : 'single-line') + ' comment is not direct', t => {
    const f = fixture(t, 'engineering-gauntlet');
    const link = '[architecture.md](references/architecture.md)';
    f.edit('SKILL.md', link, ['<!--', link, '-->'].join(separator));
    f.check(1, /missing direct link: references\/architecture.md/);
  });
}

test('comments and code examples cannot hide surrounding Markdown from the checker', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '## Workflow', [
    '## Workflow', '```html', '<!--', '```', 'Use `<!--` to start a comment.',
    '[before](#before) <!-- [ignore](bad.md) --> <!--', '~~~', 'SKILL.md step 99',
    '--> [after](#after)'
  ].join('\n'));
  const report = f.check(1, /broken anchor: #before/);
  assert.match(report, /broken anchor: #after/);
  assert.doesNotMatch(report, /bad\.md|step number/);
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

const posixLinks = { skip: process.platform === 'win32' };

test('an installation link and portable internal links work after copying the package', posixLinks, t => {
  const skill = 'engineering-gauntlet';
  const f = fixture(t, skill);
  const source = join(f.dir, skill);
  const install = join(f.dir, 'install');
  mkdirSync(install);
  symlinkSync(source, join(install, skill));
  symlinkSync('LICENSE', join(source, 'license-copy'));
  f.check(0, /ok: 1 skill/, install);
  const detached = join(f.dir, 'detached');
  cpSync(source, join(detached, skill), { recursive: true, verbatimSymlinks: true });
  rmSync(source, { recursive: true });
  f.check(0, /ok: 1 skill/, detached);
});

for (const item of ['SKILL.md', 'LICENSE', 'references/backend.md', 'references', 'scripts/formal/proof.py']) {
  test('rejects external symlink at ' + item, posixLinks, t => {
    const f = fixture(t, 'engineering-gauntlet');
    const link = join(f.dir, 'engineering-gauntlet', item);
    renameSync(link, join(f.dir, 'external'));
    symlinkSync('../'.repeat(item.split('/').length) + 'external', link);
    f.check(1, /leaves the skill/);
  });
}

for (const [target, expected] of [['..', /cycle/], ['bad', /ELOOP/], ['absent', /ENOENT/]]) {
  test('reports an unusable internal link to ' + target, posixLinks, t => {
    const f = fixture(t);
    symlinkSync(target, join(f.dir, 'frontend-engineering/references/bad'));
    f.check(1, expected);
  });
}

test('a dangling skill entry point cannot hide behind another package', posixLinks, t => {
  const f = fixture(t, 'mobile-engineering', 'frontend-engineering');
  const entry = join(f.dir, 'mobile-engineering/SKILL.md');
  rmSync(entry);
  symlinkSync('missing.md', entry);
  f.check(1, /mobile-engineering\/SKILL\.md.*ENOENT/);
});

test('rejects an absolute symlink back to the original package', posixLinks, t => {
  const f = fixture(t);
  const dir = join(f.dir, 'frontend-engineering');
  symlinkSync(join(dir, 'LICENSE'), join(dir, 'license-copy'));
  f.check(1, /cannot move with the skill/);
});

test('rejects an alias to a file excluded from the package', posixLinks, t => {
  const f = fixture(t);
  const dir = join(f.dir, 'frontend-engineering');
  mkdirSync(join(dir, 'node_modules'));
  writeFileSync(join(dir, 'node_modules/extra.txt'), 'local file');
  symlinkSync('node_modules/extra.txt', join(dir, 'extra.txt'));
  f.check(1, /cannot move with the skill/);
});

test('malformed escapes identify the source instead of crashing', t => {
  const f = fixture(t);
  f.edit('SKILL.md', '#mobile-and-touch', '#invalid%GG');
  f.check(1, /SKILL.md: malformed link/);
});

// Keep these separate from the general Markdown checker. An existing guide
// may have valid headings and still answer the wrong question.
const routes = [
  ['frontend-engineering', 'Web-generated PDF', 'print-verification.md'],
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

const testFile = name => readFileSync(join(repo, 'tests', name), 'utf8');
const prompts = testFile('skill-scenarios.md');
const criteria = testFile('skill-expectations.md');
const coverage = JSON.parse(testFile('skill-coverage.json'));

function checkCoverage(scenarios, rubric) {
  const packages = ['engineering-gauntlet', 'frontend-engineering', 'mobile-engineering'];
  const expected = new Map();
  for (const [section, groups] of Object.entries(coverage)) {
    for (const [group, ids] of Object.entries(groups)) {
      assert.ok(group === 'each' || packages.includes(group), group);
      for (const id of ids.split(/\s+/)) {
        if (!expected.has(id)) expected.set(id, { section, skills: new Set() });
        const entry = expected.get(id);
        assert.equal(entry.section, section, id);
        for (const skill of group === 'each' ? packages : [group]) {
          assert.ok(!entry.skills.has(skill), `Duplicate ${id} for ${skill}`);
          entry.skills.add(skill);
        }
      }
    }
  }

  let section;
  const found = [];
  for (const { line } of visibleLines(scenarios.split(/\r?\n/))) {
    if (line.startsWith('## ')) section = line.slice(3).trim();
    const id = line.match(/^- ([A-Z]+\d+)\. \S/)?.[1];
    if (id) {
      assert.equal(section, expected.get(id)?.section, id);
      found.push(id);
    }
  }
  const ids = [...expected.keys()].sort();
  assert.deepEqual(found.sort(), ids, 'Scenario inventory mismatch');
  const evaluated = [];
  for (const { line } of visibleLines(rubric.split(/\r?\n/))) {
    const id = line.match(/^\| ([A-Z]+\d+) \| \S/)?.[1];
    if (id) evaluated.push(id);
  }
  assert.deepEqual(evaluated.sort(), ids, 'Rubric inventory mismatch');
}

test('each behavior scenario has one matching evaluation criterion', () => {
  checkCoverage(prompts, criteria);
});

test('removing a scenario and its criterion still fails coverage', () => {
  assert.throws(() => checkCoverage(
    prompts.replace(/^- U15\..*$/m, ''),
    criteria.replace(/^\| U15 \|.*$/m, '')
  ), /Scenario inventory mismatch/);
});

test('README installation preserves a broken symlink and reports failure', {
  skip: process.platform === 'win32'
}, t => {
  const home = mkdtempSync(join(tmpdir(), 'skills home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const readme = readFileSync(join(repo, 'README.md'), 'utf8');
  const script = readme.match(/```bash\n(skills_dir=[\s\S]*?)\n```/)[1];
  const install = () => spawnSync('bash', ['-c', script], {
    cwd: repo, env: { HOME: home, PATH: process.env.PATH }, encoding: 'utf8'
  });
  const target = join(home, '.agents/skills/mobile-engineering');
  for (let pass = 0; pass < 2; pass++) {
    const result = install();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readlinkSync(target), join(repo, 'mobile-engineering'));
  }
  rmSync(target);
  symlinkSync('missing', target);
  const result = install();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /mobile-engineering\/SKILL\.md/);
  assert.equal(readlinkSync(target), 'missing');
});

for (const [name, example] of [
  ['double backticks', '``LINK``'],
  ['indented block', '    LINK'],
  ['quoted fence', '> ```md\n> LINK\n> ```']
]) {
  test(name + ' cannot supply a guide link or cause a broken link', t => {
    const f = fixture(t, 'engineering-gauntlet');
    const link = '[architecture.md](references/architecture.md)';
    const sample = example.replace('LINK', link + ' [broken](absent.md)');
    f.edit('SKILL.md', link, 'Architecture\n\n' + sample + '\n\n');
    f.check(1, /missing direct link: references\/architecture.md/);
    f.edit('SKILL.md', sample, link + '\n\n' + sample);
    f.check(0, /ok: 1 skill/);
  });
}

test('hidden scenarios and fenced criteria cannot supply coverage', () => {
  const hidden = prompts.replace(/^- U15\..*$/m, '<!--\n$&\n-->');
  const fenced = criteria.replace(/^\| U15 \|.*$/m, '```md\n$&\n```');
  assert.throws(() => checkCoverage(hidden, criteria), /Scenario inventory mismatch/);
  assert.throws(() => checkCoverage(prompts, fenced), /Rubric inventory mismatch/);
});
