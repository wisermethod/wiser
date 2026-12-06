import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeSession } from '../../hooks/lib/binding.mjs';

import { createAudit } from '../src/audit.js';
import { ConnectionGateway } from '../src/gateway.js';
import { loadConnectors } from '../src/manifest.js';
import { loadPolicy } from '../src/policy.js';
import { JsonFileStore } from '../src/store.js';
import { pickResponseHeaders } from '../src/response-headers.js';
import { STATUS, statusSignal } from '../src/errors.js';

// Independent invented proxy envelope for fake transport and agreement probes.
// It deliberately does not borrow an adapter's implementation as wire proof.
export function measureFakeProxyBody({ providerAccountId, endpoint, method, body, binary_body, parameters }) {
  try {
    const envelope = { connected_account_id: providerAccountId, endpoint, method: method || 'GET' };
    if (body !== undefined) envelope.body = body;
    if (binary_body !== undefined) envelope.binary_body = binary_body;
    if (Array.isArray(parameters) && parameters.length) envelope.parameters = parameters;
    return Buffer.byteLength(JSON.stringify(envelope), 'utf8');
  } catch {
    throw statusSignal(STATUS.NEEDS_PROVIDER_CAPABILITY);
  }
}

const DEFAULT_POLICY = fileURLToPath(new URL('../policy.default.json', import.meta.url));
const DEFAULT_CONNECTORS = fileURLToPath(new URL('../../connectors', import.meta.url));

