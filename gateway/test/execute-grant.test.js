import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { rmSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildContext } from '../src/context.js';
import { createAuthProvider } from '../providers/local-file/auth-provider.js';
import { createTestGateway, createFakeProviders, putActive, makeHome } from './fake-provider.js';

const action = 'github.repos.get';
const key = { service: 'github', module: 'repos' };
const input = { owner: 'example', repo: 'example' };
const refusal = (status) => ({ status, error: { code: 'vendor_error', endpoint: '/example', method: 'POST' } });

function connector(auth, fn, unwrapToken = false, confirmation = 'none') {
  return {
    id: 'github',
    manifest: { modules: { repos: {
      auth,
      unwrap_token: unwrapToken,
      actions: { get: { kind: 'read', risk: 'low', confirmation } },
    } } },
    impl: { modules: { repos: fn ? { get: fn } : {} } },
  };
}

async function hosted(t, path = 'ctx.catalog') {
  const fake = createFakeProviders();
  const home = makeHome();
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const options = { home, fake };
  if (path !== 'ctx.catalog') {
    options.connectors = [connector(
      { provider: 'catalog', privilege: 'read', file: 'fixture.txt', variables: ['VALUE'] },
      path === 'ctx.proxy' ? (_input, ctx) => ctx.proxy({ endpoint: '/example', method: 'POST' }) : null,
    )];
  }
  const setup = await createTestGateway(options);
  const record = await putActive(setup.store, fake, key);
  const status = t.mock.method(fake.auth, 'status', async () => 'EXPIRED');
  fake.catalog.setResult('FAKE_REPOS_GET', refusal(401));
  fake.auth.proxy = async () => refusal(401);
  return { ...setup, record, status };
}

function assertUnchanged(store, record) {
  assert.deepEqual(store.getConnection(key), record);
}

