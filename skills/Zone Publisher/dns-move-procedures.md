# DNS move inventory and rollback

Apply the matching numbered section in Move 2 or Move 4.

**Move 2. The inventory.** The complete record set comes only from the old host: its zone export, as `<zone_file>`, or, where it offers none, every record the member reads off its DNS panel. Archive it per `standards/conventions.md`; it is the before-state. Then read from outside, to check it:
- The nameservers the parent publishes for the domain, with their TTL, read with `dig +norec` at a server of the TLD's own, from `dig NS <tld>`. They are the rollback target. Where the old host's own NS records name a different set, record both.
- DS at the parent.
- The apex A, AAAA, MX, TXT and CAA; `www`, `mail`, `webmail`, `smtp`, `autodiscover` and `_dmarc`; every MX and CNAME target; every DKIM selector the member's mail provider names; and one made-up name, which answers only where a wildcard does.

Carry each record as the old host serves it: a wildcard as `*` records, never expanded into named ones; an ALIAS or ANAME at the apex as a CNAME to its target, which Cloudflare flattens, never as the address it answered with; an SRV with `data: { priority, weight, port, target }` and a CAA with `data: { flags, tag, value }`, which only `cloudflare.dns.batch` carries, since `create_record` sends no `data`. Leave out the apex NS and SOA, which a Cloudflare zone holds itself.

**Move 4. The rollback plan, written before anything is built.** Into a file beside the inventory: the parent's nameservers to roll back to, and the host's own where they differ; the DS state; every old answer with its TTL; the one action that rolls back, setting the registrar's nameservers back to exactly that list; the reads that show it took, the parent's NS at the TLD's server and the public resolver's answers; the forward clock, keeping the old DNS hosting unchanged until the longer of seven days and the longest old TTL has passed after the switch; and the back clock, after any switch back leaving Cloudflare's zone serving, unchanged, until the parent's NS TTL has passed. Confirm the old nameservers answer for the domain with `dig +norec @<server> <domain> SOA`, run as Move 2 runs `dig`, and have the member read the old hosting's renewal date.
