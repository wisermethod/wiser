import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confirmCall, createTestGateway, putActive } from '../../../gateway/test/fake-provider.js';

test('prediction creation requires confirmation on every call and returns a canned id', async () => {
  const { gw, store, fake } = await createTestGateway();
  await putActive(store, fake, { service: 'replicate', module: 'models', privilege: 'write' });
  const call = { action: 'replicate.models.create_prediction', input: { version: 'version-example', input: { prompt: 'Example' } } };
  assert.equal((await gw.execute(call, 'execute_write')).status, 'needs_confirmation');
  assert.equal((await confirmCall(gw, { ...call, confirm: true })).id, 'prediction-example');
  assert.equal((await gw.execute(call, 'execute_write')).status, 'needs_confirmation');
});

test('collections and completed predictions return catalog objects and output URLs', async () => {
  const { gw, store, fake } = await createTestGateway();
  await putActive(store, fake, { service: 'replicate', module: 'models', privilege: 'write' });
  const collections = await gw.execute({ action: 'replicate.models.list_collections', input: {} }, 'execute_read');
  assert.equal(collections.results[0].name, 'Example');
  const prediction = await gw.execute({ action: 'replicate.models.get_prediction', input: { prediction_id: 'prediction-example' } }, 'execute_read');
  assert.deepEqual(prediction.output, ['https://example.com/output.png']);
});
