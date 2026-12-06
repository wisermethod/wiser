import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { isIP } from 'node:net';
import { pathToFileURL } from 'node:url';
import { containsUnsafeCodePoint } from './disclosure.js';
import { OUTPUT_EXTENSIONS } from './file-output.js';
import { RESPONSE_HEADER_NAMES } from './response-headers.js';
import { isCanonicalMediaHost } from './media-download.js';

/**
 * The two vocabularies `gateway.js` also needs, for the one path that reads a store
 * row's own `privilege` and `provider` instead of a manifest. Exported rather than
 * restated: a second copy is how a list drifts, and this build has already paid for
 * that once with the non-ACTIVE grant states.
 */
export const AUTH_PROVIDERS = new Set(['catalog', 'local-file']);
const SCHEMES = new Set(['OAUTH2', 'API_KEY', 'BEARER', 'BASIC']);
export const PRIVILEGES = new Set(['read', 'write', 'admin']);
const RISKS = new Set(['low', 'medium', 'high', 'destructive']);
const ACTION_KINDS = new Set(['read', 'write', 'destructive']);
const STANDING_APPROVAL_KINDS = new Set(['change', 'delete', 'send', 'pay', 'publish', 'grant_access']);
const CONFIRMATIONS = new Set(['none', 'once', 'always']);
const PREFERS = new Set(['proxy', 'catalog', 'local_http', 'first_party_mcp']);
const FALLBACKS = new Set(['catalog', 'none']);

export function isActionKind(kind) {
  return ACTION_KINDS.has(kind);
}

/**
 * @param {string} file
 * @param {string} field
 * @param {string} message
 */
export function validationError(file, field, message) {
  const err = new Error(`${file} ${field}: ${message}`);
  err.file = file;
  err.field = field;
  return err;
}

/**
 * @param {unknown} value
 * @param {string} file
 * @param {string} field
 */
function requireObject(value, file, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw validationError(file, field, 'must be an object');
  }
}

/**
 * @param {object} auth
 * @param {string} file
 * @param {string} field
 */
function validateAuth(auth, file, field) {
  requireObject(auth, file, field);
  if (!AUTH_PROVIDERS.has(auth.provider)) {
    throw validationError(file, `${field}.provider`, 'must be "catalog" or "local-file"');
  }
  if (Object.hasOwn(auth, 'per_install')) {
    if (auth.per_install !== true || auth.provider !== 'catalog' || Object.hasOwn(auth, 'toolkit')) {
      throw validationError(file, `${field}.per_install`, 'must be true with provider "catalog" and no toolkit');
    }
  } else if (auth.provider === 'catalog') {
    if (typeof auth.toolkit !== 'string' || !auth.toolkit) {
      throw validationError(file, `${field}.toolkit`, 'is required when provider is "catalog"');
    }
  }
  if (auth.provider === 'local-file') {
    if (typeof auth.file !== 'string' || !auth.file) {
      throw validationError(file, `${field}.file`, 'is required when provider is "local-file"');
    }
  }
  if (!SCHEMES.has(auth.scheme)) {
    throw validationError(file, `${field}.scheme`, 'must be OAUTH2 | API_KEY | BEARER | BASIC');
  }
  if (!PRIVILEGES.has(auth.privilege)) {
    throw validationError(file, `${field}.privilege`, 'must be read | write | admin');
  }
}

/**
 * @param {object} action
 * @param {string} file
 * @param {string} field
 */
