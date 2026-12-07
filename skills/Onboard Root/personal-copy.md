# Personal root copy verification and fill

Apply at personal Step 1 after attempting the copy.

Where the first or the second way fits and its copy fails partway, make the copy by the next way that fits; where none is left, say `tools/DELIVERY.md`'s stop line as the third way does, and stop. Never write a starter file from memory or from this skill's own text, since the folder's rules must match the template exactly.

Write the destination as its full path, with `~` and any variable already expanded, since nothing inside single quotes is. Quote the destination and each name in single quotes, writing every `'` as `'\''`. Run the commands below as fixed text, filling in only those quoted values.

After the copy, by any of the three ways, run this fill once. It writes the root's folder name for `[name]` in `AGENTS.md`, and the person's name, spelled as they give it, in `memory/about.md`, `memory/design.md` and `memory/voice.md`, leaving every other byte, trailing newlines included, as it was. The folder's name and the person's name are two answers: a folder's name that was supplied, or that it already has, never stands in for the person's, except under the named ask **onboard project** as above. Where the person's name is not given and the run is unattended, as Step 2 defines it, so nobody can be asked, fill `the folder owner` as the person's name, never the folder's name or a guess:

```sh
(
  cd '<destination>' || exit 1
  folder='<folder name>'
  person='<person name>'
  token='[name]'
  for file in AGENTS.md memory/about.md memory/design.md memory/voice.md; do
    text=$(cat "$file" && printf '.') || exit 1
    text=${text%.}
    case "$file" in AGENTS.md) name=$folder ;; *) name=$person ;; esac
    {
      while [ "${text#*"$token"}" != "$text" ]; do
        printf '%s%s' "${text%%"$token"*}" "$name"
        text=${text#*"$token"}
      done
      printf '%s' "$text"
    } > "$file" || exit 1
  done
)
```

The fill reads all four files, so it fails where the copy is incomplete: make the copy again by the same way, then run the fill again; where it fails a second time, say `tools/DELIVERY.md`'s stop line with "your folder isn't set up yet" in its bracket, and stop. The frontmatter `root:` matches the folder name. The directory tree projects `standards/user-root.md`; only phases that run produce records. Confirm with one command that no `[name]` survives:

```
grep -rn '\[name\]' '<the root>'; s=$?; [ "$s" -eq 1 ] && echo none; [ "$s" -le 1 ]
```

Where that command prints `none` and nothing else, continue. Where it fails, it could not read the root: correct the path or its quoting and run it again, and never read a failure as none. Where every hit is inside a name the fill wrote, because the name itself holds `[name]`, continue too, and never run the fill again on those files. Where it prints any other hit, replace those remaining `[name]` tokens by hand, the root's folder name in `AGENTS.md` and the person's name in the memory files, and run the command again. Do not start Step 2 while any such hit remains.

Then confirm this session loads the new root. Three states are told apart, and what a run reports names the one the root reached, never a later one: the scaffold is installed when the copy and the fill above pass; the host is attached when a session loads the folder, as this paragraph confirms; and the owner is onboarded only when Step 5 closes. A root on disk that no session loads is installed, not onboarded. A root that is a folder this session already has open is loaded: the folder a person attached in Claude Cowork, picked in ChatGPT for desktop's Work mode, or added to the project this chat runs in in the ChatGPT desktop app, the folder an editor has open, or the working directory of a command-line session. Say nothing to the person about adding it anywhere, because there is nothing to add. Where `skills/Set Up Wiser/` handed it over, say nothing about opening it either: that skill's next step makes the project that loads it. Where the root is not one of those folders and the host keeps a workspace file this session can edit, add the root there. Otherwise hand the person that one step: "One step for you: each time you work with me, open your <name> folder in <app>, so I can find your work." Never describe it as adding the folder to Wiser, which keeps no workspace of its own.