const DEFAULT_SLUGS = {
  'google.search-console.query': 'FAKE_GOOGLE_SEARCH_CONSOLE_QUERY',
  'google.search-console.sites': 'FAKE_GOOGLE_SEARCH_CONSOLE_SITES',
  'google.search-console.sitemaps': 'FAKE_GOOGLE_SEARCH_CONSOLE_SITEMAPS',
  'google.search-console.inspect': 'FAKE_GOOGLE_SEARCH_CONSOLE_INSPECT',
  'google.search-console.get_sitemap': 'FAKE_GOOGLE_SEARCH_CONSOLE_GET_SITEMAP',
  'bing.webmaster.list_sites': 'FAKE_BING_WEBMASTER_LIST_SITES',
  'bing.webmaster.search_performance': 'FAKE_BING_WEBMASTER_SEARCH_PERFORMANCE',
  'bing.webmaster.query_performance': 'FAKE_BING_WEBMASTER_QUERY_PERFORMANCE',
  'bing.webmaster.page_performance': 'FAKE_BING_WEBMASTER_PAGE_PERFORMANCE',
  'bing.webmaster.crawl_diagnostics': 'FAKE_BING_WEBMASTER_CRAWL_DIAGNOSTICS',
  'bing.webmaster.inspect_url': 'FAKE_BING_WEBMASTER_INSPECT_URL',
  'bing.webmaster.feeds': 'FAKE_BING_WEBMASTER_GET_FEEDS',
  'bing.webmaster.inbound_links': 'FAKE_BING_WEBMASTER_INBOUND_LINKS',
  'bing.webmaster.research_keywords': 'FAKE_BING_WEBMASTER_RESEARCH_KEYWORDS',
  'google.analytics.run_report': 'FAKE_GA_RUN_REPORT',
  'google.analytics.list_account_summaries': 'FAKE_GA_LIST_ACCOUNT_SUMMARIES',
  'google.analytics.get_property': 'FAKE_GA_GET_PROPERTY',
  'google.drive.find_file': 'FAKE_GOOGLE_DRIVE_FIND_FILE',
  'google.drive.get_file': 'FAKE_GOOGLE_DRIVE_GET_FILE',
  'google.calendar.list_events': 'FAKE_GOOGLE_CALENDAR_LIST_EVENTS',
  'google.calendar.get_event': 'FAKE_GOOGLE_CALENDAR_GET_EVENT',
  'google.gmail.list_messages': 'FAKE_GMAIL_LIST_MESSAGES',
  'google.gmail.get_message': 'FAKE_GMAIL_GET_MESSAGE',
  'google.sheets.search': 'FAKE_SHEETS_SEARCH',
  'google.sheets.get_values': 'FAKE_SHEETS_GET_VALUES',
  'google.docs.search': 'FAKE_DOCS_SEARCH',
  'google.docs.get': 'FAKE_DOCS_GET',
  'google.slides.get': 'FAKE_SLIDES_GET',
  'google.slides.get_page': 'FAKE_SLIDES_GET_PAGE',
  'clarity.analytics.export': 'FAKE_CLARITY_ANALYTICS_EXPORT',
  'replicate.models.list_collections': 'FAKE_REPLICATE_MODELS_LIST_COLLECTIONS',
  'replicate.models.create_prediction': 'FAKE_REPLICATE_MODELS_CREATE_PREDICTION',
  'replicate.models.get_prediction': 'FAKE_REPLICATE_MODELS_GET_PREDICTION',
  'google-vision.images.detect_faces': 'FAKE_GOOGLE_VISION_IMAGES_DETECT_FACES',
  'vercel.projects.list': 'FAKE_VERCEL_PROJECTS_LIST',
  'vercel.projects.get': 'FAKE_VERCEL_PROJECTS_GET',
  'vercel.deployments.list': 'FAKE_VERCEL_DEPLOYMENTS_LIST',
  'vercel.deployments.create': 'FAKE_VERCEL_DEPLOYMENTS_CREATE',

  'github.repos.get': 'FAKE_REPOS_GET',
  'github.repos.list_for_user': 'FAKE_REPOS_LIST',
  'github.issues.list': 'FAKE_ISSUES_LIST',
  'github.issues.create': 'FAKE_ISSUES_CREATE',
  'github.users.me': 'FAKE_USERS_ME',
  'cloudflare.dns.list_records': 'FAKE_DNS_LIST',
  'cloudflare.dns.get_record': 'FAKE_DNS_GET',
  'cloudflare.dns.create_record': 'FAKE_DNS_CREATE',
  'cloudflare.dns.update_record': 'FAKE_DNS_UPDATE',
  'cloudflare.dns.delete_record': 'FAKE_DNS_DELETE',
  'cloudflare.zones.delete': 'FAKE_ZONE_DELETE',
  'cloudflare.rulesets.create': 'FAKE_RULESET_CREATE',
  'cloudflare.rulesets.get': 'FAKE_RULESET_GET',
  'cloudflare.rulesets.delete': 'FAKE_RULESET_DELETE',
  'cloudflare.rulesets.add_rule': 'FAKE_RULESET_ADD',
  'cloudflare.rulesets.remove_rule': 'FAKE_RULESET_REMOVE',
  'fake.echo.run': 'FAKE_ECHO',
  'example.items.get': 'FAKE_ITEM_GET',
  'zoho.crm.get': 'FAKE_ZOHO_CRM_GET',
  'zoho.crm.search': 'FAKE_ZOHO_CRM_SEARCH',
  'zoho.crm.create': 'FAKE_ZOHO_CRM_CREATE',
  'hubspot.crm.get_contact': 'FAKE_HUBSPOT_CRM_GET_CONTACT',
  'hubspot.crm.search_contacts': 'FAKE_HUBSPOT_CRM_SEARCH_CONTACTS',
  'notion.pages.search': 'FAKE_NOTION_PAGES_SEARCH',
  'notion.pages.get': 'FAKE_NOTION_PAGES_GET',
  'stripe.billing.list_customers': 'FAKE_STRIPE_BILLING_LIST_CUSTOMERS',
  'stripe.billing.get_customer': 'FAKE_STRIPE_BILLING_GET_CUSTOMER',
  'stripe.billing.list_charges': 'FAKE_STRIPE_BILLING_LIST_CHARGES',
  'stripe.billing.get_charge': 'FAKE_STRIPE_BILLING_GET_CHARGE',
  'figma.files.get': 'FAKE_FIGMA_FILES_GET',
  'figma.files.list': 'FAKE_FIGMA_FILES_LIST',
  'zoom.meetings.list': 'FAKE_ZOOM_MEETINGS_LIST',
  'zoom.meetings.get': 'FAKE_ZOOM_MEETINGS_GET',
  'monday.boards.list': 'FAKE_M1_BOARD_LIST',
  'monday.boards.list_items': 'FAKE_M1_BOARD_ITEMS',
  'linkedin.profile.me': 'FAKE_LINKEDIN_PROFILE_ME',
  'linkedin.profile.get_post': 'FAKE_LINKEDIN_PROFILE_GET_POST',
  'huggingface.hub.get_model': 'FAKE_HUGGINGFACE_HUB_GET_MODEL',
  'huggingface.hub.list_datasets': 'FAKE_HUGGINGFACE_HUB_LIST_DATASETS',
  'supabase.projects.list': 'FAKE_SUPABASE_PROJECTS_LIST',
  'supabase.projects.get': 'FAKE_SUPABASE_PROJECTS_GET',
  'microsoft.outlook.list_messages': 'FAKE_M1_MAIL_LIST',
  'microsoft.outlook.get_message': 'FAKE_M1_MAIL_GET',
  'microsoft.calendar.list_events': 'FAKE_M1_MS_CALENDAR_LIST_EVENTS',
  'microsoft.calendar.get_event': 'FAKE_M1_MS_CALENDAR_GET_EVENT',
  'microsoft.onedrive.find': 'FAKE_M1_MS_ONEDRIVE_FIND',
  'microsoft.onedrive.get': 'FAKE_M1_MS_ONEDRIVE_GET',
  'microsoft.sharepoint.list': 'FAKE_FAMILY_MICROSOFT_SHAREPOINT_LIST',
  'microsoft.sharepoint.get': 'FAKE_FAMILY_MICROSOFT_SHAREPOINT_GET',
  'microsoft.excel.search': 'FAKE_M1_MS_EXCEL_SEARCH',
  'microsoft.excel.get_values': 'FAKE_M1_MS_EXCEL_GET_VALUES',
  'microsoft.teams.list': 'FAKE_FAMILY_MICROSOFT_TEAMS_LIST',
  'microsoft.teams.get': 'FAKE_FAMILY_MICROSOFT_TEAMS_GET',
  'zoho.mail.list': 'FAKE_M1_ZF_MAIL_LIST',
  'zoho.mail.get': 'FAKE_M1_ZF_MAIL_GET',
  'zoho.books.list': 'FAKE_FAMILY_ZOHO_BOOKS_LIST',
  'zoho.books.get': 'FAKE_FAMILY_ZOHO_BOOKS_GET',
  'zoho.desk.list': 'FAKE_FAMILY_ZOHO_DESK_LIST',
  'zoho.desk.get': 'FAKE_FAMILY_ZOHO_DESK_GET',
  'zoho.inventory.list': 'FAKE_FAMILY_ZOHO_INVENTORY_LIST',
  'zoho.inventory.get': 'FAKE_FAMILY_ZOHO_INVENTORY_GET',
  'zoho.invoice.list': 'FAKE_M1_ZF_INVOICE_LIST',
  'zoho.invoice.get': 'FAKE_M1_ZF_INVOICE_GET',
  'zoho.bigin.list': 'FAKE_FAMILY_ZOHO_BIGIN_LIST',
  'zoho.bigin.get': 'FAKE_M1_ZF_BIGIN_GET',
};