test('execute converts an undefined module result to vendor_error before classification and audit', async (t) => {
  const { gw, store, fake, home } = await createTestGateway({
    session: false,
    connectors: [connector({ provider: 'catalog', privilege: 'read' }, async () => undefined)],
  });
  t.after(() => rmSync(home, { recursive: true, force: true }));
  await putActive(store, fake, key);
  const status = t.mock.method(fake.auth, 'status', async () => assert.fail('no_result must not refresh a grant'));
  assert.deepEqual(await gw.execute({ action, input }, 'execute_read'), { status: 'vendor_error', reason: 'no_result' });
  assert.equal(status.mock.callCount(), 0);
  const audit = readFileSync(join(home, 'audit.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(audit.at(-1).status, 'vendor_error');
});

for (const path of ['ctx.catalog', 'catalog', 'ctx.proxy']) {
  test(`${path}: ACTIVE plus auth refusal and EXPIRED becomes needs_connect`, async (t) => {
    const { gw, store, record, status, home } = await hosted(t, path);
    const result = await gw.execute({ action, input }, 'execute_read');
    assert.equal(result.status, 'needs_connect');
    assert.equal(result.provider_status, 'EXPIRED');
    assert.equal(result.reason, 'refused_by_provider');
    const saved = store.getConnection(key);
    assert.equal(saved.status, 'EXPIRED');
    assert.equal(saved.id, record.id);
    assert.equal(saved.provider_account_id, record.provider_account_id);
    assert.equal(store.listConnections().length, 1);
    const auth = gw.lookupModule(key.service, key.module).auth;
    assert.deepEqual(status.mock.calls.map((c) => c.arguments), [[{
      providerAccountId: record.provider_account_id, service: key.service,
      file: auth.file, variables: auth.variables,
    }]]);
    const audit = readFileSync(join(home, 'audit.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(audit.at(-1).status, 'needs_connect');
    assert.equal(Object.hasOwn(audit.at(-1), 'reason'), false);
  });
}

// ABSENT joined this list on 2026-09-20. It is a fourth place the same list lived;
// the gateway's two copies became one constant in the same change.
for (const word of ['EXPIRED', 'FAILED', 'INACTIVE', 'INITIATED', 'ABSENT']) {
  test(`403 plus object status ${word} updates the existing grant`, async (t) => {
    const { gw, store, fake } = await hosted(t, 'ctx.proxy');
    fake.auth.proxy = async () => refusal(403);
    fake.auth.status = async () => ({ status: word });
    const result = await gw.execute({ action, input }, 'execute_read');
    assert.equal(result.status, 'needs_connect');
    assert.equal(result.provider_status, word);
    assert.equal(result.reason, 'refused_by_provider');
    assert.equal(store.getConnection(key).status, word);
  });
}

for (const httpStatus of [410, 422]) {
  for (const path of ['ctx.catalog', 'catalog', 'ctx.proxy']) {
    test(`${path}: refusal ${httpStatus} refreshes an EXPIRED grant`, async (t) => {
      const { gw, store, fake, record, status, home } = await hosted(t, path);
      fake.catalog.setResult('FAKE_REPOS_GET', refusal(httpStatus));
      fake.auth.proxy = async () => refusal(httpStatus);
      const result = await gw.execute({ action, input }, 'execute_read');
      assert.deepEqual(result, {
        status: 'needs_connect', ...key, privilege: gw.lookupModule(key.service, key.module).auth.privilege,
        provider_status: 'EXPIRED', reason: 'refused_by_provider',
      });
      assert.equal(status.mock.callCount(), 1);
      const saved = store.getConnection(key);
      assert.deepEqual(saved, { ...record, status: 'EXPIRED', updated: saved.updated });
      assert.ok(Date.parse(saved.updated) >= Date.parse(record.updated));
      const audit = readFileSync(join(home, 'audit.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
      assert.equal(audit.at(-1).status, 'needs_connect');
      assert.equal(Object.hasOwn(audit.at(-1), 'reason'), false);
    });
  }

  for (const [label, raw] of [
    ['ACTIVE', 'ACTIVE'], ['object ACTIVE', { status: 'ACTIVE' }],
    ['unknown', 'UNKNOWN'], ['unmapped', null],
    ['transport 503', refusal(503)], ['transport 0', refusal(0)],
    ['error with grant word', { status: 'EXPIRED', error: { code: 'vendor_error' } }],
  ]) {
    test(`refusal ${httpStatus} plus status ${label} preserves vendor_error and ACTIVE`, async (t) => {
      const { gw, store, fake, record } = await hosted(t, httpStatus === 410 ? 'catalog' : 'ctx.proxy');
      fake.catalog.setResult('FAKE_REPOS_GET', refusal(httpStatus));
      fake.auth.proxy = async () => refusal(httpStatus);
      const status = t.mock.method(fake.auth, 'status', async () => raw);
      assert.deepEqual(await gw.execute({ action, input }, 'execute_read'), {
        status: 'vendor_error', http_status: httpStatus, endpoint: '/example', method: 'POST',
      });
      assert.equal(status.mock.callCount(), 1);
      assertUnchanged(store, record);
    });
  }

  test(`refusal ${httpStatus} plus thrown status preserves vendor_error and ACTIVE`, async (t) => {
    const { gw, store, fake, record } = await hosted(t, httpStatus === 410 ? 'catalog' : 'ctx.proxy');
    fake.auth.proxy = async () => refusal(httpStatus);
    fake.catalog.setResult('FAKE_REPOS_GET', refusal(httpStatus));
    fake.auth.status = async () => { throw new Error('offline'); };
    assert.deepEqual(await gw.execute({ action, input }, 'execute_read'), {
      status: 'vendor_error', http_status: httpStatus, endpoint: '/example', method: 'POST',
    });
    assertUnchanged(store, record);
  });
}

test('missing execute record and connect_status stopped readings carry no refusal reason', async (t) => {
  const { gw, store } = await hosted(t);
  const status = await gw.connectStatus(key);
  assert.equal(status.status, 'needs_connect');
  assert.equal(status.provider_status, 'EXPIRED');
  assert.equal(Object.hasOwn(status, 'reason'), false);
  store.deleteConnection(key);
  const result = await gw.execute({ action, input }, 'execute_read');
  assert.equal(result.status, 'needs_connect');
  assert.equal(Object.hasOwn(result, 'reason'), false);
});

for (const httpStatus of [0, 400, 404, 500, 503]) {
  test(`vendor ${httpStatus} does not refresh or change an ACTIVE grant`, async (t) => {
    const { gw, store, fake, record, status } = await hosted(t);
    fake.catalog.setResult('FAKE_REPOS_GET', refusal(httpStatus));
    const result = await gw.execute({ action, input }, 'execute_read');
    assert.deepEqual(result, { status: 'vendor_error', http_status: httpStatus, endpoint: '/example', method: 'POST' });
    assert.equal(status.mock.callCount(), 0);
    assertUnchanged(store, record);
  });
}

for (const [label, raw] of [
  ['ACTIVE', 'ACTIVE'], ['object ACTIVE', { status: 'ACTIVE' }],
  ['unknown', 'UNKNOWN'], ['unmapped', null],
  ['transport 503', refusal(503)], ['transport 0', refusal(0)],
  ['error with grant word', { status: 'EXPIRED', error: { code: 'vendor_error' } }],
]) {
  test(`auth refusal plus status ${label} preserves vendor_error and ACTIVE`, async (t) => {
    const { gw, store, fake, record } = await hosted(t);
    const status = t.mock.method(fake.auth, 'status', async () => raw);
    const result = await gw.execute({ action, input }, 'execute_read');
    assert.deepEqual(result, { status: 'vendor_error', http_status: 401, endpoint: '/example', method: 'POST' });
    assert.equal(status.mock.callCount(), 1);
    assertUnchanged(store, record);
  });
}

test('auth refusal plus thrown status transport failure preserves vendor_error and ACTIVE', async (t) => {
  const { gw, store, fake, record } = await hosted(t);
  fake.auth.status = async () => { throw new Error('offline'); };
  const result = await gw.execute({ action, input }, 'execute_read');
  assert.equal(result.status, 'vendor_error');
  assert.equal(result.http_status, 401);
  assertUnchanged(store, record);
});

async function local(t, confirmation = 'none') {
  const home = makeHome();
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const file = 'credential.txt';
  const auth = { provider: 'local-file', privilege: 'read', file, variables: ['VALUE'], hosts: ['example.invalid'] };
  const provider = createAuthProvider({ secretsDir: home });
  const setup = await createTestGateway({
    home, localFileProvider: provider,
    connectors: [connector(auth, (_input, ctx) => ctx.http({ url: 'https://example.invalid/items' }), true, confirmation)],
  });
  const record = await putActive(setup.store, setup.fake, { ...key, provider: 'local-file' });
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('unexpected HTTP call'); });
  const status = t.mock.method(provider, 'status');
  const unwrap = t.mock.method(provider, 'unwrap');
  return { ...setup, provider, record, fetch, status, unwrap, path: join(home, file) };
}

for (const state of ['missing', 'empty', 'missing variable']) {
  test(`local-file ACTIVE plus ${state} file stops before unwrap and HTTP`, async (t) => {
    const { gw, store, path, fetch, status, unwrap } = await local(t);
    if (state === 'empty') writeFileSync(path, '');
    if (state === 'missing variable') writeFileSync(path, 'OTHER=fixture\n');
    const result = await gw.execute({ action, input }, 'execute_read');
    assert.equal(result.status, 'needs_connect');
    assert.equal(result.provider_status, 'INACTIVE');
    assert.equal(Object.hasOwn(result, 'reason'), false);
    assert.equal(store.getConnection(key).status, 'INACTIVE');
    assert.equal(status.mock.callCount(), 1);
    assert.equal(unwrap.mock.callCount(), 0);
    assert.equal(fetch.mock.callCount(), 0);
  });
}

test('local-file confirmation once with a missing file is needs_connect, not needs_confirmation', async (t) => {
  const { gw, store, fetch } = await local(t, 'once');
  const result = await gw.execute({ action, input }, 'execute_read');
  assert.equal(result.status, 'needs_connect');
  assert.equal(result.provider_status, 'INACTIVE');
  assert.equal(Object.hasOwn(result, 'reason'), false);
  assert.equal(store.getConnection(key).status, 'INACTIVE');
  assert.equal(fetch.mock.callCount(), 0);
});

test('local-file unwrap of an empty credential after ACTIVE status marks INACTIVE', async (t) => {
  const { gw, store, path, provider, fetch } = await local(t);
  writeFileSync(path, '');
  provider.status = async () => 'ACTIVE';
  const result = await gw.execute({ action, input }, 'execute_read');
  assert.equal(result.status, 'needs_connect');
  assert.equal(result.provider_status, 'INACTIVE');
  assert.equal(Object.hasOwn(result, 'reason'), false);
  assert.equal(store.getConnection(key).status, 'INACTIVE');
  assert.equal(fetch.mock.callCount(), 0);
});

test('local-file status throw marks the grant INACTIVE', async (t) => {
  const { gw, store, status, unwrap, fetch } = await local(t);
  status.mock.mockImplementation(async () => { throw new Error('unreadable'); });
  const result = await gw.execute({ action, input }, 'execute_read');
  assert.equal(result.status, 'needs_connect');
  assert.equal(result.provider_status, 'INACTIVE');
  assert.equal(Object.hasOwn(result, 'reason'), false);
  assert.equal(store.getConnection(key).status, 'INACTIVE');
  assert.equal(unwrap.mock.callCount(), 0);
  assert.equal(fetch.mock.callCount(), 0);
});

test('local-file unwrap miss after ACTIVE status marks the grant INACTIVE', async (t) => {
  const { gw, store, path, provider, unwrap, fetch } = await local(t);
  writeFileSync(path, `VALUE=${randomUUID()}\n`);
  provider.unwrap = async (args) => {
    rmSync(path);
    return unwrap(args);
  };
  const result = await gw.execute({ action, input }, 'execute_read');
  assert.equal(result.status, 'needs_connect');
  assert.equal(result.provider_status, 'INACTIVE');
  assert.equal(Object.hasOwn(result, 'reason'), false);
  assert.equal(store.getConnection(key).status, 'INACTIVE');
  assert.equal(fetch.mock.callCount(), 0);
});

test('local-file unwrap throw after ACTIVE status marks the grant INACTIVE', async (t) => {
  const { gw, store, path, provider, fetch } = await local(t);
  writeFileSync(path, `VALUE=${randomUUID()}\n`);
  provider.unwrap = async () => { throw new Error('unreadable'); };
  const result = await gw.execute({ action, input }, 'execute_read');
  assert.equal(result.status, 'needs_connect');
  assert.equal(result.provider_status, 'INACTIVE');
  assert.equal(Object.hasOwn(result, 'reason'), false);
  assert.equal(store.getConnection(key).status, 'INACTIVE');
  assert.equal(fetch.mock.callCount(), 0);
});

for (const httpStatus of [401, 403]) {
  test(`local-file present plus vendor ${httpStatus} stays vendor_error without refresh`, async (t) => {
    const { gw, store, record, path, status, fetch } = await local(t);
    writeFileSync(path, `VALUE=${randomUUID()}\n`);
    fetch.mock.mockImplementation(async () => ({ ok: false, status: httpStatus }));
    const result = await gw.execute({ action, input }, 'execute_read');
    assert.equal(result.status, 'vendor_error');
    assert.equal(result.http_status, httpStatus);
    assert.equal(status.mock.callCount(), 1);
    assert.equal(fetch.mock.callCount(), 1);
    assertUnchanged(store, record);
  });
}

for (const httpStatus of [410, 422]) {
  test(`local-file present plus vendor ${httpStatus} stays vendor_error without refresh`, async (t) => {
    const { gw, store, record, path, status, fetch } = await local(t);
    writeFileSync(path, `VALUE=${randomUUID()}\n`);
    fetch.mock.mockImplementation(async () => ({ ok: false, status: httpStatus }));
    const result = await gw.execute({ action, input }, 'execute_read');
    assert.equal(result.status, 'vendor_error');
    assert.equal(result.http_status, httpStatus);
    assert.equal(status.mock.callCount(), 1);
    assert.equal(fetch.mock.callCount(), 1);
    assertUnchanged(store, record);
  });
}

for (const [provider, expected] of [['local-file', 'needs_connect'], ['catalog', 'needs_provider_capability']]) {
  test(`context unwrap miss for ${provider} throws ${expected}`, async () => {
    const ctx = buildContext({ auth: { provider }, unwrap: { supported: false } });
    await assert.rejects(ctx.http(), (err) => err.object?.status === expected);
  });
}
