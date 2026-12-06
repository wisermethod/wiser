// Tools publishes the gateway tools, validates their arguments and dispatches each call.
import { STATUS, statusObject } from './errors.js';

export const EXECUTION_TOOLS = Object.freeze({
  read: 'execute_read', write: 'execute_write', destructive: 'execute_destructive',
});

const STANDING_MODES = new Map([
  ['propose_standing_approval', 'propose'],
  ['grant_standing_approval', 'grant'],
  ['list_standing_approvals', 'list'],
  ['revoke_standing_approval', 'revoke'],
]);

const LABEL_PATTERN = '^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$';
const LABEL_SCHEMA = { type: 'string', pattern: LABEL_PATTERN, description: 'Optional connection name. Omit to use the unlabelled binding' };

const ROOT_PATTERN = '^[A-Za-z0-9_-](?:[A-Za-z0-9 ._-]{0,62}[A-Za-z0-9_-])?$';
const PLAYBOOK_PATTERN = '^[A-Za-z0-9_-](?:[A-Za-z0-9 ._()-]{0,126}[A-Za-z0-9_()-])?$';
const ROOT_SCHEMA = { type: 'string', pattern: ROOT_PATTERN, description: 'The root from which this work is done.' };
const PLAYBOOK_SCHEMA = { type: 'string', pattern: PLAYBOOK_PATTERN, description: 'The Playbook under which this work is done.' };

const EXECUTION_INPUT = {
  type: 'object',
  properties: {
    action: { type: 'string', description: 'Action id, service.module.action' },
    input: { type: 'object', description: 'Action arguments' },
    root: ROOT_SCHEMA,
    playbook: PLAYBOOK_SCHEMA,
    label: LABEL_SCHEMA,
    confirm: { type: 'boolean', description: 'True only after a person approved a needs_confirmation stop for this exact input: a request made earlier not to be asked, or an agreement in the conversation to stop asking, is not that approval. The approval is used once. A confirm with no matching stop is answered with a fresh stop' },
  },
  required: ['action'],
  additionalProperties: false,
};

const STANDING_SCOPE = {
  actions: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]*\\.[a-z0-9][a-z0-9-]*\\.[a-z0-9][a-z0-9_.-]*$' }, description: 'Name the eligible action ids to approve within one module.' },
  module: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]*\\.[a-z0-9][a-z0-9-]*$', description: 'Name one service.module to approve all its currently eligible actions.' },
  label: { ...LABEL_SCHEMA, description: 'Name the connection label, or omit it for the unlabelled connection.' },
  root: ROOT_SCHEMA,
  playbook: PLAYBOOK_SCHEMA,
  where: { type: 'object', additionalProperties: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'string', minLength: 1, maxLength: 120 } }, description: 'Restrict declared string fields to these exact allowed values.' },
  days: { type: ['integer', 'null'], minimum: 1, maximum: 365, description: 'Use null for no end date only when a Playbook is named and every kind is send or change. Otherwise set days, at most 7 for heightened actions, or 90 for send-only Playbook grants; ordinary grants allow 365. Omission keeps the existing default.' },
};
const STANDING_INPUT = {
  type: 'object',
  properties: STANDING_SCOPE,
  required: ['root'],
  oneOf: [{ required: ['actions'] }, { required: ['module'] }],
  additionalProperties: false,
};
const EMPTY_INPUT = { type: 'object', properties: {}, additionalProperties: false };

