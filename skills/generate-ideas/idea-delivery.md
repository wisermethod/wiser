# Idea cards and delivery

Each section here is applied only from the step of SKILL.md that names it.

## Delivery contents

The cards, in ranked order, then the first sort. Then the fields explored on a deep run, or the one look's sources on a general run, and the operator each idea came from. Then the ideas dropped as found, and each idea reworked after a found label with the card it became, each with its label, the work found and the bounds, as returned. Then the ideas left out for a constraint or a type. Then the gaps. Then the notes: a run calibrated from the request alone, a destination not named, a review the member declined. Then the date. Then the next steps, by path.

## Prior-work gaps

Where any Prior Art Check ran, the gaps name both declared gaps of `skills/prior-art-check/` once, in the words its bounds use: patents not searched; academic work searched through web search's paper results only. A general run, or a deep run whose checks did not run, says instead: prior work was not searched. A card that carries returned bounds may already contain those words. The gaps section does not define them again.

## Dates and sourcing

The date is absolute, `YYYY-MM-DD`, per Dates in `standards/conventions.md`. Any quote, and any fact about a person, carries its source and its register per Sourcing Registers in `standards/conventions.md`. A figure is labeled per Evidence Labels in `standards/conventions.md`. A figure, or a cited paper, that no run of this skill read is not stated.

## Idea card template

The card, one per idea, the same fields in the same order. Fill the placeholders. Do not add a field, and do not drop one. The prior-work field is exactly one of the five fillings.

```markdown
## Idea
<one or two plain sentences>
## Origin
Field: <the field the idea came from>
Operator: <a transfer, b connect, c invert, d extend, e recombine; both names when the merge kept two>
## Why it is not obvious
<plain reason; do not call the idea novel or new>
## Prior work
<checked deep run: the label, the bounds and the Unread list, copied unchanged as skills/prior-art-check/ returned them; where that return includes a cited work, copy it unchanged between the label and the bounds>
<deep run past the cap: Not checked. The cap of 10 Prior Art Check runs in one deep run, re-checks included, was reached before this idea.>
<deep run whose return matched no label: Not checked. The return matched no label. Quote the return, and do not apply a label.>
<deep run confined by the member: Not checked. The member's constraints confined this run to their own material, and the check searches the web.>
<general run, this sentence and nothing else: Not checked against prior work. The look at the topic was not a check of this idea.>
## Cheapest test
<the cheapest test that would tell the member something; this skill does not run it>
## What would kill it
<the condition that would kill the idea>
```

## Delivery template

The delivery after the cards:

```markdown
# Generate Ideas
Run: <deep or general>
Topic: <topic>
## Cards
<cards in ranked order>
## First sort
<a first sort the member finishes, one per type in the order asked, each placement judged from a read text or marked Estimated: judgment; the member picks>
## Fields
<deep: fields explored, and the operator each idea came from>
<general: the one look's sources, tagged as skills/external-research/ tagged them, the operator each idea came from, and the sentence: The look at the topic was not a check of any idea.>
## Dropped as found
<each dropped idea, and each idea reworked after a found label with the card it became, with its label, the work found and the bounds, copied unchanged as returned, or none>
## Left out
<each idea dropped for a constraint or a type, with that reason, or none>
## Gaps
<where a check ran: patents not searched; academic work searched through web search's paper results only>
<general, or no check ran: prior work was not searched>
<any further gap this run hit, or none>
## Notes
<a run calibrated from the request alone, a destination not named, a review the member declined, or none>
## Date
<YYYY-MM-DD>
## Next
<each path from the next-step decision>
```
