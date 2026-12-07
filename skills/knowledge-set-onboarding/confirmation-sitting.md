# Confirmation sitting procedure

Each section here is applied only from the step of SKILL.md that names it.

## The confirmation sitting

**Before the sitting.** Locate quotes and run the independent audit at the chosen close intensity under `skills/onboard-root/full-path.md`, including core, then integrate findings before the sitting. Wiki: read cited sources again to locate the precise claims, and record the read-back count; both core and full receive the required independent pass. Databased: write `canon.md` in the shape shown under **Databased canon format** in `confirmation-sitting.md`. Each canonical entry needs a quote of at most 40 words in a corpus file. An interview acceptance without a quote stays Candidate. Re-open every cited source and locate the quote, correcting or dropping entries that fail. Graph: the proposed catalog is `reports/proposed-canon.md`, with located quotes. New corpus material returns through Phase 3.

**Pace.** Every wait is one question, including a re-ask. After the fifth question, offer to continue, stop, or resume later, and wait for that answer before asking a sixth. The offer is uncounted and resets the count, so a sitting of twelve questions carries two offers. A re-ask that would be the sixth question comes after the offer, not before it. Turn 0 is not a question.

**Decision words.** An answer is read against the question that was just asked, never against a later one. An answer that does not decide the current question re-asks that question once; it never jumps ahead to the keep question, and it never skips a conflict or a probe. A keep is the decision word keep, confirm, or a named list of pages or items to keep. "looks fine", "ok", "yes" to a non-keep question, a nod, or silence is not a decision; re-ask once, then defer.

Keep (Turn 4): "keep", "confirm", "keep all", "keep the list", or a named list, on exactly the scope restated in the question, less anything already held or dropped. "drop X", "hold X", "not X", "later on X", with or without a keep word: X is dropped or held; a batch keep of the rest stands only if a keep word was also spoken. "no" is not a keep; ask what to drop or hold; if nothing is named, deferred. A second answer to the keep question with no decision word is deferred.

A conflict (Turn 2): "both, attributed", "open", "the first", "the second", "hold" is that disposition, recorded in the words given. "yes", "ok", "fine", or silence is not a disposition; ask that conflict again once, then hold it open.

Catalog or probes (Turns 1 and 3): any answer is recorded as given; a named gap or doubt becomes an item with an owner. Neither turn can produce a keep.

Any turn: "later", "defer", "not now", "stop" stops the sitting here; nothing is recorded as kept; the sitting record says what was reached.

Record (Turn 5): "yes" to "Record this as NAME, DATE?" confirms the record line only. It never stands in for the keep word, which must already have been spoken. A different name or date is used once the date is an actual date. "no", or a refusal: nothing is filled; the sitting record notes that a keep was spoken and the record line refused; the outcome is deferred.

The name is the human's own; the date is the actual date of the sitting. Propose both and wait. Never write either from a recipe field or a prior record.

Scope accumulates. Every hold, drop, or chosen reading given at Turns 1 to 3 is carried into the keep question, which is constructed from them: the count less the holds, each held item by name, each conflict as decided. A keep word then applies to that constructed scope. A reversal must be spoken and is confirmed back before it is recorded.

**Resume.** A sitting that stopped or was deferred resumes with Turn 0 again, briefly, then say what was already decided and what is pending, and continue at the first pending question. Re-establish the name and the actual date at the resumed Turn 5; a date from the earlier sitting is never reused. The sitting record of the earlier sitting is not overwritten: a resumed sitting on a later day writes its own dated file, and a second sitting on the same day appends a dated section to that day's file.

**Turn 0: Open.** Say the set name, memory option and backend, kind, close intensity, and the session permission already on the recipe. One sentence on what this sitting ends with: for wiki, which pages are kept; for databased and graph, whether the proposed canon is confirmed, and by whom. One sentence on what the sitting will not do: wiki will not fill `canon_confirmed`; databased and graph will not promote or write Canonical during the sitting. Wait for nothing. Do not compare with another set or backend, name a file to open, or use a count from another set.

**Turn 1: Catalog.** Say the themes as one spoken list with the count under each; where a compile organized by chapter rather than theme, the chapters with the count under each. The totals: pages, or ideas, entities and links, and anything held back with its reason. Then the load-bearing sample: at core, three cited reads for wiki, or five ideas for databased and graph, chosen by the Knowledge Expert Job 2 order, recurrence first, each spoken as the name, the definition, the located quote, and its corpus lines. At full, every coverage head, one at a time, still under the five-question pace, per Phase 7. Wait for whether anything is missing that they expected the set to give them. A named gap goes to the sitting record as an owner-named coverage item; it does not stop the sitting. Do not send them to an index or packet, claim the catalog is complete, or use a count from another set.

**Turn 2: Conflicts, one at a time.** For each open conflict, Disputed Status block, or unresolved interpretation question: both sides, each as its quote and its corpus location spoken in line numbers, and the Knowledge Expert recommendation with its one reason. A wiki Disputed block that carries no per-side quote is spoken as the block's own text plus the page's locator lines, and say that the page, not a quote, is the evidence. The dispositions on offer: keep both, attributed, with the conflict open; choose one side; hold the item back. Wait for the disposition, in words, one conflict at a time. Each conflict is one question. Do not resolve a conflict the human did not give, send them to decide in a file, or speak a CONTRADICTS edge or a merged node as if it existed.

