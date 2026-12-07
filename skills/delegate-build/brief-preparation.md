# Brief preparation

Each section here is applied only from the step of SKILL.md that names it.

## Write the brief

4. Write the brief. It names every file the delegate must read or change by absolute path, states `<objective>`, states `<targets>`, and states the acceptance. It names where the delegate writes any evidence or record the work asks for, inside `<targets>`, and says that the delegate does not edit the plan: this session, which owns the plan, reads that evidence and updates the plan. It authorizes no deploy, no external message, and no write outside `<targets>`. It tells a builder to read the relevant files first, run the checks the work needs, fix what it breaks, leave folder layout as it stands, and not print, copy, or commit the contents of a `.env` file or of anything under a root named memory. A brief a script assembles from a template splits it on the marker's whole line, such as `\nTEMPLATE BEGINS\n`, never on the bare marker string.

## Non-review output contract

For a task that is not a review, put the output contract at the top of the brief and again at the bottom, and prefer a shape a script can check, such as fenced JSON or required headings. Where the brief required that shape, check the reply against it before using the reply.

## Build headings and brief checks

For a build, the headings name what changed, how it was checked, what could not be done, and what remains open. Before sending a build brief, apply `brief-checks.md`, in this skill's directory.

## Constraints and the required action

A constraint written as do not do something also names the one step still required. Where a preamble forbids what the task needs, such as contacting external services when the task is to read public pages, the brief says that reading them through the named actions is part of the task. The brief tells the delegate to report what it did, and you read that report against the required step.

## Subagent Runner context and diff

Where the delegate runs through `tools/Subagent Runner/`, that tool refuses attached context over 200,000 bytes before starting, and its `--diff` attaches only the working-tree diff, which is empty once the work is committed. Name each diff and each changed file by absolute path in the task, and attach only short records.
