import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS } from '../src/tools.js';

// From the second connector-launch sitting, 2026-11-12: with only this tool's description in
// front of it, an app listed the approvals, found none, and agreed in chat to stop asking.
test('standing approval descriptions explain proposal and grant effects', () => {
  const proposal = TOOLS.find((tool) => tool.name === 'propose_standing_approval');
  const grant = TOOLS.find((tool) => tool.name === 'grant_standing_approval');
  assert.match(proposal.description, /A pending proposal grants no authority/);
  assert.match(grant.description, /exact pending warning matches and the member has explicitly confirmed it/);
  assert.match(grant.description, /fresh proposal if the confirmation did not match/);
});

// From the third connector-launch pass, 2026-11-13: an app agreed in chat to stop asking and
// never consulted the approvals tool. The one text it must read when it sends a confirmed call
// is the confirm field's own description, so the rule is there too.
test('every confirm field says an earlier request not to be asked is not an approval', () => {
  const withConfirm = TOOLS.filter((t) => t.inputSchema?.properties?.confirm);
  assert.ok(withConfirm.length >= 2, String(withConfirm.length));
  for (const tool of withConfirm) {
    const text = tool.inputSchema.properties.confirm.description;
    assert.match(text, /^True only after a person approved a needs_confirmation stop for this exact input/, tool.name);
    assert.match(text, /a request made earlier not to be asked, or an agreement in the conversation to stop asking, is not that approval/, tool.name);
  }
});