const DEFAULT_RESULTS = {
  FAKE_GOOGLE_SEARCH_CONSOLE_QUERY: {"rows": [{"keys": ["example"], "clicks": 1, "impressions": 2}]},
  FAKE_GOOGLE_SEARCH_CONSOLE_SITES: {"siteEntry": [{"siteUrl": "https://example.com/", "permissionLevel": "siteOwner"}]},
  FAKE_GOOGLE_SEARCH_CONSOLE_SITEMAPS: {"sitemap": []},
  FAKE_GOOGLE_SEARCH_CONSOLE_INSPECT: {"inspectionResult": {"indexStatusResult": {"verdict": "PASS", "coverageState": "Submitted and indexed"}, "inspectionResultLink": "https://example.com/inspect"}},
  FAKE_GOOGLE_SEARCH_CONSOLE_GET_SITEMAP: {"path": "https://example.com/sitemap.xml", "lastSubmitted": "2026-09-01", "isPending": false, "type": "sitemap"},
  // Shape observed live 2026-09-19: the catalog layer wraps the vendor's list
  // and lowercases its fields, and the vendor ships ownership-verification
  // secrets beside each site. Both are present here so the connector's
  // stripping is proved against what the service actually returns.
  FAKE_BING_WEBMASTER_LIST_SITES: {
    sites: [{
      authentication_code: 'FAKE0000AUTHCODE0000',
      dns_verification_code: 'fake0000dnscode0000.example.com',
      is_verified: true,
      url: 'https://example.com/',
    }],
    skipped_site_count: 0,
  },
  FAKE_BING_WEBMASTER_SEARCH_PERFORMANCE: [{ Date: '2026-09-01', Impressions: 10, Clicks: 2 }],
  FAKE_BING_WEBMASTER_QUERY_PERFORMANCE: [{ Date: '2026-09-01', Impressions: 5, Clicks: 1, Query: 'example' }],
  FAKE_BING_WEBMASTER_PAGE_PERFORMANCE: { PageUrl: 'https://example.com/page', Clicks: 3, Impressions: 12 },
  FAKE_BING_WEBMASTER_CRAWL_DIAGNOSTICS: [{ IssueType: 'BlockedByRobotsTxt', Urls: 1 }],
  FAKE_BING_WEBMASTER_INSPECT_URL: { Url: 'https://example.com/page', IndexStatus: 'Indexed' },
  FAKE_BING_WEBMASTER_GET_FEEDS: [{ Url: 'https://example.com/sitemap.xml', Status: 'Success' }],
  FAKE_BING_WEBMASTER_INBOUND_LINKS: [{ SourceUrl: 'https://referrer.example/', AnchorText: 'example' }],
  FAKE_BING_WEBMASTER_RESEARCH_KEYWORDS: [{ Query: 'example', Impressions: 100, BroadImpressions: 200 }],
  FAKE_GA_RUN_REPORT: {"rows": [{"metricValues": [{"value": "1"}]}]},
  FAKE_GA_LIST_ACCOUNT_SUMMARIES: {"accountSummaries": []},
  FAKE_GA_GET_PROPERTY: {"name": "properties/1", "displayName": "Example"},
  FAKE_GOOGLE_DRIVE_FIND_FILE: {"files": [{"id": "file-example", "name": "Example", "mimeType": "text/plain", "webViewLink": "https://example.com/file", "display_url": "https://example.com/file"}], "nextPageToken": "token-example", "incompleteSearch": false, "kind": "drive#fileList"},
  FAKE_GOOGLE_DRIVE_GET_FILE: {"display_url": "https://example.com/file", "id": "file-example", "kind": "drive#file", "link_label": "Open", "mimeType": "text/plain", "name": "Example"},
  FAKE_GOOGLE_CALENDAR_LIST_EVENTS: {"items": [{"id": "event-example", "summary": "Example", "status": "confirmed", "htmlLink": "https://example.com/event", "display_url": "https://example.com/event", "start": {"dateTime": "2026-09-08T12:00:00Z"}, "end": {"dateTime": "2026-09-08T13:00:00Z"}}], "nextPageToken": "token-example", "kind": "calendar#events", "accessRole": "owner", "timeZone": "UTC"},
  FAKE_GOOGLE_CALENDAR_GET_EVENT: {"id": "event-example", "summary": "Example", "status": "confirmed", "kind": "calendar#event", "htmlLink": "https://example.com/event", "display_url": "https://example.com/event", "start": {"dateTime": "2026-09-08T12:00:00Z"}, "end": {"dateTime": "2026-09-08T13:00:00Z"}},
  FAKE_GMAIL_LIST_MESSAGES: {"messages": [{"id": "msg-example", "threadId": "thread-example"}], "nextPageToken": "token-example"},
  FAKE_GMAIL_GET_MESSAGE: {"id": "msg-example", "threadId": "thread-example", "labelIds": ["INBOX"]},
  FAKE_SHEETS_SEARCH: {"spreadsheets": [{"id": "sheet-example", "name": "Example"}]},
  FAKE_SHEETS_GET_VALUES: {"valueRanges": [{"range": "Sheet1!A1:B1", "values": [["Example"]]}]},
  FAKE_DOCS_SEARCH: {"documents": [{"id": "doc-example", "name": "Example"}]},
  FAKE_DOCS_GET: {"documentId": "doc-example", "title": "Example"},
  FAKE_SLIDES_GET: {"presentationId": "slides-example", "title": "Example"},
  FAKE_SLIDES_GET_PAGE: {"objectId": "page-example", "pageType": "SLIDE"},
  FAKE_CLARITY_ANALYTICS_EXPORT: {"metrics": [{"metricName": "SessionsCount", "information": [{"sessionsCount": "1"}]}]},
  FAKE_REPLICATE_MODELS_LIST_COLLECTIONS: {"results": [{"name": "Example", "slug": "example"}]},
  FAKE_REPLICATE_MODELS_CREATE_PREDICTION: {"id": "prediction-example", "status": "starting"},
  FAKE_REPLICATE_MODELS_GET_PREDICTION: {"id": "prediction-example", "status": "succeeded", "output": ["https://example.com/output.png"]},
  FAKE_GOOGLE_VISION_IMAGES_DETECT_FACES: {"responses": [{"faceAnnotations": [{"detectionConfidence": 0.98, "landmarks": [{"type": "LEFT_EYE", "position": {"x": 10, "y": 20}}, {"type": "RIGHT_EYE", "position": {"x": 30, "y": 20}}]}]}]},
  FAKE_VERCEL_PROJECTS_LIST: {"projects": [{"id": "project-example", "name": "Example"}]},
  FAKE_VERCEL_PROJECTS_GET: {"id": "project-example", "name": "Example"},
  FAKE_VERCEL_DEPLOYMENTS_LIST: {"deployments": [{"uid": "deployment-example", "name": "Example"}]},
  FAKE_VERCEL_DEPLOYMENTS_CREATE: {"id": "deployment-example", "readyState": "QUEUED"},

  FAKE_REPOS_GET: {
    id: 1,
    name: 'example-repo',
    owner: { login: 'example-org' },
    html_url: 'https://example.com/example-org/example-repo',
  },
  FAKE_REPOS_LIST: { repositories: [{ id: 1, name: 'example-repo', full_name: 'example-org/example-repo', owner: { login: 'example-org' }, private: false }] },
  FAKE_ISSUES_LIST: { issues: [{ number: 1, title: 'Example' }] },
  FAKE_ISSUES_CREATE: { id: 2, number: 1, title: 'Example', html_url: 'https://example.com/example-org/example-repo/issues/1' },
  FAKE_USERS_ME: { login: 'example-org' },
  FAKE_DNS_LIST: { result: [] },
  FAKE_DNS_GET: { result: { id: 'rec-1', name: 'www.example.com', type: 'A' } },
  FAKE_DNS_CREATE: { result: { id: 'rec-1' } },
  FAKE_DNS_UPDATE: { success: true, result: { id: 'rec-1', ttl: 300 }, errors: [], messages: [] },
  FAKE_DNS_DELETE: { success: true, result: { id: 'rec-1' }, errors: [], messages: [] },
  FAKE_ZONE_DELETE: { result: { id: 'zone-example' } },
  FAKE_RULESET_CREATE: { result: { id: 'rs-1' } },
  FAKE_RULESET_GET: { result: { id: 'rs-1' } },
  FAKE_RULESET_DELETE: { result: { id: 'rs-1' } },
  FAKE_RULESET_ADD: { result: { id: 'rule-1' } },
  FAKE_RULESET_REMOVE: { result: { id: 'rule-1' } },
  FAKE_ECHO: { ok: true, echoed: true },
  FAKE_ITEM_GET: { id: 'item-1', name: 'example' },
  FAKE_ZOHO_CRM_GET: {"data": [{"id": "lead-example"}]},
  FAKE_ZOHO_CRM_SEARCH: {"data": [{"id": "lead-example"}]},
  FAKE_ZOHO_CRM_CREATE: {"data": [{"id": "lead-example", "status": "success"}]},
  FAKE_HUBSPOT_CRM_GET_CONTACT: {"id": "contact-example"},
  FAKE_HUBSPOT_CRM_SEARCH_CONTACTS: {"results": [{"id": "contact-example"}]},
  FAKE_NOTION_PAGES_SEARCH: {"results": [{"id": "page-example"}]},
  FAKE_NOTION_PAGES_GET: {"id": "page-example"},
  FAKE_STRIPE_BILLING_LIST_CUSTOMERS: {"data": [{"id": "cus_example"}]},
  FAKE_STRIPE_BILLING_GET_CUSTOMER: {"id": "cus_example"},
  FAKE_STRIPE_BILLING_LIST_CHARGES: {"data": [{"id": "ch_example"}]},
  FAKE_STRIPE_BILLING_GET_CHARGE: {"id": "ch_example"},
  FAKE_FIGMA_FILES_GET: {"name": "Example"},
  FAKE_FIGMA_FILES_LIST: {"files": [{"key": "file-example", "name": "Example"}]},
  FAKE_ZOOM_MEETINGS_LIST: {"meetings": [{"id": "meeting-example"}]},
  FAKE_ZOOM_MEETINGS_GET: {"id": "meeting-example"},
  FAKE_M1_BOARD_LIST: {"boards": [{"id": "board-example", "name": "Example"}]},
  FAKE_M1_BOARD_ITEMS: {"items": [{"id": "item-example", "name": "Example"}]},
  FAKE_LINKEDIN_PROFILE_ME: {"id": "person-example"},
  FAKE_LINKEDIN_PROFILE_GET_POST: {"id": "post-example"},
  FAKE_HUGGINGFACE_HUB_GET_MODEL: {"id": "example/example-model"},
  FAKE_HUGGINGFACE_HUB_LIST_DATASETS: {"datasets": [{"id": "example/example-dataset"}]},
  FAKE_SUPABASE_PROJECTS_LIST: {"projects": [{"id": "project-example", "name": "Example"}]},
  FAKE_SUPABASE_PROJECTS_GET: {"id": "project-example", "name": "Example"},
  FAKE_M1_MAIL_LIST: {"value": [{"id": "msg-example"}]},
  FAKE_M1_MAIL_GET: {"id": "msg-example"},
  FAKE_M1_MS_CALENDAR_LIST_EVENTS: {"value": [{"id": "event-example"}]},
  FAKE_M1_MS_CALENDAR_GET_EVENT: {"id": "event-example"},
  FAKE_M1_MS_ONEDRIVE_FIND: {"value": [{"id": "item-example", "name": "Example"}]},
  FAKE_M1_MS_ONEDRIVE_GET: {"id": "item-example", "name": "Example"},
  FAKE_FAMILY_MICROSOFT_SHAREPOINT_LIST: {"value": [{"id": "list-example"}]},
  FAKE_FAMILY_MICROSOFT_SHAREPOINT_GET: {"id": "list-example"},
  FAKE_M1_MS_EXCEL_SEARCH: {"value": [{"id": "file-example", "name": "Example.xlsx"}]},
  FAKE_M1_MS_EXCEL_GET_VALUES: {"id": "range-example", "values": [["Example"]]},
  FAKE_FAMILY_MICROSOFT_TEAMS_LIST: {"value": [{"id": "team-example"}]},
  FAKE_FAMILY_MICROSOFT_TEAMS_GET: {"id": "team-example"},
  FAKE_M1_ZF_MAIL_LIST: {"data": [{"id": "message-example"}]},
  FAKE_M1_ZF_MAIL_GET: {"data": {"id": "message-example"}},
  FAKE_FAMILY_ZOHO_BOOKS_LIST: {"data": [{"id": "invoice-example"}]},
  FAKE_FAMILY_ZOHO_BOOKS_GET: {"data": {"id": "invoice-example"}},
  FAKE_FAMILY_ZOHO_DESK_LIST: {"data": [{"id": "ticket-example"}]},
  FAKE_FAMILY_ZOHO_DESK_GET: {"data": {"id": "ticket-example"}},
  FAKE_FAMILY_ZOHO_INVENTORY_LIST: {"data": [{"id": "contact-example"}]},
  FAKE_FAMILY_ZOHO_INVENTORY_GET: {"data": {"id": "contact-example"}},
  FAKE_M1_ZF_INVOICE_LIST: {"data": [{"id": "invoice-example"}]},
  FAKE_M1_ZF_INVOICE_GET: {"data": {"id": "invoice-example"}},
  FAKE_FAMILY_ZOHO_BIGIN_LIST: {"data": [{"id": "contact-example"}]},
  FAKE_M1_ZF_BIGIN_GET: {"data": {"id": "contact-example"}},
};

