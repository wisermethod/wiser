# Proof procedures

Each section here is applied only from the step of SKILL.md that names it.

## Scope of proof

1. What must this run prove? `<acceptance>` states it: prove that. Before registering cases or thresholds, apply every item in `cases.md` Acceptance. When the plan names a riskiest piece, prove that piece before anything that depends on it, per Risk First in `standards/playbook.md`. `<acceptance>` states nothing the run could fail: ask, and do not run. Before each probe, write down what its answer would change; nothing: do not run it, and name what the claim rests on instead, and judge that on its own. Does the work show that the acceptance must change, because it names a case it did not foresee? Write the amended acceptance beside the original, with the reason, before scoring anything, and score against what was written before the run; never replace the original after the run. Does the acceptance register an expected value for a system's output? Yes: before registering it, read the rule that produces that output, its own title and scope, in the system's source, and derive the expected value for the whole of what that rule computes, not only the part the case is about; the derivation comes from the specification, per step 6, not from the source's formula. Its source cannot be read: take the rule's scope from the system's own published specification, and record that the expected value rests on it. No: go on. Does the acceptance register a population size, or a search of sources the run must not read? Yes: first count each named source's qualifying yield and list it in the record with each case's evidence route, and dry-run the search on a known case from the same kind of source, with the tools that will run it; register only what that showed is reachable. No: go on.

## Record, scratch and writes

4. Does the run write anything besides the record? No: do not create a directory, and do not remove a previous run's directory. Only scratch, made and removed inside one run by a committed script: it is not a run directory and may be removed when that run ends, provided the record names the script's commit, the tested hash and every count read; anything a record cites, or a later reader needs to re-check a result, is not scratch. Never remove a directory this run did not create. Yes, and step 3 named a hash: Give each run a fresh directory named for its hash rather than removing the last, and add a run identifier to the name, so a second run of the same hash never reuses the first one's directory; a directory of that name already exists: choose another identifier, never write into it. Yes, and the tested text is unrecoverable: do not remove the last directory, and name the new one with a run identifier that cannot be read as a commit. When step 2 moved the proof, that directory sits inside the plan's evidence directory.

## Control shapes and assertion checks

- Any control shown able to fail by changing the text under test: make the change reproducible, by a committed script or patch applied to the tested commit, and run the control from it. A change made by hand and restored is unrecoverable, and a control resting on it is not evidence until it is rebuilt that way.
- A mutation control: build both sides with the baseline's serializer, assert an unmutated round trip compares equal, and check the fixture can express the mutation. Show each injected defect changed the output, driven on inputs that reach the path, and discard a control that changes nothing.
- A null control: it proves only refusal; the load-bearing control is a partial input built to pass named rows and fail others, named before the run and checked after.
- An exception test: pair it with the nearest case that must be refused, and count the refusal.
- A new test: one that guards behavior this change adds or repairs fails against the parent commit before it is trusted; one that covers behavior already correct on the parent is shown able to fail by a defect injected as the first bullet requires.
A test that asserts several things in order shows only its first failing assertion able to fail: give each later assertion a defect that passes the earlier ones and reaches it. The named rows do not match the result, a new test did not fail where its bullet requires, or an injected defect changed nothing: that control is not evidence; go back to the control question in Prove a change step 7 of `SKILL.md`.

## Matching tests and fixtures

- A guard: any condition the change adds or alters that selects a path, and any call the change adds that can fail. Test each guard with one independent fixture per arm, a guard with a single refusal arm included, and the arm where a call the change adds fails or answers malformed.
- An instrument with fixtures: run it against the real objects at least once, those it must accept included, deriving its discriminator from the real population and checking the fixture against it.
- A boundary of a rule: test where the rule's two branches diverge, and where a conforming neighbor is refused on both branches the test is only re-proving that neighbor, so move the test to the divergence.
- A disagreement between two sides: Run the repaired side against the unrepaired other and check it reproduces the population's failure, not a third answer.
- A write boundary: write directly, rather than through a producer that refuses either way, load the governing document rather than referencing it, and include an authority that would otherwise permit the write.
- None of these: go on to Prove a change step 10 of `SKILL.md`.