function validateAction(action, file, field) {
  requireObject(action, file, field);
  if (!RISKS.has(action.risk)) {
    throw validationError(file, `${field}.risk`, 'must be low | medium | high | destructive');
  }
  if (!isActionKind(action.kind)) {
    throw validationError(file, `${field}.kind`, 'must be read | write | destructive');
  }
  if (!CONFIRMATIONS.has(action.confirmation)) {
    throw validationError(file, `${field}.confirmation`, 'must be none | once | always');
  }
  requireObject(action.execution, file, `${field}.execution`);
  if (!PREFERS.has(action.execution.prefer)) {
    throw validationError(file, `${field}.execution.prefer`, 'must be proxy | catalog | local_http | first_party_mcp');
  }
  if (action.input !== undefined) {
    requireObject(action.input, file, `${field}.input`);
  }
  if (action.description !== undefined && typeof action.description !== 'string') {
    throw validationError(file, `${field}.description`, 'must be a string');
  }
  if (Object.hasOwn(action, 'key_fields')) {
    if (!Array.isArray(action.key_fields) || action.key_fields.some((name) =>
      typeof name !== 'string' || !action.input?.properties || Array.isArray(action.input.properties) ||
      typeof action.input.properties !== 'object' || !Object.hasOwn(action.input.properties, name))) {
      throw validationError(file, `${field}.key_fields`, 'must be an array of declared input property names');
    }
  }
  if (Object.hasOwn(action, 'standing_approval')) {
    const standing = action.standing_approval;
    const at = `${field}.standing_approval`;
    requireObject(standing, file, at);
    if (Object.keys(standing).some((key) => key !== 'kind' && key !== 'summary' && key !== 'caution')) {
      throw validationError(file, at, 'must contain only kind, summary and optional caution');
    }
    if (!STANDING_APPROVAL_KINDS.has(standing.kind)) {
      throw validationError(file, `${at}.kind`, 'must be change | delete | send | pay | publish | grant_access');
    }
    if (typeof standing.summary !== 'string' || standing.summary.length < 1 || standing.summary.length > 80 ||
        containsUnsafeCodePoint(standing.summary) || !/^\p{L}[\p{L}\p{N}]*(?:[ '\u2019-][\p{L}\p{N}]+)*$/u.test(standing.summary)) {
      throw validationError(file, `${at}.summary`, 'must be 1 to 80 characters of plain words completing "lets your assistant ..."');
    }
    if (Object.hasOwn(standing, 'caution') && (typeof standing.caution !== 'string' ||
        standing.caution.length < 1 || standing.caution.length > 240 || containsUnsafeCodePoint(standing.caution) ||
        !standing.caution.endsWith('.'))) {
      throw validationError(file, `${at}.caution`, 'must be 1 to 240 safe characters ending in a period');
    }
    if (!action.confirmation || action.confirmation === 'none') {
      throw validationError(file, at, 'requires a confirmation stop');
    }
  }
  if (Object.hasOwn(action, 'response_headers')) {
    const headers = action.response_headers;
    if (!Array.isArray(headers) || headers.length === 0 ||
        headers.some((name) => typeof name !== 'string' || !RESPONSE_HEADER_NAMES.includes(name)) ||
        new Set(headers).size !== headers.length) {
      throw validationError(file, `${field}.response_headers`, 'must list distinct lower-case names from the gateway response header set');
    }
  }
  if (Object.hasOwn(action, 'output_file')) {
    if (Object.hasOwn(action, 'response_headers')) {
      throw validationError(file, `${field}.output_file`, 'must not be combined with response_headers');
    }
    const output = action.output_file;
    const at = `${field}.output_file`;
    requireObject(output, file, at);
    if (Object.keys(output).some((key) => key !== 'media_types' && key !== 'max_bytes')) {
      throw validationError(file, at, 'must contain only media_types and max_bytes');
    }
    if (!Array.isArray(output.media_types) || output.media_types.length === 0 ||
        output.media_types.some((type) => typeof type !== 'string' || !Object.hasOwn(OUTPUT_EXTENSIONS, type)) ||
        new Set(output.media_types).size !== output.media_types.length) {
      throw validationError(file, `${at}.media_types`, 'must list distinct media types from the gateway output table');
    }
    if (!Number.isSafeInteger(output.max_bytes) || output.max_bytes <= 0) {
      throw validationError(file, `${at}.max_bytes`, 'must be a positive safe integer');
    }
  }
  if (Object.hasOwn(action, 'input_files')) {
    const inputFiles = action.input_files;
    const at = `${field}.input_files`;
    requireObject(inputFiles, file, at);
    if (Object.keys(inputFiles).some((key) => key !== 'field' && key !== 'max_bytes')) {
      throw validationError(file, at, 'must contain only field and max_bytes');
    }
    if (typeof inputFiles.field !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(inputFiles.field) ||
        /\s/.test(inputFiles.field)) {
      throw validationError(file, `${at}.field`, 'must be a top-level input property name of 1 to 64 ASCII characters');
    }
    if (!Number.isSafeInteger(inputFiles.max_bytes) || inputFiles.max_bytes <= 0) {
      throw validationError(file, `${at}.max_bytes`, 'must be a positive safe integer');
    }
    const input = action.input;
    if (input?.type !== 'object' || input.additionalProperties !== false) {
      throw validationError(file, at, 'requires input.type object and additionalProperties false');
    }
    requireObject(input.properties, file, `${field}.input.properties`);
    if (!Object.hasOwn(input.properties, inputFiles.field)) {
      throw validationError(file, `${at}.field`, 'must name a declared input property');
    }
    const target = input.properties[inputFiles.field];
    const targetAt = `${field}.input.properties.${inputFiles.field}`;
    requireObject(target, file, targetAt);
    requireObject(target.items, file, `${targetAt}.items`);
    if (target.type !== 'array' || target.items.type !== 'string') {
      throw validationError(file, targetAt, 'must be an array of string items');
    }
    for (const [schema, schemaAt, min, max] of [
      [target, targetAt, 'minItems', 'maxItems'],
      [target.items, `${targetAt}.items`, 'minLength', 'maxLength'],
    ]) {
      for (const bound of [min, max]) {
        if (!Number.isSafeInteger(schema[bound]) || schema[bound] <= 0) {
          throw validationError(file, `${schemaAt}.${bound}`, 'must be a positive safe integer');
        }
      }
      if (schema[min] > schema[max]) {
        throw validationError(file, schemaAt, `${min} must not exceed ${max}`);
      }
    }
    if (Object.hasOwn(target.items, 'pattern')) {
      if (typeof target.items.pattern !== 'string') {
        throw validationError(file, `${targetAt}.items.pattern`, 'must be a compilable regex string');
      }
      try { new RegExp(target.items.pattern); } catch {
        throw validationError(file, `${targetAt}.items.pattern`, 'must be a compilable regex string');
      }
    }
  }
  if (Object.hasOwn(action, 'proxy_body_max_bytes') &&
      (!Number.isSafeInteger(action.proxy_body_max_bytes) || action.proxy_body_max_bytes <= 0)) {
    throw validationError(file, `${field}.proxy_body_max_bytes`, 'must be a positive safe integer');
  }
  if (Object.hasOwn(action, 'download_media')) {
    const download = action.download_media;
    const at = `${field}.download_media`;
    requireObject(download, file, at);
    if (Object.keys(download).some((key) => key !== 'hosts')) {
      throw validationError(file, at, 'must contain only hosts');
    }
    if (!Array.isArray(download.hosts) || download.hosts.length === 0 ||
        download.hosts.some((host) => !isCanonicalMediaHost(host)) || new Set(download.hosts).size !== download.hosts.length) {
      throw validationError(file, `${at}.hosts`, 'must list distinct exact canonical DNS hostnames');
    }
    if (!Object.hasOwn(action, 'output_file')) {
      throw validationError(file, at, 'requires output_file on the same action');
    }
  }
}

/**
 * @param {string} dir
 * @param {object} manifest
 * @param {object} impl
 */
function validateImpl(dir, manifest, impl) {
  const file = join(dir, 'index.js');
  if (!impl || typeof impl !== 'object' || !impl.modules || typeof impl.modules !== 'object') {
    throw validationError(file, 'modules', 'must export modules');
  }
  for (const [modName, modDef] of Object.entries(manifest.modules)) {
    const implMod = impl.modules[modName];
    if (!implMod || typeof implMod !== 'object') {
      throw validationError(file, `modules.${modName}`, 'is missing');
    }
    for (const actName of Object.keys(modDef.actions)) {
      if (typeof implMod[actName] !== 'function') {
        throw validationError(file, `modules.${modName}.${actName}`, 'is missing');
      }
    }
    for (const actName of Object.keys(implMod)) {
      if (typeof implMod[actName] !== 'function') continue;
      if (!modDef.actions[actName]) {
        throw validationError(file, `modules.${modName}.${actName}`, 'is not declared in manifest.json');
      }
    }
  }
  for (const modName of Object.keys(impl.modules)) {
    if (!manifest.modules[modName]) {
      throw validationError(file, `modules.${modName}`, 'is not declared in manifest.json');
    }
  }
}

/**
 * Load and validate one connector directory.
 * @param {string} dir
 */
export async function loadConnector(dir) {
  const manifestPath = join(dir, 'manifest.json');
  if (!existsSync(manifestPath)) {
    throw validationError(manifestPath, 'manifest.json', 'is missing');
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch {
    throw validationError(manifestPath, 'manifest.json', 'is not valid JSON');
  }
  requireObject(manifest, manifestPath, 'manifest.json');
  const id = basename(dir);
  if (manifest.id !== id) {
    throw validationError(manifestPath, 'id', `must equal the directory name "${id}"`);
  }
  if (typeof manifest.service !== 'string' || !manifest.service) {
    throw validationError(manifestPath, 'service', 'is required');
  }
  requireObject(manifest.modules, manifestPath, 'modules');
  if (Object.keys(manifest.modules).length === 0) {
    throw validationError(manifestPath, 'modules', 'must declare at least one module');
  }
  for (const [modName, mod] of Object.entries(manifest.modules)) {
    const field = `modules.${modName}`;
    requireObject(mod, manifestPath, field);
    validateAuth(mod.auth, manifestPath, `${field}.auth`);
    requireObject(mod.actions, manifestPath, `${field}.actions`);
    if (Object.keys(mod.actions).length === 0) {
      throw validationError(manifestPath, `${field}.actions`, 'must declare at least one action');
    }
    for (const [actName, action] of Object.entries(mod.actions)) {
      validateAction(action, manifestPath, `${field}.actions.${actName}`);
    }
    if (mod.release_hosts !== undefined) {
      const hosts = mod.release_hosts;
      const validHost = (host) => typeof host === 'string'
        && host.length <= 253 && host.includes('.') && !isIP(host)
        && host.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
        // Reject numeric/legacy IP spellings that URL canonicalises to an IP.
        && (() => { try { return !isIP(new URL(`https://${host}`).hostname); } catch { return false; } })();
      if (!Array.isArray(hosts) || hosts.length < 1 || hosts.length > 8
        || new Set(hosts).size !== hosts.length || !hosts.every(validHost)) {
        throw validationError(manifestPath, `${field}.release_hosts`, 'must list 1 to 8 distinct lowercase DNS hostnames, without ports, wildcards or IP literals');
      }
    }
    if (mod.unwrap_token !== undefined && typeof mod.unwrap_token !== 'boolean') {
      throw validationError(manifestPath, `${field}.unwrap_token`, 'must be a boolean');
    }
    if (mod.unwrap_token === true) {
      const hosts = mod.auth.hosts;
      if (!Array.isArray(hosts) || hosts.length === 0 || hosts.some((h) => typeof h !== 'string' || !/^[a-z0-9.-]+$/i.test(h))) {
        throw validationError(manifestPath, `${field}.auth.hosts`, 'must list at least one hostname when unwrap_token is true');
      }
    }
    if (mod.fallback !== undefined && !FALLBACKS.has(mod.fallback)) {
      throw validationError(manifestPath, `${field}.fallback`, 'must be catalog | none');
    }
  }
  const indexPath = join(dir, 'index.js');
  if (!existsSync(indexPath)) {
    throw validationError(indexPath, 'index.js', 'is missing');
  }
  let impl;
  try {
    impl = await import(pathToFileURL(indexPath).href);
  } catch (err) {
    throw validationError(indexPath, 'index.js', `failed to load (${err instanceof Error ? err.message : 'import error'})`);
  }
  validateImpl(dir, manifest, impl);
  return {
    id: manifest.id,
    service: manifest.service,
    dir,
    manifest,
    impl,
  };
}

/**
 * Load every connector directory that contains manifest.json. Directories without a manifest are skipped.
 * @param {string[]} dirs
 */
export async function loadConnectors(dirs) {
  const seen = new Set();
  const out = [];
  for (const dir of dirs) {
    if (!dir || !existsSync(dir)) continue;
    let st;
    try { st = statSync(dir); } catch { continue; }
    if (!st.isDirectory()) continue;
    const real = resolve(dir);
    if (seen.has(real)) continue;
    seen.add(real);
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const child = join(dir, entry.name);
      if (!existsSync(join(child, 'manifest.json'))) continue;
      out.push(await loadConnector(child));
    }
  }
  const ids = new Map();
  for (const c of out) {
    if (ids.has(c.id)) {
      const previous = ids.get(c.id);
      throw validationError(join(c.dir, 'manifest.json'), 'id', 'duplicates "' + c.id + '" from ' + previous);
    }
    ids.set(c.id, c.dir);
  }
  return out;
}