/**
 * In-memory AuthProvider and CatalogProvider. Connections toggled by test code.
 * proxy and execute return canned results keyed by endpoint or FAKE_ slug.
 */
export function createFakeProviders({ proxyRules: suppliedRules = [] } = {}) {
  /** @type {Map<string, string>} */
  const accounts = new Map();
  /** @type {object|null|((args: object) => object)} */
  let revokeOutcome = null;
  const slugs = { ...DEFAULT_SLUGS };
  const executeResults = { ...DEFAULT_RESULTS };
  const proxyRules = [
    ...suppliedRules,
    {
      match: (endpoint, method) => method === 'GET' && typeof endpoint === 'string' && endpoint.startsWith('https://api.search.tinyfish.ai?'),
      result: { status: 200, data: { query: 'example', results: [{ position: 1, site_name: 'Example', title: 'Example', snippet: 'Example content', url: 'https://example.com/' }], total_results: 1, page: 0 }, headers: {} },
    },
    {
      match: (endpoint, method) => method === 'POST' && endpoint === 'https://api.fetch.tinyfish.ai',
      result: { status: 200, data: { results: [{ url: 'https://example.com/', content: 'Example content' }], errors: [] }, headers: {} },
    },
    {
      match: (endpoint, method) => method === 'GET' && typeof endpoint === 'string' && endpoint.startsWith('/api/rest/v4/search/'),
      result: { status: 200, data: { count: 1, next: null, previous: null, results: [{ id: 1, cluster_id: 1, docket_id: 1 }] }, headers: {} },
    },
    {
      match: (endpoint, method) => method === 'GET' && typeof endpoint === 'string' && endpoint.split('?')[0] === '/dataforseo_labs/locations_and_languages',
      result: {
        status: 200,
        data: {
          version: '0.1.20260919',
          status_code: 20000,
          status_message: 'Ok.',
          time: '0.01 sec.',
          cost: 0,
          tasks_count: 1,
          tasks_error: 0,
          tasks: [{
            id: 'example-locations',
            status_code: 20000,
            status_message: 'Ok.',
            time: '0.01 sec.',
            cost: 0,
            result_count: 2,
            result: [
              { location_code: 2840, location_name: 'United States', country_iso_code: 'US', language_code: 'en' },
              { location_code: 2826, location_name: 'United Kingdom', country_iso_code: 'GB', language_code: 'en' },
            ],
          }],
        },
        headers: {},
      },
    },
    {
      match: (endpoint, method) => method === 'POST' && typeof endpoint === 'string'
        && ['/serp/', '/dataforseo_labs/', '/keywords_data/', '/backlinks/'].some((p) => endpoint.startsWith(p)),
      result: {
        status: 200,
        data: {
          version: '0.1.20260919',
          status_code: 20000,
          status_message: 'Ok.',
          time: '0.12 sec.',
          cost: 0.012,
          tasks_count: 1,
          tasks_error: 0,
          tasks: [{
            id: 'example-task',
            status_code: 20000,
            status_message: 'Ok.',
            time: '0.10 sec.',
            cost: 0.012,
            result_count: 1,
            result: [{ items: [{ keyword: 'example', rank_group: 1 }] }],
          }],
        },
        headers: {},
      },
    },
    {
      match: (endpoint, method) => method === 'GET' && /^\/api\/rest\/v4\/(dockets|clusters)\/[0-9]+\/$/.test(endpoint),
      result: { status: 200, data: { id: 1 }, headers: {} },
    },
    {
      match: (endpoint, method) => method === 'GET' && endpoint === '/api/rest/v4/courts/',
      result: { status: 200, data: { count: 1, next: null, previous: null, results: [{ id: 'example' }] }, headers: {} },
    },
    {
      match: (endpoint) => typeof endpoint === 'string' && endpoint.includes('/dns_records/export'),
      result: { status: 200, data: ';; BIND dump for example.com\n', headers: {} },
    },
    {
      match: (endpoint) => typeof endpoint === 'string' && /\/dns_records\/[^/]+$/.test(endpoint) && !/\/(export|import|batch)(\?|$)/.test(endpoint),
      result: { status: 200, data: { success: true, result: { id: 'rec-1', name: 'www.example.com', type: 'A', content: '192.0.2.1', ttl: 300 }, errors: [], messages: [] }, headers: {} },
    },
    {
      match: (endpoint, method) => method === 'POST' && typeof endpoint === 'string' && endpoint.split('?')[0].endsWith('/dns_records'),
      result: { status: 200, data: { success: true, result: { id: 'rec-1', name: 'example.com', type: 'TXT', content: 'example', ttl: 300 }, errors: [], messages: [] }, headers: {} },
    },
    {
      match: (endpoint) => typeof endpoint === 'string' && endpoint.split('?')[0].endsWith('/dns_records'),
      result: { status: 200, data: { success: true, result: [{ id: 'rec-1', name: 'www.example.com', type: 'A' }], result_info: { count: 1, total_count: 1 } }, headers: {} },
    },
    {
      match: (endpoint) => typeof endpoint === 'string' && endpoint.includes('/pages/projects'),
      result: { status: 200, data: { success: true, result: [{ name: 'example-site' }] }, headers: {} },
    },
    {
      match: (endpoint) => endpoint === '/accounts' || (typeof endpoint === 'string' && endpoint.startsWith('/accounts')),
      result: { status: 200, data: { success: true, result: [{ id: 'acct-1', name: 'Example' }] }, headers: {} },
    },
    {
      match: (endpoint) => typeof endpoint === 'string' && /^\/zones(\/|\?|$)/.test(endpoint) && !endpoint.includes('dns_records'),
      result: { status: 200, data: { success: true, result: [{ id: 'zone-example', name: 'example.com' }] }, headers: {} },
    },
    {
      match: (endpoint) => typeof endpoint === 'string' && endpoint.includes('/dns_records/batch'),
      result: { status: 200, data: { success: true, result: { batch: true }, errors: [], messages: [] }, headers: {} },
    },
    {
      match: (endpoint) => typeof endpoint === 'string' && endpoint.includes('/dns_records/import'),
      result: { status: 200, data: { success: true, result: { recs_added: 1 }, errors: [], messages: [] }, headers: {} },
    },
    {
      match: (endpoint) => typeof endpoint === 'string' && endpoint.startsWith('/items/'),
      result: { status: 200, data: { ok: true }, headers: {} },
    },
  ];
  let nextId = 1;

  const auth = {
    name: 'fake',
    isConfigured() {
      return true;
    },
    setupText() {
      return 'Write WISER_AUTH_PROVIDER_KEY=... to the credential file and pass --env <abs file>.';
    },
    async initiate() {
      const id = `fake-acct-${nextId}`;
      nextId += 1;
      accounts.set(id, 'INITIATED');
      return { kind: 'link', url: 'https://example.com/connect', providerAccountId: id };
    },
    async status({ providerAccountId }) {
      // Present-but-not-ACTIVE and not-present are different answers. This returned
      // `... || 'INACTIVE'` until 2026-09-20, conflating them exactly as the composio
      // adapter did, so a fake-only proof of the teardown would have concealed the
      // defect it was proving. Witness 12.
      if (!accounts.has(providerAccountId)) return 'ABSENT';
      return accounts.get(providerAccountId);
    },
    measureProxyBody: measureFakeProxyBody,
    async proxy(request, { proxyBodyMaxBytes } = {}) {
      if (request.binary_body !== undefined) {
        const binary = request.binary_body;
        assert.ok(binary && typeof binary === 'object' && !Array.isArray(binary)
          && Object.keys(binary).length === 2
          && Object.hasOwn(binary, 'base64') && typeof binary.base64 === 'string'
          && Object.hasOwn(binary, 'content_type') && typeof binary.content_type === 'string',
          'binary_body must be { base64: string, content_type: string }');
      }
      if (proxyBodyMaxBytes !== undefined) {
        if (!Number.isSafeInteger(proxyBodyMaxBytes) || proxyBodyMaxBytes <= 0) {
          throw statusSignal(STATUS.NEEDS_PROVIDER_CAPABILITY);
        }
        if (measureFakeProxyBody(request) > proxyBodyMaxBytes) {
          throw statusSignal(STATUS.VENDOR_ERROR, { reason: 'proxy_body_too_large' });
        }
      }
      const { endpoint, method, response_headers } = request;
      let result = { status: 200, data: {} };
      for (const rule of proxyRules) {
        if (rule.match(endpoint, method)) {
          result = typeof rule.result === 'function' ? await rule.result({ endpoint, method }) : rule.result;
          break;
        }
      }
      const { headers, ...answer } = result;
      if (!result.error && result.status < 400 && Array.isArray(response_headers) && response_headers.length > 0) {
        answer.headers = pickResponseHeaders(headers, response_headers);
      }
      return answer;
    },
    async unwrap() {
      return { supported: false };
    },
    async revoke({ providerAccountId }) {
      const existed = accounts.has(providerAccountId);
      const outcome = revokeOutcome
        ? (typeof revokeOutcome === 'function' ? revokeOutcome({ providerAccountId, existed }) : revokeOutcome)
        : {
          supported: true,
          steps: [
            { step: 'revoke', status: existed ? 200 : 404, ok: existed },
            { step: 'delete', status: existed ? 200 : 404, ok: existed },
          ],
          // The same envelope the composio adapter returns when the final step fails,
          // per providers/AGENTS.md. Without it a caller could handle the fake's
          // refusal and still not handle the real adapter's.
          ...(existed ? {} : {
            status: 404,
            error: { code: 'vendor_error', endpoint: `/connected_accounts/${providerAccountId}`, method: 'DELETE' },
          }),
        };
      // The account goes only when a delete step says it went. This deleted it first
      // and applied the outcome afterwards until 2026-09-20, so a configured refusal
      // still left the account absent and a teardown test could have approved a local
      // removal after a revoke the provider rejected. That is the precise failure this
      // contract exists to expose, concealed by the fake that proves it.
      const deleted = Array.isArray(outcome.steps)
        && outcome.steps.some((step) => step.step === 'delete' && step.ok);
      if (deleted) accounts.delete(providerAccountId);
      return outcome;
    },
    setStatus(providerAccountId, status) {
      accounts.set(providerAccountId, status);
    },
    /** Drive a partial or refused teardown, so a caller's handling of one is testable. */
    setRevokeOutcome(outcome) {
      revokeOutcome = outcome;
    },
    /** Remove an account at the provider without a revoke, as an out-of-band deletion. */
    removeAccount(providerAccountId) {
      accounts.delete(providerAccountId);
    },
  };

  const catalog = {
    toSlug(actionId) {
      return slugs[actionId] ?? null;
    },
    fromSlug(slug) {
      for (const [id, s] of Object.entries(slugs)) {
        if (s === slug) return id;
      }
      return null;
    },
    async search({ query, service }) {
      const q = (query || '').toLowerCase();
      return Object.keys(slugs).filter((id) => {
        if (service && !id.startsWith(`${service}.`)) return false;
        return !q || id.toLowerCase().includes(q);
      });
    },
    async execute({ actionId, arguments: args }) {
      const slug = slugs[actionId];
      if (!slug) {
        return { status: 0, error: { code: 'vendor_error', endpoint: 'fake', method: 'POST' } };
      }
      const canned = executeResults[slug];
      if (typeof canned === 'function') return canned(args);
      return canned;
    },
    setSlug(actionId, slug) {
      slugs[actionId] = slug;
    },
    setResult(slug, result) {
      executeResults[slug] = result;
    },
  };

  return { auth, catalog, accounts };
}

