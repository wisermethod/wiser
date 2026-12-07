# Publish and verify the zone

Each section here is applied only from the step of SKILL.md that names it.

## Run the publishing actions

Call each gated action without `confirm`. Show the person the `needs_confirmation` stop, and repeat the identical call with `confirm: true` only after they say yes to that stop. Step 5's answer is not that stop. A confirm with no matching stop comes back as a fresh stop, `reason: unmatched_confirm`, and nothing is written. The approval is used once. DNS create and update are `confirmation: once`. DNS delete, batch and import, and the redirect, Bulk Redirect and setting writes in the table, are `confirmation: always`, so those stop on every call. Reads, including `cloudflare.rulesets.get_bulk_operation`, are `confirmation: none`.

| Intent | Action |
|--------|--------|
| Add a record that displaces nothing | `cloudflare.dns.create_record` with `{ zone_id, type, name, content, ... }` |
| Change named fields, leaving the rest as they are | `cloudflare.dns.update_record` with `{ zone_id, record_id, ... }` |
| Overwrite a record whole, so it loses fields the file no longer names | `cloudflare.dns.batch` with `puts` |
| Remove a record | `cloudflare.dns.delete_record` with `{ zone_id, record_id }` |
| Land a set together, where every removal must precede every creation | `cloudflare.dns.batch` with `{ zone_id, deletes?, patches?, puts?, posts? }` |
| First redirect rule on a zone with no entrypoint | `cloudflare.rulesets.put_phase_entrypoint` on the zone, phase `http_request_dynamic_redirect`, with `expected_version: none` |
| Add a rule to an existing entrypoint | `cloudflare.rulesets.add_rule` with `position` |
| Change a rule | `cloudflare.rulesets.update_rule` with the whole rule |
| Move a rule | `cloudflare.rulesets.reorder_rule` |
| Remove a rule | `cloudflare.rulesets.remove_rule` |
| Replace the whole redirect set | `cloudflare.rulesets.put_phase_entrypoint` with `expected_version` from the pull. A version mismatch refusal sends the run back to step 2 |
| Create a Bulk Redirect list and its items | `cloudflare.rulesets.create_list`, then `cloudflare.rulesets.add_list_items`, then `cloudflare.rulesets.get_bulk_operation` until it reports completed or failed |
| Enable that list | `cloudflare.rulesets.put_phase_entrypoint` on `accounts`, phase `http_request_redirect`, with `expected_version: none` where none exists, or `cloudflare.rulesets.add_rule` where that entrypoint exists |
| Remove Bulk Redirect items, the enabling rule, or the list | `cloudflare.rulesets.remove_list_items`, `cloudflare.rulesets.remove_rule`, `cloudflare.rulesets.delete_list` |
| Remove a redirect entrypoint this run created, once its last rule is removed, so the zone or account is back to having none | `cloudflare.rulesets.delete`, which refuses a ruleset that still holds rules or is not a redirect phase, as read just before; call it straight after removing the last rule, since a rule added by someone else in between is deleted with it |
| Change one of the seven settings | `cloudflare.zones.update_setting` with `setting_id` one of `ssl`, `always_use_https`, `min_tls_version`, `automatic_https_rewrites`, `email_obfuscation` and its `value`, `security_header` and its `strict_transport_security` object, or `browser_cache_ttl` and its `browser_cache_ttl` in seconds. `applied: false` or `applied: null` is a mismatch for step 7 |

`cloudflare.dns.import_zone` with `{ zone_id, zone_file, proxied? }` is not the publish path for a zone that already exists. It creates from a file, expresses no removals, takes proxy status as one flag across every record it reads unless a record carries its own `cf-proxied` tag in the file, which overrides the flag for that record, and its merge behavior against existing records is undocumented. Reach for it to stand a new zone up outside a move, and read the zone first even then; a move writes through Move 6's batch, which carries removals and each record's proxy status.

Where the approved lists hold more than one record intent, one `cloudflare.dns.batch` carries every approved record edit, creates on `posts`, field changes on `patches`, whole overwrites on `puts`, and removals on `deletes`, omitting a key the lists do not hold, rather than asking the requester to drop one. Redirect rules, Bulk Redirects and settings are their own calls in the table, each confirmed on its own, not folded into that batch.

## Verify from the platform

**7. Verify from the platform.** Re-read the zone with `cloudflare.dns.list_records`, every page using the record pagination in `live-zone-pull.md`, and compare it against the file, using the comparison rules in **Diff intended against live** in `zone-change-planning.md`. For each record the file names, a live record that matches it under those rules, with the TTL and proxy status the file names; for each record step 5 approved for removal, its id absent from the re-read. Re-read each changed redirect rule, including an account rule that enables a list, with `cloudflare.rulesets.get_phase_entrypoint`, each changed Bulk Redirect list with `cloudflare.rulesets.list_list_items`, and each changed setting with `cloudflare.zones.get_setting`, and compare as for records. Report every mismatch by type and name, or by rule, item or setting.

Propagation across the edge is not instantaneous. A record missing on the first read, or a read of a rule, list item or setting that answers 503 or 504 seconds after its write, is re-read once before it is called a failure. A record approved for removal that is still present on a complete read is a failure at once. What is never acceptable is reporting success from the write responses: they say the API accepted a payload, not that the zone now matches the intended state.
