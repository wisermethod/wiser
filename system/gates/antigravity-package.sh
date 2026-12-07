#!/bin/sh
# antigravity-package.sh [--self-test | plugin-root]
# What Antigravity needs of a plugin root that ships its package, read from
# the working tree: plugin-root.md, Antigravity. Never reads the index.
# Exit 0 passes, 1 refuses, 2 could not measure.
#
# It refuses:
#   - a missing .antigravity-plugin/plugin.json, or one without a non-empty
#     name, displayName, description, version, logo, author, or without one
#     to three suggestedPrompts, the fields Antigravity's Marketplace asks for
#   - a logo that is not a file inside the root
#   - a version that is not the newest release CHANGELOG.md names, less its v
#   - a missing mcp_config.json, or a server in it with no serverUrl
#   - a missing rules/AGENTS.md
#   - rules/AGENTS.md, or any skills/<name>/SKILL.md, over 24,000 bytes.
#     Antigravity's limit is on the body after the frontmatter; the whole file
#     is measured here, which is never the smaller number, so a file that
#     passes here passes there.
set -u
LC_ALL=C
export LC_ALL
LIMIT=24000

die() { echo "antigravity-package: $*; cannot measure." >&2; exit 2; }

command -v node >/dev/null 2>&1 || die "node is not on PATH"