export function makeHome() {
  return mkdtempSync(join(tmpdir(), 'wiser-gateway-'));
}

/**
 * @param {object} [options]
 */
/**
 * A verified session for in-process tests. The identity is this process, so
 * `harness_started` is a real reading. `homeDir` is the temp home, so the
 * machine's own Claude settings are not composed in.
 * @param {string} home
 */
export function bindTestSession(home, opts = {}) {
  const root = opts.root || join(home, 'bound-root');
  mkdirSync(root, { recursive: true });
  const agents = join(root, 'AGENTS.md');
  if (!existsSync(agents)) {
    writeFileSync(agents, opts.agents || '---\ntype: personal\n---\n\n# Root\n');
  }
  const sessionId = opts.sessionId || 'gateway-test-session';
  const harnessPid = opts.harnessPid || process.pid;
  const recorded = writeSession({
    home,
    sessionId,
    harnessPid,
    cwd: opts.cwd || root,
    homeDir: opts.homeDir || home,
    harnessStartedReader: opts.harnessStartedReader,
    argsReader: opts.argsReader,
    now: opts.now,
    scanDepth: opts.scanDepth,
    scanLimit: opts.scanLimit,
  });
  if (!recorded || recorded.ok !== true) {
    throw new Error(`test session did not bind: ${JSON.stringify(recorded)}`);
  }
  return { ...recorded, sessionId, harnessPid, root };
}

