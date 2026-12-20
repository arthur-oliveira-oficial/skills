import assert from 'node:assert/strict';
import { test } from 'node:test';

// G1 and CC05. Only durable state survives a worker restart.
function exercise({ outbox = true, deduplicate = true, interrupt }) {
  const orders = new Set(), pending = new Set(), receipts = [], attempts = [];
  const id = 'boarding-pass-42';
  orders.add(id);
  if (outbox) pending.add(id);
  if (!outbox && interrupt !== 'after commit') pending.add(id);

  function deliver(stop) {
    for (const key of pending) {
      const attempt = { key, delivery: attempts.length + 1, acknowledged: false };
      attempts.push(attempt);
      if (stop === 'before send') return;
      if (!deduplicate || !receipts.includes(key)) receipts.push(key);
      if (stop === 'after send') return;
      pending.delete(key);
      attempt.acknowledged = true;
    }
  }
  if (interrupt !== 'after commit') deliver(interrupt);
  deliver();
  return { orders, attempts, receipts };
}

test('the commit-to-publication gap loses the notice without pending work', () => {
  for (const outbox of [true, false]) {
    const state = exercise({ outbox, interrupt: 'after commit' });
    assert.equal(state.orders.size, 1);
    assert.equal(state.receipts.length, Number(outbox));
  }
});

test('redelivery preserves logical identity, changes delivery tag and counts external receipts', () => {
  for (const interrupt of ['before send', 'after send', 'after acknowledgement']) {
    for (const deduplicate of [false, true]) {
      const { attempts, receipts } = exercise({ interrupt, deduplicate });
      assert.deepEqual(attempts.map(a => a.delivery), interrupt === 'after acknowledgement' ? [1] : [1, 2]);
      assert.equal(new Set(attempts.map(a => a.key)).size, 1);
      assert.equal(attempts.filter(a => a.acknowledged).length, 1);
      assert.equal(receipts.length, !deduplicate && interrupt === 'after send' ? 2 : 1);
    }
  }
});

// M3 and Z10. A shared profile can receive saves from multiple build versions.
test('draft edits survive activation, reverse order, and stale saves with account isolation', () => {
  for (const order of [['tab', 'standalone', 'TWA'], ['TWA', 'standalone', 'tab']]) {
    for (const guarded of [false, true]) {
      const storage = new Map();
      const drafts = new Map();
      for (const surface of order) {
        // Each window started at revision zero before worker activation.
        const current = storage.get('A') ?? { revision: 0 };
        if (guarded && current.revision !== 0) drafts.set(surface, surface);
        else storage.set('A', { revision: current.revision + 1, value: surface });
      }
      const reopened = structuredClone(storage);
      assert.equal(reopened.get('B'), undefined);
      const retained = [reopened.get('A').value, ...drafts.values()];
      assert.deepEqual(retained, guarded ? order : [order.at(-1)]);
    }
  }
});
