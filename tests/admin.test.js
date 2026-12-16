import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyAdmin } from '../src/admin/access.js';
import { adminSessionOptions } from '../src/admin/session.js';

test('admin documents use independent Auth channels and restore only their own tab', () => {
  function tab() {
    const values = new Map();
    return {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    };
  }
  const first = tab();
  const a = adminSessionOptions('project', first, 'a');
  const other = adminSessionOptions('project', tab(), 'b');
  const reload = adminSessionOptions('project', first, 'c');
  assert.notEqual(a.storageKey, other.storageKey);
  assert.notEqual(a.storageKey, reload.storageKey);
  for (const suffix of ['', '-user', '-code-verifier']) {
    a.storage.setItem(a.storageKey + suffix, 'fixture');
    assert.equal(other.storage.getItem(other.storageKey + suffix), null);
    other.storage.removeItem(other.storageKey + suffix);
    assert.equal(reload.storage.getItem(reload.storageKey + suffix), 'fixture');
    reload.storage.removeItem(reload.storageKey + suffix);
    assert.equal(first.getItem('ln-admin-project' + suffix), null);
  }
});

function client(user, membership, error = null) {
  return {
    auth: { getUser: async () => ({ data: { user }, error }) },
    from(table) {
      assert.equal(table, 'admin_users');
      assert.ok(membership, 'Unverified users must not query membership');
      return this;
    },
    select(field) { assert.equal(field, 'user_id'); return this; },
    eq(field, id) { assert.equal(field, 'user_id'); assert.equal(id, user.id); return this; },
    maybeSingle: async () => membership,
  };
}

const user = { id: 'a', email: 'admin@example.invalid', user_metadata: { admin: true } };

test('rejects absent and unverified sessions before reading membership', async () => {
  await assert.rejects(verifyAdmin(client(null)), /Session verification/);
  await assert.rejects(verifyAdmin(client(user, null, {})), /Session verification/);
  assert.equal(await verifyAdmin(client({ ...user, is_anonymous: true })), null);
});

test('metadata and membership belonging to another user cannot authorize', async () => {
  assert.equal(await verifyAdmin(client(user, { data: null })), null);
  assert.equal(await verifyAdmin(client(user, { data: { user_id: 'b' } })), null);
});

test('membership lookup errors fail closed', async () => {
  await assert.rejects(verifyAdmin(client(user, { data: { user_id: 'a' }, error: {} })), /Membership/);
});

test('only a verified user with matching membership passes', async () => {
  assert.equal(await verifyAdmin(client(user, { data: { user_id: 'a' } })), user.email);
});