**Turn 3: Pass and miss.** Say what the compiled set can already do, as probes run now or already recorded, each labeled with its status, sized by `close_intensity` per Phase 7.

- One located hit: a practitioner question, the item returned, its quote, its rank where the path ranks. Labeled Unverified for databased and graph, because nothing is Canonical yet. For wiki, the passage spoken is the one that answers the question, not only the page's located passage.
- One uncovered question, and that the answer is Not available per `standards/conventions.md` Evidence Labels. Name the kind of lookup that ran: for databased, that the tool still returned items and relevance was judged in the sitting, so the items are not an answer and are disclosed; for graph, whether it was an exact-name MATCH or an embedding query, and that an exact-name miss establishes only that no node carries that name.
- For graph, each MATCH probe with its result, and, where the recipe is `retrieval: embedding` and a paraphrase probe was recorded, that probe as recorded: the query verbatim, its expected items, the returned rows with rank and score, and whether it hit or missed; a miss is said to be a miss and stays one. A Cypher-only recipe has no embedding probe, and the turn says so rather than inventing one.
- The dated-item limit, once: temporal filtering is absent, dated rows stay, no filtered pass is claimed.
- For wiki, the lint count and the one cited read the human is asked to judge now, spoken with its page and passage.

Wait for whether what passed reads as right, and whether the miss changes what they want to keep. One question. Do not rewrite a miss to the node name and re-run it as a hit, speak `healthcheck --eval` as if it had run, compose an answer from the model's memory to fill an uncovered question, or name a retrieval-rows file as the interface.

**Turn 4: Keep.** Say the keep question in full, constructed from what was decided at Turns 1 to 3: the count less any holds, each held item by name, each conflict as it was decided, and any conflict still open named as open. For databased and graph: keep the N ideas and M entities as listed, less X which they held, with the conflict on Y kept both ways and open, or name what else to drop or hold. For wiki: keep the N pages, less X which they held, with Y still Disputed, or name pages to drop or hold. Wait for a decision word. One question. Do not ask to go ahead, record on silence, or let the outcome ride on an objection not made.

**Turn 5: Record.** Say the record line: "Record this as NAME, DATE?" with the human's name and today's date. Then, after the confirmation, where the record went: the sitting record path, and for databased or graph the `canon_confirmed` field, or for wiki the log entry. Then the five-question offer if it is due, or the close. Wait for the confirmation of the record line. One question. Do not write a name or date the human did not confirm, or say Confirmed when the word given was not keep.

**Wiki record.** Kept pages go to `wiki/log.md` as an append-only entry naming the pages, the human, and the date; the index note changes from proposed to kept; the sitting record is written. An owner's reading on a Disputed page goes into its Status block undated, because a date on a page is a literal lint expects to locate in the corpus; the date lives in the log and the sitting record. Wiki never fills `canon_confirmed`.

**Databased record.** On an explicit keep with the confirmed name and actual date: first reconcile `canon.md` to the exact accepted scope, moving every held or dropped idea, entity, alias, and typed link out of the Canonical tables into Candidates held back with the reason "held by NAME, DATE", and check that no held or dropped identity remains in those tables, because `promote --from-canon` promotes every row they hold and reads no sitting exclusion; then write `canon.md` Confirmed by that name and date, and write `set.yaml` `canon_confirmed` with that name and date. Each conflict the human decided gets its disposition in the words given in the item's Decision `note` and in `canon.md` Conflicts; the item moves to `review/decided/` only when the disposition names a tool action, per Knowledge Curation Review, and a conflict kept both ways and open stays under `review/conflicts/` with the note. Held-back items stay held back unless named. `promote --from-canon` runs only after the record and only when the human says apply; recording and applying are two steps per Knowledge Curation Review. Then `review-pass`. A partial decline or a deferred sitting leaves a provisional canon.

**Graph record.** On an explicit keep with the confirmed name and actual date: write a Confirmed line on `reports/proposed-canon.md`, and write `set.yaml` `canon_confirmed` with that name and date. No promote command exists; Candidates stay Candidate; the record is the confirmation. Without a keep, retain a provisional state.

**Sitting record.** Every backend writes `reports/sitting-YYYY-MM-DD.md`: the set, backend, close intensity, who sat, the date, each question as asked, the words answered, the outcome, files changed, what was deferred and what the five-question offer returned. A sitting that ended in defer or stop still writes this file. A second sitting the same day appends a dated section.

## Databased canon format

```markdown
# Canon: <set>

**Kind:** <kind>   **Owner:** <name>   **Confirmed by:** <name>, <YYYY-MM-DD>   **Close intensity:** <full | core>
<For a domain set: the authority disclaimer, one paragraph.>

## Canonical ideas
| Idea | Definition | Domain | Quote | Source | Register |
|------|------------|--------|-------|--------|----------|

## Canonical entities
| Entity | Type | Aliases | Quote | Source | Register |
|--------|------|---------|-------|--------|----------|

## Typed links
| From | Relation | To | Quote | Source |
|------|----------|----|-------|--------|

## Candidates held back
<entries the interview did not settle, each with its quote and the reason>

## Out of scope
<what the owner excluded, so a later session does not re-propose it>

## Conflicts
<each pair that cannot both hold, both quotes, both sources, and the owner's disposition or "open">
```
