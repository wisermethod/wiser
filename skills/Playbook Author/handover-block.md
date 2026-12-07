# Hand-over block

Apply at Hand Off step 5 when preparing the final hand-over message.

**The hand-over block** is the session's final message at an ending, in plain words and in this layout, a part with nothing in it left out except Next:

````markdown
**Done:** <what this session finished>
**Changed:** <each file this session wrote>
**Waiting on you:** <one line for each thing only the owner can do>
**Next:**
<the next session's name>
<Workspace: or Project: and its name>
<what that session will do, in one line>

Resume Prompt:
```
<the resume line>
```
````

- **Done** says, in one or two sentences, what the work now has that it did not, never how the Playbook was reconciled.
- **Changed** names each file by what it is rather than its file name, with its folder only where two share a name. Where step 5 committed, it gives one line per repository: its name, its files, the commit's short hash, and the whole unpushed range, or that it has no remote and the commit stays on this machine.
- **Waiting on you** holds each open decision from step 2, with the recommendation, why, and each other option's cost; each wait step 3 settled, in its Playbook's own words, with that Playbook's path; the push of a commit step 5 made, where the repository has a remote; a path Commit and Release withheld, or an absorption it reported, in its words, and nothing else of its result; a sign-in or a connection to renew; a standing approval granted this session that is still in force; and a preference only where `skills/Save Preference/` says to offer one.
- **Next** holds, in the shape above, one entry for each that step 3 settled, and every resume prompt the message gives is there and nowhere else.
  - **The name** is the latest name on the Playbook's `Last worked` line not marked `from`, with the number that ends it one higher, or `session 2` added where none does; a Playbook with none takes its title, short and in capitals, with `session 1`. Where an entry's name would be this session's own or another entry's, the Playbook this session started from keeps its name, and each other takes its title with `session 1`.
  - **The place** is `Project: <name>` where this session runs in an app's project, as step 3's path says, and `Workspace: <name>` otherwise, each named as the host or its launcher names it, or else after the folder this session works in.
  - **The purpose** is one line saying what that session will do, from its Playbook's next action.
  - **The prompt** is `Resume the Playbook at <path>`, adding a line only for a fact the files lack, and fixing the document if they lack one.

  Nothing for the owner to start: one sentence saying so, and no entry.

Where this session wrote no repository, nothing Hand Off says, a checkpoint report included, uses a word of committing: commit, push, repository, branch, unpushed.