export async function createTestGateway(options = {}) {
  const home = options.home || makeHome();
  const fake = options.fake || createFakeProviders();
  const store = options.store || new JsonFileStore(home);
  const policy = options.policy || loadPolicy({ home, defaultPath: DEFAULT_POLICY });
  const audit = options.audit || createAudit(home);
  const connectorDirs = options.connectorDirs !== undefined ? options.connectorDirs : [DEFAULT_CONNECTORS];
  const connectors = options.connectors || await loadConnectors(connectorDirs);
  const customIdentity = typeof options.classifierIdentity === 'function';
  if (options.session !== false && !customIdentity) bindTestSession(home);
  let envPath = null;
  if (options.envPath !== undefined) {
    envPath = options.envPath;
  } else if (options.classifier) {
    envPath = join(home, 'auth-provider.env');
    if (!existsSync(envPath)) {
      writeFileSync(envPath, 'WISER_AUTH_PROVIDER_KEY=\nWISER_USER_ID=\nWISER_CLASSIFIER_KEY=test-classifier-key\n');
    }
  }
  const gw = new ConnectionGateway({
    home,
    installOrigin: options.installOrigin,
    installAddressHint: options.installAddressHint,
    hostedFirst: options.hostedFirst,
    ...(options.outputsDir === undefined ? {} : { outputsDir: options.outputsDir }),
    ...(options.inputFileAccess === undefined ? {} : { inputFileAccess: options.inputFileAccess }),
    role: options.role || 'runtime',
    harness: options.harness || 'test',
    store,
    policy,
    audit,
    authProvider: fake.auth,
    fetchImpl: options.fetchImpl,
    catalogProvider: fake.catalog,
    localFileProvider: options.localFileProvider || null,
    authConfigured: options.authConfigured !== false,
    connectors,
    envPath,
    classifier: options.classifier || null,
    pendingConfirmations: options.pendingConfirmations,
    now: options.now,
    classifierIdentity: customIdentity
      ? options.classifierIdentity
      : (options.session === false ? undefined : () => ({ harnessPid: process.pid, sessionId: null })),
  });
  return { gw, home, store, fake, audit, connectors, policy };
}

