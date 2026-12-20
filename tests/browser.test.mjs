import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { runInNewContext } from 'node:vm';

function guide(name) {
  return readFileSync(new URL('../frontend-engineering/references/' + name + '.md', import.meta.url), 'utf8');
}

const quick = guide('browser-quick');
const full = guide('browser-verification');
const edgeCheck = text => text.match(/ eval "([^"\n]*getBoundingClientRect[^"\n]*)" <\/dev\/null/)[1];

for (const [pass, text] of [['quick', quick], ['full', full]]) {
  test(pass + ' browser pass detects left and right clipping at 320px', () => {
    const boxes = [[-67, 48], [212, 320], [282, 370], [0, 0]];
    const document = {
      documentElement: { clientWidth: 320, scrollWidth: 320 },
      querySelectorAll: () => boxes.map(([left, right], i) => ({
        tagName: 'BUTTON', id: String(i),
        getBoundingClientRect: () => ({ left, right, width: right - left }),
      })),
    };
    const result = runInNewContext(edgeCheck(text), { document }, { timeout: 1000 });
    assert.deepEqual(Array.from(result, entry => entry[1]), ['0', '2']);
    assert.match(text, /"320 568"[^\n]*while read -r w h; do[\s\S]*?screenshot --full [^\n]*\$\{w\}[^\n]*\ndone/);
  });
}

const commands = full.split('## Errors, console, network')[1].split('\n## ')[0]
  .split('\n').filter(line => line.startsWith('agent-browser network requests'));

test('capture all requests before filtering HTTP errors', () => {
  assert.deepEqual(commands, [
    'agent-browser network requests --clear',
    'agent-browser network requests',
    'agent-browser network requests --status 400-599',
  ]);
});

// Opt in with BROWSER_TEST=1 after installing agent-browser and Chrome.
if (process.env.BROWSER_TEST === '1') {
  test('Chrome exposes clipped buttons, transport failures and repeated successful writes', async t => {
    const received = [];
    const stored = [];
    const server = createServer((req, res) => {
      if (req.url.startsWith('/invoices')) {
        res.setHeader('Content-Type', 'text/html');
        return res.end(`<!doctype html><title>Invoices</title>
          <button id="save" aria-label="Save">Save changes</button>
          <button id="due">Overdue</button><button id="clear">Clear</button><output></output>
          <script>
            function render() {
              const ids = location.search ? [2,4] : [1,2,3,4,5];
              document.querySelector('output').textContent = ids.join(',');
            }
            function filter(search) {
              history.pushState(null, '', location.pathname + search);
              render();
            }
            document.querySelector('#due').onclick = () => filter('?overdue');
            document.querySelector('#clear').onclick = () => filter('');
            window.onpopstate = render;
            render();
          </script>`);
      }
      if (req.method === 'POST') {
        received.push(req.url);
        if (req.url === '/reject') return res.writeHead(409).end();
        // Only the unprotected endpoint creates a second effect for a repeated intent.
        if (req.url === '/duplicate' || !stored.includes(req.url)) stored.push(req.url);
        if (req.url === '/lost') return res.destroy();
        return res.writeHead(200).end();
      }
      res.setHeader('Content-Type', 'text/html');
      res.end(`<!doctype html><meta name="viewport" content="width=device-width">
        <style>@media (max-width:320px){button{position:relative;left:-75px}}</style>
        <button id="pay">Place order</button>
        <script>
          document.querySelector('button').onclick = async () => {
            const paths = ['/single', '/duplicate', '/duplicate', '/retry', '/retry', '/reject', '/lost'];
            await Promise.allSettled(paths.map(path => fetch(path, {method:'POST'})));
            document.title = 'settled';
          };
        </script>`);
    });
    await new Promise((resolve, reject) => {
      server.on('error', reject).listen(0, '127.0.0.1', resolve);
    });
    t.after(() => server.close());
    const session = 'web-' + randomUUID();
    const run = promisify(execFile);
    async function browser(...args) {
      const { stdout } = await run('agent-browser', ['--session', session, ...args], { timeout: 45000 });
      return stdout;
    }
    t.after(() => browser('close'));
    const [clear, capture, filter] = commands.map(line => line.split(' ').slice(1));
    await browser(...clear);
    await browser('set', 'viewport', '320', '568');
    const url = 'http://127.0.0.1:' + server.address().port;
    await browser('open', url);
    const check = edgeCheck(quick);
    assert.match(await browser('eval', check), /"pay"/);
    await browser('set', 'viewport', '375', '812');
    assert.deepEqual(JSON.parse(await browser('eval', check)), []);
    await browser('click', '#pay');
    await browser('wait', '--fn', "document.title === 'settled'");
    const posts = JSON.parse(await browser(...capture, '--json')).data.requests
      .filter(row => row.method === 'POST');
    const errors = JSON.parse(await browser(...filter, '--json')).data.requests;
    assert.deepEqual(errors.map(r => r.status), [409]);
    assert.equal(posts.length, 7);
    assert.equal(new Set(posts.map(r => r.requestId)).size, 7);
    assert.ok(posts.some(r => r.url === url + '/lost' && r.error));
    assert.equal(posts.filter(r => r.status === 200).length, 5);
    // A single fetch can reach the server repeatedly when the connection drops.
    const lost = received.filter(path => path === '/lost').length;
    t.diagnostic(`1 lost fetch reached the server ${lost} time(s)`);
    assert.ok(lost >= 1);
    assert.deepEqual(received.filter(path => path !== '/lost').sort(),
      ['/duplicate', '/duplicate', '/reject', '/retry', '/retry', '/single']);
    assert.deepEqual(stored.sort(), ['/duplicate', '/duplicate', '/lost', '/retry', '/single']);

    // F1. A correct visible label can still expose a stale accessible name.
    await browser('open', url + '/invoices');
    assert.equal((await browser('get', 'text', '#save')).trim(), 'Save changes');
    assert.match(await browser('snapshot', '-i'), /button "Save"/);
    await browser('eval', "document.querySelector('#save').removeAttribute('aria-label')");
    assert.match(await browser('snapshot', '-i'), /button "Save changes"/);

    // T08. Assert row identity, including restored and directly entered views.
    const rows = async expected => assert.equal((await browser('get', 'text', 'output')).trim(), expected);
    await rows('1,2,3,4,5');
    await browser('click', '#due');
    const link = (await browser('get', 'url')).trim();
    assert.equal(link, url + '/invoices?overdue');
    await rows('2,4');
    await browser('reload');
    await rows('2,4');
    await browser('click', '#clear');
    await rows('1,2,3,4,5');
    await browser('back');
    await rows('2,4');
    await browser('open', url + '/invoices');
    await browser('open', link);
    await rows('2,4');
  });
}
