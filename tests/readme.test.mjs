import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { markdown, visibleLines } from '../scripts/markdown-lines.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFileSync(join(root, name), 'utf8').replaceAll('\r\n', '\n');
const source = read('README.md');
const packages = readdirSync(root).filter(dir => existsSync(join(root, dir, 'SKILL.md')));
const posix = { skip: process.platform === 'win32' };

function checkCatalog(text) {
  const [catalog, history] = text.split('\n## Versions\n');
  const current = history.split('<details>')[0];
  const links = markdown(catalog).links.map(link => link.target);
  let total = 0;
  for (const name of packages) {
    const version = read(name + '/SKILL.md').match(/^  version: "([^"]+)"$/m)[1];
    assert.ok(current.includes('**' + name + ' ' + version + '**'), name + ' version');
    const folder = name + '/references/';
    const guides = readdirSync(join(root, folder)).filter(file => file.endsWith('.md'));
    for (const file of guides) assert.ok(links.includes(folder + file), 'missing ' + folder + file);
    const entry = name + '/SKILL.md';
    assert.ok(catalog.includes('](' + entry + ') · ' + guides.length + ' guides'), entry);
    total += guides.length;
  }
  assert.ok(catalog.includes('**' + total + ' reference guides**'), 'total guides');
  const cases = [...visibleLines(read('tests/skill-scenarios.md').split('\n'))]
    .filter(({ line }) => /^- [A-Z]+\d+\. /.test(line));
  assert.ok(catalog.includes('[' + cases.length + ' behavior scenarios]'), 'scenario count');
  for (const { target } of markdown(text).links) {
    if (/^https?:\/\//.test(target)) continue;
    const [path, hash] = target.split('#').map(decodeURIComponent);
    const file = path || 'README.md';
    assert.ok(resolve(root, file).startsWith(resolve(root) + sep) && existsSync(join(root, file)), target);
    if (hash) assert.ok(markdown(file === 'README.md' ? text : read(file)).anchors.has(hash), target);
  }
}

test('README covers live guides, versions, scenarios and local links including history', () => {
  checkCatalog(source);
});

test('the README check rejects stale claims and broken navigation independently', () => {
  for (const [pattern, replacement] of [
    [/\d+ reference guides/, '0 reference guides'], [/\d+ behavior scenarios/, '0 behavior scenarios'],
    [/engineering-gauntlet \d+\.\d+\.\d+/, 'engineering-gauntlet 0.0.0'],
    ['#install)', '#missing)'], ['(tests/skill-coverage.json)', '(tests/gone.json)'],
    ['frontend-engineering/references/visual-direction.md', 'frontend-engineering/references/react.md'],
  ]) {
    const changed = source.replace(pattern, replacement);
    assert.notEqual(changed, source);
    assert.throws(() => checkCatalog(changed), assert.AssertionError);
  }
});

function scratch(t) {
  const home = mkdtempSync(join(tmpdir(), 'README test '));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  return home;
}

const blocks = [...source.matchAll(/^```(?:sh|bash)\n([\s\S]*?)^```$/gm)].map(m => m[1].trim());
const [clone, install, browser, core, formal] = blocks;
test('README shell examples parse and install dependencies only after success', posix, () => {
  assert.equal(blocks.length, 5);
  for (const block of blocks) {
    const result = spawnSync('bash', ['-n'], { input: block, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  }
  assert.equal(clone, 'git clone https://github.com/arthur-oliveira-oficial/skills.git && cd skills');
  assert.equal(browser, 'npm install -g agent-browser && agent-browser install');
});

test('installer preserves copies and distinguishes version drift from incomplete or wrong packages', posix, t => {
  const home = scratch(t);
  const name = 'engineering-gauntlet';
  const dest = join(home, '.agents/skills', name);
  const entry = join(dest, 'SKILL.md');
  const run = () => spawnSync('bash', ['-c', install], {
    cwd: root, encoding: 'utf8', env: { HOME: home, PATH: process.env.PATH }
  });
  mkdirSync(dest, { recursive: true });
  const original = read(name + '/SKILL.md');
  writeFileSync(entry, original);
  assert.equal(run().status, 1);
  for (const file of ['LICENSE', 'scripts/formal/proof.py', 'references/backend.md']) {
    cpSync(join(root, name), dest, { recursive: true });
    writeFileSync(join(dest, file), '');
    const result = run();
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(file));
  }
  cpSync(join(root, name), dest, { recursive: true });
  for (const bad of [original.replace('name: ' + name, 'name: wrong'), original.replace(/  version: .*/, '')]) {
    writeFileSync(entry, bad);
    assert.equal(run().status, 1);
    assert.equal(readFileSync(entry, 'utf8'), bad);
  }
  const older = original.replace(/  version: .*/, '  version: "0.0.1"');
  writeFileSync(entry, older);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /Different version preserved/);
  assert.equal(readFileSync(entry, 'utf8'), older);
});

// Trace the actual Bash blocks without recursively running node --test or downloading tools.
function exercise(t, block, commands) {
  const home = scratch(t);
  const record = join(home, 'calls');
  const cwd = join(home, 'cwd');
  mkdirSync(cwd);
  cpSync(join(root, 'tests'), join(cwd, 'tests'), { recursive: true });
  const stub = `#!/bin/bash
call="\${0##*/} $*"
echo "$call" >> "$RECORD"
if [ "$FAIL" = "$call" ]; then exit 19; fi
if [ "$1" = -m ] && [ "$2" = venv ]; then
  mkdir -p "$3/bin"
  echo 'deactivate() { :; }' > "$3/bin/activate"
fi
`;
  writeFileSync(join(home, 'mktemp'), '#!/bin/bash\n[ "$*" = -d ] && echo WORK\n', { mode: 0o755 });
  for (const cmd of ['node', 'python', 'python3']) writeFileSync(join(home, cmd), stub, { mode: 0o755 });
  for (const [index, fail] of ['', ...commands].entries()) {
    writeFileSync(record, '');
    const result = spawnSync('bash', ['-c', block], { cwd, encoding: 'utf8',
      env: { PATH: home + ':' + process.env.PATH, LC_ALL: 'C', TMPDIR: home, RECORD: record, FAIL: fail } });
    assert.equal(result.status, fail ? 19 : 0, fail + ' ' + result.stderr);
    const calls = readFileSync(record, 'utf8').trim().split('\n');
    assert.deepEqual(calls, commands.slice(0, index || commands.length));
  }
}

test('the core block runs every suite and propagates each failure', posix, t => {
  const files = readdirSync(join(root, 'tests')).filter(f => f.endsWith('.test.mjs')).sort();
  exercise(t, core, ['node scripts/check-skills.mjs', 'node --test ' + files.map(f => 'tests/' + f).join(' '),
    ...['order_recovery', 'order_limit', 'android_guide', 'behavior'].map(f => 'python3 -I -B tests/test_' + f + '.py -v')]);
});

test('the formal block propagates setup and proof failures, including the final retry model', posix, t => {
  const dir = 'engineering-gauntlet/scripts/formal';
  for (const file of ['requirements.txt', 'transfer.py', 'test_transfer.py', 'check_retry.py']) {
    assert.ok(existsSync(join(root, dir, file)), file);
  }
  exercise(t, formal, ['python3 -m venv WORK/venv', 'python -m pip install -r ' + dir + '/requirements.txt',
    'python ' + dir + '/transfer.py', 'python ' + dir + '/test_transfer.py -v', 'python ' + dir + '/check_retry.py']);
});