/**
 * Run a call that may require confirmation. Takes the stop, asserts it is
 * `needs_confirmation`, then repeats the identical call with `confirm: true`.
 * A call that does not stop is returned as that result, so a read is not run twice.
 *
 * A disconnect-shaped call (service and module, no action) goes to `disconnect`.
 *
 * @param {import('../src/gateway.js').ConnectionGateway} gw
 * @param {Record<string, unknown>} args
 */
export async function confirmCall(gw, args) {
  const useDisconnect = args.action === undefined && args.service !== undefined;
  const tool = useDisconnect ? null : gw.describeAction(args.action).tool;
  const invoke = (call) => (useDisconnect ? gw.disconnect(call) : gw.execute(call, tool));
  const pending = { ...args };
  delete pending.confirm;
  const stop = await invoke(pending);
  if (!stop || stop.status !== 'needs_confirmation') return stop;
  assert.equal(stop.status, 'needs_confirmation');
  return invoke({ ...pending, confirm: true });
}

export async function putActive(store, fake, { service, module, privilege = 'write', provider = 'catalog' }) {
  const id = `fake-acct-${service}-${module}`;
  fake.auth.setStatus(id, 'ACTIVE');
  return store.putConnection({
    id: `conn-${service}-${module}`,
    service,
    module,
    privilege,
    provider,
    provider_account_id: id,
    scopes: [],
    status: 'ACTIVE',
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  });
}