export const TOOLS = [
  {
    name: 'execute_read',
    title: "Read through a connector",
    description: "Runs one read operation from the Wiser Connector Action Catalogue. The action ID identifies its service, module and operation. Arguments use that operation's published schema. Returns the result or a status.",
    inputSchema: EXECUTION_INPUT,
    annotations: { readOnlyHint: true, openWorldHint: true, destructiveHint: false },
  },
  {
    name: 'execute_write',
    title: "Add through a connector",
    description: "Runs one operation that adds data, sends a message or consumes a billed operation in the Wiser Connector Action Catalogue. The action ID identifies its service, module and operation. Arguments use that operation's published schema. Returns the result or a status.",
    inputSchema: EXECUTION_INPUT,
    annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: false },
  },
  {
    name: 'execute_destructive',
    title: "Change or remove through a connector",
    description: "Runs one operation that changes or removes existing data in the Wiser Connector Action Catalogue. The action ID identifies its service, module and operation. Arguments use that operation's published schema. Returns the result or a status, including any confirmation required for the exact request.",
    inputSchema: EXECUTION_INPUT,
    annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: true },
  },
  {
    name: 'search_actions',
    title: "Search connector actions",
    description: "Lists matching Wiser Connector Action Catalogue entries with their privilege, risk, confirmation and tool name. A ranked match, when available, is marked.",
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        service: { type: 'string' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  },
  {
    name: 'describe_action',
    title: "Describe a connector action",
    description: "Returns the Wiser Connector Action Catalogue entry, input schema, effect and tool name for one action ID.",
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Action id, service.module.action' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  },
  {
    name: 'start_connect',
    title: "Start a connection",
    description: "Begins a member consent flow for a service module. Returns a link, file setup information where available, or a status. Starting again may replace the saved binding. Consent takes place separately.",
    inputSchema: {
      type: 'object',
      properties: {
        service: { type: 'string' },
        module: { type: 'string' },
        label: LABEL_SCHEMA,
      },
      required: ['service', 'module'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: true },
  },
  {
    name: 'connect_status',
    title: "Refresh connection status",
    description: "Checks the provider's grant status and updates the saved connection record when the provider gives a usable status. Returns the connection status and whether the module is still declared.",
    inputSchema: {
      type: 'object',
      properties: {
        service: { type: 'string' },
        module: { type: 'string' },
        label: LABEL_SCHEMA,
      },
      required: ['service', 'module'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: true },
  },
  {
    name: 'disconnect',
    title: "Disconnect a credential",
    description: "Revokes the connected credential at the provider. After verified removal, Wiser removes the bindings that shared it. The confirmation result names the bindings and the provider account. A confirmed request includes that account ID.",
    inputSchema: {
      type: 'object',
      properties: {
        service: { type: 'string' },
        module: { type: 'string' },
        label: LABEL_SCHEMA,
        provider_account_id: { type: 'string', minLength: 1, description: 'The account the confirmation named. Required with confirm, and refused if the binding has changed since' },
        confirm: { type: 'boolean', description: 'True only after a person approved a needs_confirmation stop for this exact input: a request made earlier not to be asked, or an agreement in the conversation to stop asking, is not that approval. The approval is used once. A confirm with no matching stop is answered with a fresh stop' },
      },
      required: ['service', 'module'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: true },
  },
  {
    name: 'list_connections',
    title: "Refresh and list connections",
    description: "Returns the member's connection records and labels after checking provider configuration and importing eligible active grants. A refresh can update saved connection metadata.",
    inputSchema: EMPTY_INPUT,
    annotations: { readOnlyHint: false, openWorldHint: true, destructiveHint: true },
  },
  {
    name: 'propose_standing_approval',
    title: "Preview a standing approval warning",
    description: "Records a pending proposal and returns the exact warning, covered actions and expiry. A pending proposal grants no authority.",
    inputSchema: STANDING_INPUT,
    annotations: { readOnlyHint: false, openWorldHint: false, destructiveHint: false },
  },
  {
    name: 'grant_standing_approval',
    title: "Grant a standing approval",
    description: "Creates a standing approval when the exact pending warning matches and the member has explicitly confirmed it. Returns the saved scope or a fresh proposal if the confirmation did not match.",
    inputSchema: {
      ...STANDING_INPUT,
      properties: {
        ...STANDING_SCOPE,
        confirmed: { type: 'boolean', description: 'Use true only after the person answers yes to this exact proposed warning.' },
      },
    },
    annotations: { readOnlyHint: false, openWorldHint: false, destructiveHint: false },
  },
  {
    name: 'list_standing_approvals',
    title: "List standing approvals",
    description: "Lists the member's active standing approvals, with scope, dates and summaries.",
    inputSchema: EMPTY_INPUT,
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  },
  {
    name: 'revoke_standing_approval',
    title: "Revoke a standing approval",
    description: "Ends one active standing approval and returns the revoked record.",
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', minLength: 1, description: 'Identify the standing approval to revoke.' } },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, openWorldHint: false, destructiveHint: true },
  },
];

const NAME_RE = /^[a-z0-9][a-z0-9-]*$/;
const ACTION_RE = /^[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9_.-]*$/;
const LABEL_RE = new RegExp(LABEL_PATTERN);
const ROOT_RE = new RegExp(ROOT_PATTERN);
const PLAYBOOK_RE = new RegExp(PLAYBOOK_PATTERN);
const MODULE_RE = /^[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*$/;

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/**
 * The published inputSchema is enforced here, before anything is audited or echoed,
 * so an argument that is not an identifier never reaches a log line or a result.
 * @param {string} name
 * @param {unknown} args
 */
export function validateArgs(name, args) {
  const bad = (field) => statusObject(STATUS.INVALID_ARGUMENTS, { tool: name, field });
  const standing = STANDING_MODES.has(name);
  if (!isPlainObject(args)) return standing
    ? statusObject(STATUS.INVALID_ARGUMENTS, { tool: name, field: 'arguments', reason: 'type' })
    : bad('arguments');
  const a = args;
  // Every tool publishes additionalProperties: false, so an undeclared key is refused by name,
  // never ignored: a host's misspelled `inputs` once ran an action with no input at all.
  const declared = TOOLS.find((tool) => tool.name === name)?.inputSchema.properties;
  if (declared) {
    for (const key of Object.keys(a)) {
      if (!Object.hasOwn(declared, key)) {
        return statusObject(STATUS.INVALID_ARGUMENTS, { tool: name, field: key, reason: 'not_declared' });
      }
    }
  }
  if (declared?.label && Object.hasOwn(a, 'label')
    && (typeof a.label !== 'string' || !LABEL_RE.test(a.label))) {
    return standing
      ? statusObject(STATUS.INVALID_ARGUMENTS, { tool: name, field: 'label', reason: 'pattern' })
      : bad('label');
  }
  const optString = (k, re) => a[k] === undefined || (typeof a[k] === 'string' && (!re || re.test(a[k])));
  switch (name) {
    case 'execute_read':
    case 'execute_write':
    case 'execute_destructive':
      if (typeof a.action !== 'string' || !ACTION_RE.test(a.action)) return bad('action');
      if (a.input !== undefined && !isPlainObject(a.input)) return bad('input');
      if (a.confirm !== undefined && typeof a.confirm !== 'boolean') return bad('confirm');
      if (!optString('root', ROOT_RE)) return bad('root');
      if (!optString('playbook', PLAYBOOK_RE)) return bad('playbook');
      return null;
    case 'propose_standing_approval':
    case 'grant_standing_approval': {
      const invalid = (field, reason) => statusObject(STATUS.INVALID_ARGUMENTS, { tool: name, field, reason });
      if (!optString('root', ROOT_RE)) return invalid('root', 'pattern');
      if (!optString('playbook', PLAYBOOK_RE)) return invalid('playbook', 'pattern');
      if (!optString('module', MODULE_RE)) return invalid('module', 'pattern');
      if (a.confirmed !== undefined && typeof a.confirmed !== 'boolean') return invalid('confirmed', 'type');
      if (a.actions !== undefined) {
        if (!Array.isArray(a.actions)) return invalid('actions', 'type');
        if (a.actions.length < 1 || a.actions.length > 20) return invalid('actions', a.actions.length < 1 ? 'min' : 'max');
        if (a.actions.some((id) => typeof id !== 'string' || !ACTION_RE.test(id))) return invalid('actions', 'pattern');
      }
      if (a.days !== undefined && a.days !== null) {
        if (!Number.isInteger(a.days)) return invalid('days', 'type');
        if (a.days < 1 || a.days > 365) return invalid('days', a.days < 1 ? 'min' : 'max');
      }
      if (a.where !== undefined) {
        if (!isPlainObject(a.where)) return invalid('where', 'type');
        for (const [field, values] of Object.entries(a.where)) {
          const at = `where.${field}`;
          if (!Array.isArray(values)) return invalid(at, 'type');
          if (values.length < 1 || values.length > 20) return invalid(at, values.length < 1 ? 'min' : 'max');
          if (values.some((value) => typeof value !== 'string')) return invalid(at, 'type');
          if (values.some((value) => value.length < 1 || value.length > 120)) return invalid(at, 'length');
        }
      }
      return null;
    }
    case 'start_connect':
    case 'connect_status':
      if (typeof a.service !== 'string' || !NAME_RE.test(a.service)) return bad('service');
      if (typeof a.module !== 'string' || !NAME_RE.test(a.module)) return bad('module');
      return null;
    case 'disconnect':
      if (typeof a.service !== 'string' || !NAME_RE.test(a.service)) return bad('service');
      if (typeof a.module !== 'string' || !NAME_RE.test(a.module)) return bad('module');
      // The account id comes from the provider and is not ours to shape, so it is
      // checked for being a non-empty string and nothing more. It is never used to
      // build a path here; the adapter encodes it.
      if (a.provider_account_id !== undefined
        && (typeof a.provider_account_id !== 'string' || a.provider_account_id.length === 0)) return bad('provider_account_id');
      if (a.confirm !== undefined && typeof a.confirm !== 'boolean') return bad('confirm');
      return null;
    case 'search_actions':
      if (!optString('query')) return bad('query');
      if (!optString('service', NAME_RE)) return bad('service');
      return null;
    case 'describe_action':
      if (typeof a.action !== 'string' || !ACTION_RE.test(a.action)) return bad('action');
      return null;
    case 'revoke_standing_approval':
      if (a.id !== undefined && typeof a.id !== 'string') {
        return statusObject(STATUS.INVALID_ARGUMENTS, { tool: name, field: 'id', reason: 'type' });
      }
      return null;
    default:
      return null;
  }
}

export function listTools(gateway) {
  if (gateway.classifiers().length === 0) return TOOLS;
  return TOOLS.map((tool) => {
    if (tool.name !== 'search_actions') return tool;
    return {
      ...tool,
      description: `${tool.description} When external ranking runs, Wiser sends the query and candidate action IDs and descriptions to the classifier provider.`,
      annotations: { ...tool.annotations, openWorldHint: true },
    };
  });
}

export async function callTool(gateway, name, args = {}) {
  const invalid = validateArgs(name, args);
  if (invalid) return invalid;
  switch (name) {
    case 'execute_read':
    case 'execute_write':
    case 'execute_destructive':
      return gateway.execute(args, name);
    case 'start_connect':
      return gateway.startConnect(args);
    case 'connect_status':
      return gateway.connectStatus(args);
    case 'disconnect':
      return gateway.disconnect(args);
    case 'propose_standing_approval':
    case 'grant_standing_approval':
    case 'list_standing_approvals':
    case 'revoke_standing_approval':
      return gateway.standingApprovalsTool(STANDING_MODES.get(name), args, name);
    case 'list_connections':
      return gateway.listConnections();
    case 'search_actions':
      return gateway.searchActions(args);
    case 'describe_action':
      return gateway.describeAction(args.action ?? args.id);
    default: {
      const err = new Error(`unknown tool "${name}"`);
      err.unknownTool = true;
      throw err;
    }
  }
}
