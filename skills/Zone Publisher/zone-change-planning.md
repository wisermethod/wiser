# Intended state and diff

Each section here is applied only from the step of SKILL.md that names it.

## Apply the change to the file

**3. Apply the change to the file.** Edit the pulled file so it states the whole intended end state, not just the delta; steps 4 and 5 read absence as removal, which only means something if the file is complete. The intended state is that file plus, where the change has them, the intended redirect rules, Bulk Redirect items and setting values, each complete for what it covers, as the zone file is.

A `<zone_file>` the requester supplied is a proposal, never the pulled state. Read it against step 2's pull first. Where the pull holds records the supplied file does not, ask which of the two it is, a deliberate removal or a file written before those records existed, per record where they split, and carry the answer into the file; do not let step 4 decide it by absence. Only then does the reconciled file become the intended state.

Values that belong to a provider or to the domain rather than to DNS are asked for, never invented and never filled with a placeholder that would publish:

| Value | Where it comes from |
|-------|---------------------|
| DKIM public key and its selector | The mail provider's admin console, or the record already live in the zone |
| Site or domain verification string | The service that issued it, or the record already live |
| DMARC policy and reporting address | The requester, who chooses the policy; there is no safe default |
| A provider's standing records, such as MX and SPF sets | That provider's current documentation, read at need |

A guess here fails silently: mail keeps flowing while it is unsigned, a verification quietly lapses, a DMARC policy rejects mail nobody meant to reject. Ask, and if the answer is not available, leave a new record out and say which value is missing; where the pull already holds that name and type, keep the live record, say the replacement is blocked until its value is sourced, and do not publish the replacement or treat the missing value as a deletion.

Where the change is a redirect, the name being redirected needs a record, and that record must be served through Cloudflare or nothing intercepts the request. A name with no origin to point at takes a reserved documentation address, `192.0.2.1`, which routes nowhere by design. The rule itself is part of the intended state, published at step 6.

## Diff intended against live

**4. Diff intended against live.** For records, three lists, built from the file against step 2's record objects. A record matches on its type, its name, its content as the platform stores it, and each field its type carries beside the content: an MX's priority, an SRV's priority, weight and port, a CAA's flags and tag. Several records on one name, nine A records or three apex TXT records, then diff one by one:

- **Create:** in the file, matched by no live record.
- **Change:** matched, with a different TTL or proxy status. Name the field.
- **Remove:** live, matched by nothing in the file. Carry each record's id and what it currently resolves to.

A record whose content or priority changes is one Remove and one Create, published together in one `cloudflare.dns.batch`. A live record whose `meta.read_only` is true is Cloudflare's own, Email Routing's MX and TXT records among them: list it apart as managed by Cloudflare, and never put it on Create, Change or Remove.

Redirect rules take the same three lists, matched on the rule: create, change with the field named, remove, and a changed order. Bulk Redirect items are listed the same way. Each setting the change touches is named with its before and after.

Compare records the way the platform stores them, or the diff invents work: `@` and the zone's name are one name, as are a name relative to the zone and that name under it, `*` among them; CNAME, NS, MX, and SRV targets differ only by a trailing dot, TXT content differs only by surrounding quotes, an automatic TTL reads as `1`, and a proxied record's TTL is not meaningful. None of those is a change.