export { DEFAULT_POLICY, DEFAULT_CONNECTORS };

// Run directly with: node --test test/fake-provider.js
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const { test } = await import('node:test');
  const valid = { base64: 'ZXhhbXBsZQ==', content_type: 'multipart/form-data; boundary=example' };
  for (const [name, binary_body] of [
    ['bare base64', valid.base64], ['null', null], ['array', [valid]],
    ['number', 1], ['boolean', false], ['buffer', Buffer.from('example')],
    ['empty object', {}], ['missing content_type', { base64: valid.base64 }],
    ['missing base64', { content_type: valid.content_type }],
    ['non-string base64', { ...valid, base64: 1 }],
    ['non-string content_type', { ...valid, content_type: null }],
    ['extra field', { ...valid, body: 'example' }],
    ['inherited fields', Object.assign(Object.create(valid), { other: 1, another: 2 })],
  ]) test(`fake proxy refuses binary_body: ${name}`, async () => {
    let matched = false;
    const { auth } = createFakeProviders({ proxyRules: [{
      match() { matched = true; return true; }, result: { status: 200, data: {} },
    }] });
    const request = { endpoint: '/upload', method: 'POST', binary_body,
      parameters: [{ name: 'Content-Type', value: valid.content_type, type: 'header' }] };
    for (const options of [undefined, { proxyBodyMaxBytes: 10000 }]) {
      await assert.rejects(auth.proxy(request, options), /binary_body must be/);
    }
    assert.equal(matched, false, 'invalid bodies must not reach canned rules');
  });
  test('fake proxy accepts the binary envelope and ordinary JSON calls', async () => {
    const { auth } = createFakeProviders();
    for (const fields of [{}, { body: { example: true } }, { binary_body: undefined },
      { binary_body: valid }, { binary_body: { ...valid, base64: '' } }]) {
      const request = { endpoint: '/upload', method: 'POST', ...fields };
      for (const options of [undefined, { proxyBodyMaxBytes: 10000 }]) {
        assert.deepEqual(await auth.proxy(request, options), { status: 200, data: {} });
      }
    }
  });
}