# check_root <plugin root>: prints one REFUSED line per fault, returns 0 or 1.
check_root() {
  root=$1
  faults=0

  manifest_out=$(node -e '
    const fs = require("fs"), path = require("path");
    const root = process.argv[1];
    const out = [];
    const refuse = (m) => out.push("REFUSED: " + m);
    const read = (rel) => {
      const file = path.join(root, rel);
      if (!fs.existsSync(file)) { refuse(rel + " is missing"); return null; }
      try { return JSON.parse(fs.readFileSync(file, "utf8")); }
      catch (e) { refuse(rel + " is not JSON"); return null; }
    };
    const text = (v) => typeof v === "string" && v.trim() !== "";
    const rel = ".antigravity-plugin/plugin.json";
    const m = read(rel);
    if (m) {
      for (const k of ["name", "displayName", "description", "version", "logo"]) {
        if (!text(m[k])) refuse(rel + ": " + k + " is missing or empty");
      }
      const a = m.author;
      if (!(text(a) || (a && typeof a === "object" && text(a.name)))) {
        refuse(rel + ": author is missing or has no name");
      }
      const p = m.suggestedPrompts;
      if (!Array.isArray(p) || p.length < 1 || p.length > 3 || !p.every(text)) {
        refuse(rel + ": suggestedPrompts must hold one to three prompts");
      }
      if (text(m.logo)) {
        const logo = path.resolve(root, m.logo);
        const inside = logo.startsWith(path.resolve(root) + path.sep);
        if (!inside || !fs.existsSync(logo) || !fs.statSync(logo).isFile()) {
          refuse(rel + ": logo " + m.logo + " is not a file inside the plugin");
        }
      }
      if (text(m.version)) {
        const log = path.join(root, "CHANGELOG.md");
        const head = fs.existsSync(log)
          ? fs.readFileSync(log, "utf8").split("\n").find((l) => /^## v[0-9]/.test(l))
          : undefined;
        const tag = head ? head.replace(/^## v/, "").split(/[ ,]/)[0] : null;
        if (!tag) refuse("CHANGELOG.md names no release to check the version against");
        else if (m.version !== tag) {
          refuse(rel + ": version " + m.version + " is not the newest release in CHANGELOG.md, " + tag);
        }
      }
    }
    const c = read("mcp_config.json");
    if (c) {
      const servers = c.mcpServers;
      if (!servers || typeof servers !== "object" || Object.keys(servers).length === 0) {
        refuse("mcp_config.json: no server under mcpServers");
      } else {
        for (const [name, s] of Object.entries(servers)) {
          if (!s || !text(s.serverUrl)) refuse("mcp_config.json: server " + name + " has no serverUrl");
        }
      }
    }
    if (out.length) console.log(out.join("\n"));
  ' "$root") || die "node failed reading $root"
  if [ -n "$manifest_out" ]; then
    printf '%s\n' "$manifest_out"
    faults=1
  fi

  if [ ! -f "$root/rules/AGENTS.md" ]; then
    echo "REFUSED: rules/AGENTS.md is missing"
    faults=1
  fi

  sizes=$(
    {
      [ -f "$root/rules/AGENTS.md" ] && printf '%s\n' "$root/rules/AGENTS.md"
      find "$root/skills" -mindepth 2 -maxdepth 2 -name SKILL.md -type f 2>/dev/null
    } | while IFS= read -r file; do
      bytes=$(wc -c < "$file" | tr -d ' ') || exit 2
      if [ "$bytes" -gt "$LIMIT" ]; then
        echo "REFUSED: ${file#"$root"/} is $bytes bytes; Antigravity loads $LIMIT"
      fi
    done
  ) || die "could not size a file under $root"
  if [ -n "$sizes" ]; then
    printf '%s\n' "$sizes"
    faults=1
  fi

  return "$faults"
}

self_test() {
  tmp=$(mktemp -d) || die "mktemp failed"
  trap 'rm -rf "$tmp"' EXIT INT TERM
  failed=0

  make_root() {
    r=$1
    mkdir -p "$r/.antigravity-plugin" "$r/rules" "$r/assets" "$r/skills/alpha"
    printf '%s\n' '{"name":"x","displayName":"X","description":"d","version":"2026.01.02","logo":"assets/icon.png","suggestedPrompts":["p"],"author":{"name":"a"}}' > "$r/.antigravity-plugin/plugin.json"
    printf '%s\n' '{"mcpServers":{"x":{"serverUrl":"https://example.com/mcp"}}}' > "$r/mcp_config.json"
    printf '# x\n' > "$r/rules/AGENTS.md"
    printf 'png\n' > "$r/assets/icon.png"
    printf '# What changed\n\n## v2026.01.02, January 2, 2026\n\n## v2026.01.01, January 1, 2026\n' > "$r/CHANGELOG.md"
    printf -- '---\nname: alpha\n---\nbody\n' > "$r/skills/alpha/SKILL.md"
  }
  # expect <name> <exit> <text the output must hold, or empty>
  expect() {
    out=$(check_root "$tmp/$1")
    got=$?
    if [ "$got" -ne "$2" ]; then
      echo "self-test: $1 gave exit $got, expected $2" >&2
      failed=1
    elif [ -n "$3" ] && ! printf '%s\n' "$out" | grep -q -- "$3"; then
      echo "self-test: $1 did not report: $3" >&2
      failed=1
    fi
  }

  make_root "$tmp/good"
  expect good 0 ""

  make_root "$tmp/big-skill"
  head -c 24001 /dev/zero | tr '\0' 'a' > "$tmp/big-skill/skills/alpha/SKILL.md"
  expect big-skill 1 "skills/alpha/SKILL.md is 24001 bytes"

  make_root "$tmp/at-limit"
  head -c 24000 /dev/zero | tr '\0' 'a' > "$tmp/at-limit/skills/alpha/SKILL.md"
  expect at-limit 0 ""

  make_root "$tmp/big-rule"
  head -c 24001 /dev/zero | tr '\0' 'a' > "$tmp/big-rule/rules/AGENTS.md"
  expect big-rule 1 "rules/AGENTS.md is 24001 bytes"

  make_root "$tmp/no-manifest"
  rm "$tmp/no-manifest/.antigravity-plugin/plugin.json"
  expect no-manifest 1 "plugin.json is missing"

  make_root "$tmp/no-version"
  printf '%s\n' '{"name":"x","displayName":"X","description":"d","logo":"assets/icon.png","suggestedPrompts":["p"],"author":{"name":"a"}}' > "$tmp/no-version/.antigravity-plugin/plugin.json"
  expect no-version 1 "version is missing or empty"

  make_root "$tmp/stale-version"
  printf '# What changed\n\n## v2026.02.01, February 1, 2026\n' > "$tmp/stale-version/CHANGELOG.md"
  expect stale-version 1 "is not the newest release"

  make_root "$tmp/no-logo-file"
  rm "$tmp/no-logo-file/assets/icon.png"
  expect no-logo-file 1 "is not a file inside the plugin"

  make_root "$tmp/four-prompts"
  printf '%s\n' '{"name":"x","displayName":"X","description":"d","version":"2026.01.02","logo":"assets/icon.png","suggestedPrompts":["a","b","c","d"],"author":"a"}' > "$tmp/four-prompts/.antigravity-plugin/plugin.json"
  expect four-prompts 1 "one to three prompts"

  make_root "$tmp/claude-url"
  printf '%s\n' '{"mcpServers":{"x":{"type":"http","url":"https://example.com/mcp"}}}' > "$tmp/claude-url/mcp_config.json"
  expect claude-url 1 "has no serverUrl"

  make_root "$tmp/no-rule"
  rm "$tmp/no-rule/rules/AGENTS.md"
  expect no-rule 1 "rules/AGENTS.md is missing"

  if [ "$failed" -ne 0 ]; then
    echo "antigravity-package: self-test failed." >&2
    exit 1
  fi
  echo "antigravity-package: self-test passed, 11 cases."
  exit 0
}

case "${1:-}" in
  --self-test) self_test ;;
  "") die "name a plugin root, or --self-test" ;;
  -*) die "unknown argument: $1" ;;
esac

[ -d "$1" ] || die "$1 is not a directory"
ROOT=$(CDPATH= cd -- "$1" && pwd -P) || die "could not enter $1"
[ -f "$ROOT/AGENTS.md" ] || die "$ROOT holds no AGENTS.md, so it is not a plugin root"

check_root "$ROOT"
status=$?
if [ "$status" -ne 0 ]; then
  echo "antigravity-package: refused." >&2
  exit 1
fi
echo "antigravity-package: passed."
