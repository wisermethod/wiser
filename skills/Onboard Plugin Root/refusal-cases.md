# Refusal cases

Apply when testing the negative boundary during the input, destination, verdict and production steps.

| Attempted | Outcome |
|-----------|---------|
| No `<authorization>` | Refuse, naming the missing input |
| An `<authorization>` recording no grant for this phase and target | Refuse, saying which of grant, phase or target is missing |
| A grant naming a different root than `<destination>` | Refuse. One authorization names one root |
| A grant withdrawn, paused or narrowed since it was recorded | Refuse. The grant must be effective, not merely recorded |
| A create, or an adopt the roster carries no row for, whose verdict cannot be obtained | Refuse. Nothing has judged that this plugin should exist, and producing it would make that judgment by default |
| An ordinary, in-use write to installed `wiser` | Refuse. The constitution's Writes and Irreversibles are the authority |
| An ordinary, in-use write to an installed domain plugin | Refuse, on the same authority. `standards/plugin-root.md` C5 settles what a session that has loaded more than one plugin constitution may write to each; read it there. What it yields here is that an installed domain plugin is no more writable in ordinary use than the base, and that one authorization still names the single root this skill opens |
| A `<destination>` inside `wiser/` | Refuse and relocate. A plugin root is produced beside `wiser`, never within it |
| A `<destination>` that is a declared user root | Refuse and route to `skills/Onboard Root/` |
| A populated, undeclared `<destination>` with no adoption request | Stop for a scope decision before any write |
| `memory/`, a Provides block, or any bound-memory binding | Refuse. A plugin root has no bound memory. What a score does about bound memory is C9's, which distinguishes looking for it from finding it; read the values there rather than from this row |
| A user-root `type:` or Onboarding keys | Refuse. These are what keep the two lanes apart |
| `system/templates/User Root Template/` | Refuse. Wrong template and wrong population |
| A constitution emitted with no composition declaration | Refuse to emit. C4 requires both of its parts, and a domain plugin that cannot resolve the arrow cannot reference the base |
| Copying a `wiser` primitive into the domain plugin | Refuse. Duplicating a base primitive is the defect; referencing it is the pattern |
| Making `wiser` reference the domain plugin | Refuse. The arrow runs one way, and a reverse dependency breaks every install that has `wiser` alone |
| Naming a build-workspace path in any shipped file | Refuse. The reader of an installed plugin has never seen that directory |
| Adding the domain plugin to `wiser`'s catalog | Refuse. `wiser` is not this run's destination, and this skill opens only the single root its authorization names |
