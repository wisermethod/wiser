# DNS move inventory and rollback

Each section here is applied only from the step of SKILL.md that names it.

## The inventory

**Move 2. The inventory.** The complete record set comes only from the old host: its zone export, as `<zone_file>`, or, where it offers none, every record the member reads off its DNS panel. Archive it per `standards/conventions.md`; it is the before-state. Then read from outside, to check it:
- The nameservers the parent publishes for the domain, with their TTL, read with `dig +norec` at a server of the TLD's own, from `dig NS <tld>`. They are the rollback target. Where the old host's own NS records name a different set, record both.
- DS at the parent.
- The apex A, AAAA, MX, TXT and CAA; `www`, `mail`, `webmail`, `smtp`, `autodiscover` and `_dmarc`; every MX and CNAME target; every DKIM selector the member's mail provider names; and one made-up name, which answers only where a wildcard does.

Carry each record as the old host serves it: a wildcard as `*` records, never expanded into named ones; an ALIAS or ANAME at the apex as a CNAME to its target, which Cloudflare flattens, never as the address it answered with; an SRV with `data: { priority, weight, port, target }` and a CAA with `data: { flags, tag, value }`, which only `cloudflare.dns.batch` carries, since `create_record` sends no `data`. Leave out the apex NS and SOA, which a Cloudflare zone holds itself.

## The rollback plan

**Move 4. The rollback plan, written before anything is built.** Into a file beside the inventory: the parent's nameservers to roll back to, and the host's own where they differ; the DS state; every old answer with its TTL; the one action that rolls back, setting the registrar's nameservers back to exactly that list; the reads that show it took, the parent's NS at the TLD's server and the public resolver's answers; the forward clock, keeping the old DNS hosting unchanged until the longer of seven days and the longest old TTL has passed after the switch; and the back clock, after any switch back leaving Cloudflare's zone serving, unchanged, until the parent's NS TTL has passed. Confirm the old nameservers answer for the domain with `dig +norec @<server> <domain> SOA`, run as SKILL.md Move 2 runs `dig`, and have the member read the old hosting's renewal date.

## Build it through steps 2 to 7

**Move 6. Build it through steps 2 to 7.** Step 2 pulls the new zone. Every record is DNS-only, so this is a records-only change: configuration step 2 could not read is named in step 5's message and does not block. The intended state is the inventory as carried under **The inventory** in `dns-move-procedures.md`, `proxied: false` on every A, AAAA and CNAME, the other types never being proxied; proxying a record is an ordinary change after the move. The apex NS and SOA are Cloudflare's own and go on no list, like a record whose `meta.read_only` is true. Every other live record the inventory does not carry is a Remove, named for the member's approval: the member confirmed the inventory as the whole zone, so the question in **Apply the change to the file** in `zone-change-planning.md` about a file written before a record existed does not apply. Is this the zone Move 5 just made? Yes: those Removes are what Cloudflare put in it, and step 5's stop for a removal list longer than the request implies does not count them. No, a pending zone Move 1 found: that stop counts them as usual. Step 5 confirms, the gate there taking the archived inventory and outside reads as `<zone_state>` and the plan from **The rollback plan** in `dns-move-procedures.md` as `<rollback_plan>`. Step 6 writes one `cloudflare.dns.batch`, which the gateway stops on every call: `posts` for every carried record and `deletes`, each `{ id }`, for every Remove, never `create_record` or `import_zone`. Step 7 re-reads.
