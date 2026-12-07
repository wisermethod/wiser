# Source metadata

Apply this reference at Gather step 4 to tag and screen sources.

Source metadata, structural throughout, read from observable signals and not from domain expertise:

| Field | Value |
|-------|-------|
| `url` | the source URL as fetched |
| `title` | page title, from the title element or first heading |
| `author` | byline, author meta tag, or structured-data author, else null |
| `publication` | site name from the domain, site-name metadata, or masthead, else null |
| `date` | publication date if detectable, absolute per `standards/conventions.md`, else null |
| `source_type` | structural classification, per the rules below |
| `liveness` | one of `live`, `dead`, `redirect`, `paywall`, `unchecked` |
| `provenance` | the original source URL an aggregator cites, else null |

For a paper, retain the same eight fields: its URL and title in `url` and `title`, authors extracted from the fetched page in `author`, venue extracted from the fetched page in `publication`, and publication year in `date` when no fuller date is available, preserving that precision. Assign `source_type` from the signals below, `liveness` from the read, and `provenance` from any cited original. Missing values remain null. If the fetched page states a citation count, carry it as extra `citation_count` metadata; do not infer one or treat it as independent corroboration.

When the request named a date window, screen each source's `date` here, after it is tagged. A source whose date falls outside that window stays in the index as out-of-scope and is not used as support for a claim inside the window. If that drops the usable set below the Select cap, take replacements from unused hits of the same Search, Fetch and Tag them the same way, and stop when the cap is met or those hits are exhausted. Do not run a new Search. If none remain, name the shortage as a gap.

Source type, by the strongest observable signal, the first matching row from the top of the table:

| Signal | `source_type` |
|--------|---------------|
| government or educational origin, official documentation, original research, a body's press release about its own data | `primary` |
| a recognized publication or peer-reviewed journal with an editorial byline | `established_publication` |
| a named author with verifiable credentials on a non-promotional site | `expert_author` |
| content built from others' work: "according to" framing, roundups, listicles | `aggregator` |
| no author, no citations, promotional or affiliate patterns, thin content | `anonymous_promotional` |
| none of the signals above is observable | `unknown` |

**Provenance and duplication.** When a source is an aggregator, trace the original it cites and record that URL in `provenance`. No original, or none of several presented as the original: `provenance` is null and every cited URL is named in the duplication note. One of several presented as the original: record that URL and name the others. A source that is not an aggregator has `provenance` null. After a query's sources are gathered, flag any that trace to the same original: several copies of one wire report are one data point, not several, and must not read later as independent corroboration.

Null values are stated explicitly, never omitted; a field that could not be determined reads as "not identified", so an absent field is always a bug and never a shrug.
