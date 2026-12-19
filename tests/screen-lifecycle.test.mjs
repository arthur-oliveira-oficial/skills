// A screen owns one replaceable read. Registration may attach a listener
// before returning its handle, and queued callbacks may survive removal.
import assert from 'node:assert/strict';
import { test } from 'node:test';

function plugin() {
  const listeners = new Set();
  return {
    size: () => listeners.size,
    register(callback) {
      listeners.add(callback);
      let finish;
      const handle = new Promise(resolve => { finish = resolve; });
      return { handle, resolve: () => finish(() => listeners.delete(callback)) };
    },
    queue(result) {
      const captured = [...listeners];
      return () => captured.forEach(callback => callback(result));
    }
  };
}

function open(source, view, { guard = true, release = true } = {}) {
  let active = true;
  let remove;
  view.loading = true;
  const subscription = source.register(result => {
    if (guard && !active) return;
    view.results.push(result);
    view.loading = false;
  });
  const ready = subscription.handle.then(dispose => {
    if (!active && release) dispose();
    else remove = dispose;
  });
  return {
    async registered() {
      subscription.resolve();
      await ready;
    },
    close() {
      active = false;
      if (release) remove?.();
    }
  };
}

for (const order of ['old first', 'new first']) {
  test('late registration, ' + order + ', preserves the new screen', async () => {
    const source = plugin();
    const view = { results: [] };
    const old = open(source, view);
    const failOld = source.queue({ error: 'old' });
    const finishOld = source.queue({ value: 'old' });
    old.close();
    const current = open(source, view);
    failOld();
    assert.deepEqual(view, { loading: true, results: [] });
    for (const screen of order === 'old first' ? [old, current] : [current, old]) {
      await screen.registered();
    }
    assert.equal(source.size(), 1);
    failOld();
    assert.deepEqual(view, { loading: true, results: [] });
    source.queue({ value: 'new' })();
    finishOld();
    failOld();
    assert.deepEqual(view, { loading: false, results: [{ value: 'new' }] });
    current.close();
    assert.equal(source.size(), 0);
  });
}

test('current failures remain visible after repeated navigation', async () => {
  const source = plugin();
  for (let visit = 0; visit < 3; visit++) {
    const view = { results: [] };
    const screen = open(source, view);
    await screen.registered();
    source.queue({ error: 'offline' })();
    assert.deepEqual(view, { loading: false, results: [{ error: 'offline' }] });
    screen.close();
    assert.equal(source.size(), 0);
  }
});

test('control without invalidation publishes a queued result after removal', async () => {
  const source = plugin();
  const view = { results: [] };
  const screen = open(source, view, { guard: false });
  await screen.registered();
  const late = source.queue('obsolete');
  screen.close();
  assert.equal(source.size(), 0);
  late();
  assert.deepEqual(view.results, ['obsolete']);
});

test('control without disposal leaks a listener despite correct output', async () => {
  const source = plugin();
  const view = { results: [] };
  const screen = open(source, view, { release: false });
  screen.close();
  await screen.registered();
  source.queue('obsolete')();
  assert.deepEqual(view.results, []);
  assert.equal(source.size(), 1);
});
