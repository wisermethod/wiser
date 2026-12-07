# The zone file format

Apply when reading or editing a zone file in steps 2 and 3 or Move 2.

The file is BIND format, the same format the connector's zone export carries in its `zone_file` field and its zone import reads. Names are relative to the zone, `@` is the apex, and each line is a name, the class `IN`, a type, and that type's content. Structure, with placeholder values:

```
$TTL 3600

@                    IN   SOA   ns1.example.net. hostmaster.example.com. (
                     1                     ; serial
                     3600 1800 604800 3600 ; refresh retry expire minimum
                     )
@                    IN   A       192.0.2.10
www                  IN   CNAME   example.com.
@                    IN   MX  10  mail.example.net.
@                    IN   TXT     "v=spf1 include:_spf.example.net -all"
_dmarc               IN   TXT     "v=DMARC1; p=none; rua=mailto:dmarc@example.com"
selector._domainkey  IN   TXT     "v=DKIM1; k=rsa; p=PLACEHOLDER"
_service._tcp        IN   SRV     5 0 443 endpoint.example.net.
```

Two things the file cannot say, which is why it is never the whole input:

- **Proxy status.** Serving a record through Cloudflare is a platform attribute, not a DNS field. The connector's record list returns it per record; carry it beside the file and treat a change to it as a change to be approved like any other. Never infer it from what a record points at.
- **Automatic TTL.** Cloudflare reports an automatic TTL as `1`, and a proxied record ignores TTL entirely. Writing `1` out as a number of seconds converts "let the platform decide" into a fixed interval and republishes it as intent. Leave an automatic TTL automatic unless the request asks for a specific one.

An export that is entirely comment lines, or a tabular listing of records, is a report about a zone rather than a zone file. It parses to nothing. Publishing from one publishes nothing and, worse, reads as a zone whose every record was deleted. Do not publish from it.
