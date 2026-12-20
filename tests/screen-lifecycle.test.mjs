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

for (const result of [{ value: 'new' }, { error: 'offline' }]) {
  const outcome = result.error ? 'failure' : 'success';
  test('queued events after removal preserve current ' + outcome, async () => {
    const source = plugin();
    // Count finalizers even when a second write of false would look harmless.
    const loading = [];
    const view = { results: [], set loading(value) { loading.push(value); } };
    const old = open(source, view);
    await old.registered();
    assert.equal(source.size(), 1);
    const stale = [source.queue({ value: 'old' }), source.queue({ error: 'old' })];
    old.close();
    assert.equal(source.size(), 0);

    const current = open(source, view);
    await current.registered();
    assert.equal(source.size(), 1);
    for (const deliver of stale) deliver();
    assert.deepEqual(loading, [true, true]);
    assert.deepEqual(view.results, []);
    source.queue(result)();
    assert.deepEqual(loading, [true, true, false]);
    assert.deepEqual(view.results, [result]);
    for (const deliver of stale) deliver();
    assert.deepEqual(loading, [true, true, false]);
    assert.deepEqual(view.results, [result]);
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

// F10/M7: clearing data at a session boundary is a separate obligation from
// rejecting callbacks. Resolve the service promises at explicit checkpoints.
function accountFixture({ clear = true } = {}) {
  const view = { account: 'A', record: 'A private draft', action: true, status: 'ready' };
  let epoch = 0;
  function load(account) {
    const request = ++epoch;
    const changed = view.account !== account;
    view.account = account;
    view.status = 'loading';
    if (changed && clear) {
      view.record = null;
      view.action = false;
    }
    let resolve, reject;
    const pending = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    const completed = pending.then(record => {
      if (request !== epoch) return;
      Object.assign(view, { record, action: true, status: 'ready' });
    }, () => {
      if (request !== epoch) return;
      Object.assign(view, { action: false, status: 'error' });
    });
    return { resolve, reject, completed };
  }
  return { view, load };
}

async function checkAccountTransition(fixture, outcome, lateKind) {
  const { view, load } = fixture;
  const old = load('A');
  const current = load('B');
  const loading = { account: 'B', record: null, action: false, status: 'loading' };
  assert.deepEqual(view, loading, 'Previous account visible while new account loads');
  const deliverOld = () => lateKind === 'success'
    ? old.resolve('late A private draft')
    : old.reject(new Error('late A error'));
  if (outcome === 'failure') {
    deliverOld();
    await old.completed;
    assert.deepEqual(view, loading);
    current.reject(new Error('B unavailable'));
    await current.completed;
    assert.deepEqual(view, { ...loading, status: 'error' });
  } else {
    current.resolve('B authorized record');
    await current.completed;
    deliverOld();
    await old.completed;
    assert.deepEqual(view, { account: 'B', record: 'B authorized record', action: true, status: 'ready' });
  }
}

for (const outcome of ['success', 'failure']) {
  for (const lateKind of ['success', 'failure']) {
    test('account switch isolates old view: ' + outcome + ' and late ' + lateKind, async () => {
      await checkAccountTransition(accountFixture(), outcome, lateKind);
    });
  }
}

test('control detects previous account still visible despite callback guard', async () => {
  await assert.rejects(
    checkAccountTransition(accountFixture({ clear: false }), 'failure', 'success'),
    /Previous account visible while new account loads/
  );
});

test('same-account reads and returning accounts reject obsolete results', async () => {
  for (const middle of ['A','B']) for (const kind of ['resolve','reject']) {
    const {load,view}=accountFixture();
    const oldest=load('A'), older=load(middle), current=load('A');
    older[kind]('obsolete');
    await older.completed;
    assert.equal(view.status,'loading');
    current.resolve('revision 3');
    await current.completed;
    oldest[kind]('revision 2');
    await oldest.completed;
    assert.deepEqual(view,{account:'A',record:'revision 3',action:true,status:'ready'});
  }
});