## Instruments, scorers, sessions, probes and reading

- The instrument reimplements the rule it judges: count its lines against that rule's lines and say the ratio. A real tree exists and the procedure can be run on it: replay it. No real tree exists, or the procedure cannot be run on the one that does: keep the instrument, as the next item requires.
- A second scorer will remain: declare it a test double, with an owner for reconciling it at the end of review. No owner: do not leave the second scorer.
- The evidence is a real session: before using it as evidence about a clause, count that clause's distinctive sentences in the transcript against a control; a delivered but unread file is not non-delivery.
- A probe failed to fire: re-read the clause's own locus before narrowing it.
- The rule says the test is reading: use no mechanical check.
- None of these: go on to Prove a change step 11 of `SKILL.md`.

## Text changes

- Copied: prove the words identical after collapsing whitespace, block by block, with a negative control. It did not fail: repair the comparison until it does, and run it again before citing it.
- Inserted into markdown by a script: the file's structure decides where text lands, not the placement prose. Count fence openers up to the insertion point and assert parity, unwrap a hard-wrapped block to the destination's shape, and place a sentence that names its own context, such as a gate above, where that holds.
- Replaced, with before and after known and identical everywhere: back up each file to scratch, assert exactly one stale and no current occurrence per file, write the same replacement bytes in each, assert a one-line diff and an unchanged line count each, and compare every file in full with the bytes expected.
- Several edits by one script: write after each, or re-read and assert the new text is present.
- Carried into new wording: before the source is deleted, a context that did not write the destination compares each source item whole with where it landed. An item that lost a qualifier keeps its source until the destination carries it and the comparison runs again.
- None of these: go on.

## Run and read checks

13. Before checking or reading chained runs, apply every item in `cases.md` Chained runs. Run the checks against the hash step 3 named, and read each result. Which of these is each check? Apply each that fits.
- A test suite: read the test count, not the exit status alone, with colour switched off or its control codes stripped. First run with the code in a staging copy: run it again where the code ships, and replace any assertion only that location makes true with one that holds wherever the code ships. A test that hides a tool sets `PATH` empty, never to the interpreter's own directory. Apply every item in `suites.md`.
- A check a shell runs: run it under the shell that will run it in use. First apply `shell.md` Every shell. Is that shell zsh or dash? Yes: apply each trap `shell.md`, in this skill's directory, lists for it. No: go on.
- A check that reads a side effect of a command: take the exit status of the command whose effect you read, and do not report the previous state as a finding when that command did not run.
- None of these: read the outcome it states.

## Population and fixture counts

14. Does the record report a list of what moved, a total, or a fixture count? Count the population outside any total too, so the two sum to the whole. A list and a total: Compute a list of what moved with the same function as the totals, filtering on the acceptance rule's output rather than a raw label. A list alone: compute it by filtering on the acceptance rule's output, never a raw label. A total alone: compute it from the population under test by the acceptance rule, never carried from an earlier count. Fixture counts against live content: Derive fixture counts from the copy under test, top fixtures up to a target, and never add a fixed number to live content. A fixture count with no live content: derive it from the copy under test, and do not add a fixed number to anything you did not count. None of these: go on.

## Ratchet rules

Ship a ratchet: known failures in a baseline, and a test that fails on a failure not listed and on a listed row that no longer fails.
A generator that writes what it measures is not a ratchet: it refuses a new row and exits non-zero.
The runner is Node: `node --test` runs every file under `test/`, so a generator there rewrites the baseline: keep generators outside `test/`. On Node 25, `node --test` on a directory loads the directory as a module and tests nothing: pass a glob of test files.
The runner is not Node: the ratchet sentences still hold. Read the suite by the section **Run and read checks** of `proof-procedures.md`, in this skill’s directory.
A listed row no longer fails and the ratchet stayed green, or a new failure was written into the baseline by the thing that measured it: the ratchet is not a ratchet; fix it before trusting it.
