# Evidence readings

Apply this reference at Step 2 to choose readings and prepare the evidence files for the tools.

| Reading | Where it comes from |
|---------|---------------------|
| The exact property string, and the sitemaps submitted on it | `google.search-console.sites` with `{}` for the property, then `google.search-console.sitemaps` with `{ site_url }` |
| Query and page rows for a window | `google.search-console.query` with `{ site_url, start_date, end_date, dimensions?, row_limit? }`, one pull per grouping |
| Traffic, engagement, and channel rows | `google.analytics.list_account_summaries` with `{ page_size?, page_token? }`, then `google.analytics.get_property` with `{ name }`, then `google.analytics.run_report` with `{ property, date_ranges, metrics, dimensions? }`; preserve headers |
| Which queries sit close, which moved, which pages compete for one query | `tools/seo-data/` `keywords` |
| Search and traffic as one dataset for a period | `tools/seo-data/` `audit` |
| One page's head, headings, links, directives, and markup | `tools/seo-page-analyzer/` |
| What a site publishes, and what changed since last time | `tools/sitemap/` `fetch`, then `tools/sitemap/` `diff` |
| A page that builds itself in the browser, or sits behind a sign-in | `tools/Browser Control/` |
| Keyword demand, intent and difficulty | `dataforseo.research.*` |
| SERP for a brief's query | `dataforseo.research.serp` |
| Crawl inventory for a redirect map's old addresses | `tools/site-crawl/`, with the Search Console `page` rows and a `tools/sitemap/` snapshot for addresses no live page links to |
| Lab and field performance where a status snapshot reports speed | `google-apis.insights.run` |
| Index state for a plan file's entries | `google.search-console.inspect` |
| Bing state for a status snapshot | `bing.webmaster.*` |

Costs, billed calls and readiness are `experts/Webmaster/seo-readings.md`'s.

All seven account reads use the gateway's `execute_read` tool and are `confirmation: none`. They return catalog objects, not files; this skill saves them for the tools below. Analytics `date_ranges` entries use `{ startDate, endDate }`; metrics and dimensions use `{ name }`. Keyword research comes from `connectors/dataforseo/` and site crawling from `tools/site-crawl/`; these account reads supply neither and are not the route to them. DataForSEO reads are billed, follow `experts/Webmaster/seo-readings.md` Paid calls, and their cost travels with the artifact's evidence.

What each hand-off needs to be right:

- A saved search-console query response is a JSON file holding a `rows` array, and that file is what the tools read. Rows grouped by query feed `seo-data` `keywords`'s `--queries`, rows grouped by query and page feed `--query-pages`, and each refuses the other's rows, so the grouping decides which flag it can serve. Run `node scripts/seo-data.js previous-window --start <d> --end <d>` before comparing a trend: it prints the earlier window the comparison assumes, and that window's rows go to `keywords` as `--previous-queries`.
- `seo-data` `audit` reads one bundle assembled by this skill. Its `searchConsole.topQueries` and `searchConsole.topPages` take the bare `rows` arrays from their saved responses, and `searchConsole.sitemaps` takes the bare `sitemap` array from the sitemaps response. Use `[]` for a fetched Search Console section that returned nothing. Its Analytics sections take the reports as the platform returned them, headers included. The bundle is refused whole if a required section is missing.
- `seo-page-analyzer` opens no connection: it reads HTML from a file and needs `--page-url` to tell the page's own links from links off it. A static page's markup is retrieved however the host retrieves a page; a page that builds itself in JavaScript, or one behind a sign-in, comes through `Browser Control`, whose snapshot returns the markup in its `content` field, which is what gets written out rather than the object around it.
- `Browser Control` reads no credential and takes no `--env`. It keeps sign-ins in the profile directory `--profile` names, resolved in the owning root per `standards/conventions.md` and never guessed, and a sign-in, a second factor, or a challenge is handed to the person at the window rather than driven. A vendor that blocks the automated browser is read in the person's own, per `experts/Webmaster/ahrefs-browser.md`.
- Search Console rows arrive two to three days late, stop at sixteen months, and are a top slice with rare queries withheld, so a total summed from them describes the rows and never the property. Any artifact quoting one says which.
