import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';

// F7/F8. The synchronous check and write serialize requests in this one process.
async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'edits-'));
  const file = join(dir, 'record.json');
  const read = () => JSON.parse(readFileSync(file, 'utf8'));
  const store = record => writeFileSync(file, JSON.stringify(record));
  const initial = { value: 'initial', version: 7 };
  store(initial);
  const writes = [];
  const server = createServer(async (req, res) => {
    const record = read();
    res.setHeader('Cache-Control', 'no-store');
    if (req.url === '/') {
      res.setHeader('Content-Type', 'text/html');
      return res.end(`<input value="initial"><button id="save">Save</button>
        <button id="review" hidden>Review current revision</button><output></output>
        <script>
        const draft = document.querySelector('input');
        const output = document.querySelector('output');
        const review = document.querySelector('#review');
        const saved = JSON.parse(sessionStorage.getItem('draft') || 'null');
        let base = saved?.base || '"7"';
        let latest = saved?.latest || null;
        if (saved) draft.value = saved.value;
        review.hidden = latest === null;
        function persist() {
          sessionStorage.setItem('draft', JSON.stringify({base, latest, value:draft.value}));
        }
        draft.oninput = persist;
        review.onclick = () => {
          base = latest;
          latest = null;
          review.hidden = true;
          persist();
        };
        document.querySelector('#save').onclick = async () => {
          output.textContent = '';
          const response = await fetch('/note', {method:'PUT',
            headers:{'If-Match':base},body:draft.value});
          const current = await response.json();
          output.textContent = response.status + ' ' + current.value;
          if (response.ok) {
            base = response.headers.get('ETag');
            latest = null;
          } else if (response.status === 412) {
            latest = response.headers.get('ETag');
          }
          review.hidden = latest === null;
          persist();
        };
        </script>`);
    }
    function reply(status, row) {
      res.writeHead(status, {'ETag': '"' + row.version + '"', 'Content-Type': 'application/json'});
      res.end(JSON.stringify(row));
    }
    if (req.method === 'GET') return reply(200, req.url === '/cached' ? initial : record);
    let value = '';
    for await (const chunk of req) value += chunk;
    const current = read();
    const tag = req.headers['if-match'];
    writes.push({ value, tag });
    if (req.url !== '/unguarded') {
      if (req.url === '/version') {
        const body = JSON.parse(value);
        if (body.version !== current.version) return reply(409, current);
        value = body.value;
      } else {
        if (!tag) return reply(428, current);
        if (tag !== '"' + current.version + '"') return reply(412, current);
      }
    }
    const next = { value, version: current.version + 1 };
    if (req.url !== '/drop') store(next);
    reply(200, next);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const url = 'http://127.0.0.1:' + server.address().port;
  const save = (body, tag = '"7"', path = '/note') =>
    fetch(url + path, {method: 'PUT', headers: tag ? {'If-Match': tag} : {}, body});
  return { url, read, writes, save };
}

test('overlapping writers, stale revisions and an explicit resolution', async t => {
  const { read, save } = await fixture(t);
  assert.equal((await save('missing', null)).status, 428);
  assert.equal((await save('weak', 'W/"7"')).status, 412);
  const drafts = ['A', 'B'];
  const replies = await Promise.all(drafts.map(value => save(value)));
  assert.deepEqual(replies.map(r => r.status).sort(), [200, 412]);
  const winner = drafts[replies.findIndex(r => r.ok)];
  const draft = drafts.find(v => v !== winner);
  assert.deepEqual(read(), {value: winner, version: 8});
  const resolve = version => save(JSON.stringify({version, value: winner + draft}), null, '/version');
  assert.equal((await resolve(7)).status, 409);
  assert.equal((await save('C', '"8"')).status, 200);
  assert.equal((await resolve(8)).status, 409);
  assert.deepEqual(read(), {value: 'C', version: 9});
  const merged = 'C' + winner + draft;
  assert.equal((await save(merged, '"9"')).status, 200);
  assert.deepEqual(read(), {value: merged, version: 10});
});

test('isolate missing persistence, stale cache, stale rendering and silent overwrite', async t => {
  const { url, save, read, writes } = await fixture(t);
  const input = 'A';
  const dropped = await save(input, '"7"', '/drop');
  assert.equal((await dropped.json()).value, input);
  assert.equal(writes[0].value, input);
  assert.equal(read().value, 'initial');
  let rendered = (await (await fetch(url + '/note')).json()).value;
  assert.equal((await save(input)).status, 200);
  const get = async path => (await fetch(url + path)).json();
  const fresh = await get('/note');
  assert.deepEqual(fresh, read());
  assert.equal(fresh.value, input);
  assert.equal((await get('/cached')).value, 'initial');
  assert.notEqual(rendered, fresh.value);
  rendered = fresh.value;
  assert.equal(rendered, read().value);
  assert.equal((await save('B', '"7"', '/unguarded')).status, 200);
  assert.deepEqual(read(), {value: 'B', version: 9});
});

if (process.env.BROWSER_TEST === '1') {
  for (const [first, second] of [['A', 'B'], ['B', 'A']]) {
    test('Chrome retains the losing draft after ' + first + ' saves first', async t => {
      const { url, read, writes } = await fixture(t);
      const session = 'tabs-' + randomUUID();
      const run = promisify(execFile);
      async function browser(...args) {
        const {stdout} = await run('agent-browser', ['--session', session, ...args], {timeout: 30000});
        return stdout.trim();
      }
      t.after(() => browser('close'));
      for (const label of ['A', 'B']) {
        await browser('tab', 'new', '--label', label, url);
        await browser('fill', 'input', label);
      }
      for (const label of [first, second]) {
        await browser('tab', label);
        await browser('click', '#save');
        await browser('wait', '--fn', "document.querySelector('output').textContent.length > 0");
        assert.equal(await browser('get', 'text', 'output'), (label === first ? '200 ' : '412 ') + first);
        assert.equal(await browser('get', 'value', 'input'), label);
        assert.deepEqual(read(), {value:first, version:8});
      }
      assert.deepEqual(writes, [first, second].map(value => ({value, tag:'"7"'})));
      // Keep editing and reload without accepting the newer revision.
      const continued = second + ' continued';
      await browser('fill', 'input', continued);
      await browser('reload');
      assert.equal(await browser('get', 'value', 'input'), continued);
      const baseMatches = await browser('eval', 'JSON.parse(sessionStorage.getItem("draft")).base === JSON.stringify("7")');
      assert.equal(baseMatches, 'true');
      await browser('click', '#save');
      await browser('wait', '--text', '412 ' + first);
      assert.equal(await browser('get', 'value', 'input'), continued);
      assert.deepEqual(writes.at(-1), {value:continued, tag:'"7"'});
      assert.deepEqual(read(), {value:first, version:8});
      // An explicit review moves the base; a third writer can still win.
      await browser('click', '#review');
      assert.equal((await fetch(url + '/note', {
        method:'PUT', headers:{'If-Match':'"8"'}, body:'third'
      })).status, 200);
      await browser('click', '#save');
      await browser('wait', '--text', '412 third');
      assert.equal(await browser('get', 'value', 'input'), continued);
      assert.deepEqual(read(), {value:'third', version:9});
      await browser('click', '#review');
      await browser('click', '#save');
      await browser('wait', '--text', '200 ' + continued);
      assert.deepEqual(read(), {value:continued, version:10});
    });
  }
}

// M6. Restart from serialized queue data, then refresh before attempting dispatch.
test('refresh cannot rebase a queued draft or dispatch it under another account', async t => {
  const { read, writes, save } = await fixture(t);
  const queue = JSON.stringify({account: 'owner', tag: '"7"', value: 'offline'});
  await save('remote');
  const refreshed = read();
  async function resume(account, allowed) {
    const pending = JSON.parse(queue);
    if (pending.account !== account || !allowed) return;
    const response = await save(pending.value, pending.tag);
    if (response.status === 412) return {draft: pending.value, current: await response.json()};
  }
  assert.equal(await resume('other', true), undefined);
  assert.equal(await resume('owner', false), undefined);
  assert.equal(writes.length, 1);
  assert.deepEqual(await resume('owner', true), {draft: 'offline', current: refreshed});
  assert.deepEqual(writes[1], {value: 'offline', tag: '"7"'});
  assert.deepEqual(read(), {value: 'remote', version: 8});
});

// X2. Hold the original HTTP reply after commit. Replay settles the operation
// before the user saves another draft under the same account and resource.
if (process.env.BROWSER_TEST === '1') {
  test('Chrome preserves a replacement draft across a late acknowledgment', async t => {
    const session = 'late-' + randomUUID();
    const run = promisify(execFile);
    const browser = async (...args) => (await run('agent-browser',
      ['--session', session, ...args], {timeout: 30000})).stdout.trim();
    let held;
    const effects = new Map();
    const commits = [];
    const server = createServer((req, res) => {
      if (req.url === '/publish' && req.method === 'POST') {
        const op = req.headers['idempotency-key'];
        res.setHeader('Content-Type', 'application/json');
        if (effects.has(op)) return res.end(effects.get(op));
        const receipt = JSON.stringify({op, rev: 2});
        effects.set(op, receipt);
        commits.push(op);
        held = () => res.end(receipt);
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(`<textarea></textarea><output></output><script>
        const field = document.querySelector('textarea');
        const status = document.querySelector('output');
        const key = 'owner/item';
        const open = indexedDB.open('work');
        open.onupgradeneeded = () => open.result.createObjectStore('drafts');
        function transact(action) {
          return new Promise((resolve, reject) => {
            const tx = open.result.transaction('drafts', 'readwrite');
            const store = tx.objectStore('drafts');
            const read = store.get(key);
            read.onsuccess = () => action?.(store, read.result);
            tx.oncomplete = () => resolve(read.result);
            tx.onabort = () => reject(tx.error);
          });
        }
        open.onsuccess = async () => {
          const draft = await transact();
          field.value = draft?.text ?? '';
          status.textContent = 'ready';
        };
        async function confirm(op, mutant) {
          const reply = await fetch('/publish', {method:'POST',headers:{'Idempotency-Key':op}});
          const receipt = await reply.json();
          await transact((store, current) => {
            if (mutant || current?.owner === receipt.op) store.delete(key);
          });
          return receipt.rev;
        }
        async function start(op, mutant) {
          await transact(store => store.put({owner:op, text:'first', base:1}, key));
          window.original = confirm(op, mutant);
          return true;
        }
        async function recover(op) {
          const base = await confirm(op, false);
          if (await transact()) throw Error('matching cleanup failed');
          field.value = 'second Ω';
          await transact(store => store.put({owner:'next', text:field.value, base}, key));
          return true;
        }
      </script>`);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(async () => {
      server.closeAllConnections();
      server.close();
      await browser('close');
    });
    const ready = () => browser('wait', '--fn', "document.querySelector('output').textContent === 'ready'");
    await browser('open', 'http://127.0.0.1:' + server.address().port);
    await ready();
    const expected = {owner:'next', text:'second Ω', base:2};
    for (const mutant of [false, true]) {
      const op = randomUUID();
      held = undefined;
      await browser('eval', `start("${op}", ${mutant})`);
      // A separate command may run before the first fetch reaches the server.
      for (let i = 0; !held && i < 100; i++) await new Promise(r => setTimeout(r, 20));
      assert.ok(held);
      await browser('eval', `recover("${op}")`);
      const read = async () => JSON.parse(await browser('eval', 'transact().then(x => x ?? null)'));
      assert.deepEqual(await read(), expected);
      held();
      assert.equal(await browser('eval', 'window.original'), '2');
      const stored = await read();
      await browser('reload');
      await ready();
      const restored = await browser('get', 'value', 'textarea');
      const check = () => assert.deepEqual({stored, restored}, {stored:expected, restored:expected.text});
      if (mutant) {
        assert.equal(stored, null);
        assert.equal(restored, '');
        assert.throws(check, assert.AssertionError);
      } else check();
      assert.equal(commits.filter(id => id === op).length, 1);
      assert.equal(JSON.parse(effects.get(op)).rev, 2);
    }
  });
}
