# Quote check command

Apply this reference at Quote check after saving the direct copy and proposed quotes.

```sh
python3 - direct.html quotes.json <<'PY'
import json
import sys
from html.parser import HTMLParser
from pathlib import Path

class PageText(HTMLParser):
    blocks = set("p div br hr h1 h2 h3 h4 h5 h6 li ul ol table tr td th section article header footer main aside nav blockquote pre dl dt dd figure figcaption".split())
    hidden_tags = {"script", "style", "template"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts, self.hidden = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in self.hidden_tags:
            self.hidden += 1
        if not self.hidden and tag in self.blocks:
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if tag in self.hidden_tags:
            self.hidden = max(0, self.hidden - 1)
        if not self.hidden and tag in self.blocks:
            self.parts.append(" ")

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)

normalize = lambda value: " ".join(value.split())
source_path = Path(sys.argv[1])
source = source_path.read_text(encoding="utf-8")
if source_path.suffix.lower() in {".html", ".htm"}:
    page = PageText()
    page.feed(source)
    page.close()
    source = "".join(page.parts)
source = normalize(source)
quotes = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
if not isinstance(quotes, list) or any(not isinstance(q, str) or not q.strip() for q in quotes):
    raise SystemExit("quotes must be an array of nonempty strings")
results = [{"quote": i, "found": normalize(q) in source} for i, q in enumerate(quotes, 1)]
print(json.dumps(results))
sys.exit(0 if all(row["found"] for row in results) else 1)
PY
```
