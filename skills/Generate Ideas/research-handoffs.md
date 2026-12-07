# Research handoffs

Each section here is applied only from the step of SKILL.md that names it.

## Deep Research handoff

Run `skills/Deep Research/` by name on the topic. Hand it what its Inputs declare, and do not restate its phases. Its Scope phase plans the workspace inventory through `skills/Internal Research/` wherever the owning root could hold work on the topic, so this skill does not scan the workspace itself. Do not set a gathering depth; its Inputs own the default. Name this skill as the consumer, so the return is the structured artifact its Reference, The report, gives a downstream skill. Do not restate that shape. Ask for the bottlenecks in order of how much each holds the field back, each with its basis, so step 4 can keep the first five. The question and where the result is going are named with the request, as those Inputs require.

```xml
<research_request>
  the topic, and the ask: the field's current state; its open bottlenecks, in order of how much each holds the field back, each with its basis; the assumptions the field holds; its open questions; and where it is heading
</research_request>
<scope>
  consumer: skills/Generate Ideas/
  constraints: from the member, when any
  question: the field's current state, its open bottlenecks in order, the assumptions it holds, its open questions, and where it is heading
  where it is going: the field map for this skill's deep run
</scope>
<source_material>
  what the member supplied, when any
</source_material>
```

## Standard-depth External Research handoff

Run `skills/External Research/` by name once per bottleneck kept, at Standard depth, as its Depth table defines that depth, with one query per named field for the mechanisms that work in it: at most three queries a run. Hand each run what its Inputs declare. A structured request is the shape that selects orchestrated mode, so the package returns to this caller. Do not restate Gather, tagging, or the Depth table.

```xml
<research_request>
  queries: one per named field: which mechanisms serve the bottleneck's purpose in that field
  depth: Standard
  question: which mechanisms work in the near, middle, and far fields for the purpose the bottleneck named
  where it is going: this skill's neighbour-field map
</research_request>
<scope>
  depth: Standard
  in: mechanisms that work in the three named fields
  constraints: from the member, when any
</scope>
<source_material>
  the bottleneck as the map stated it, when the map stated one
</source_material>
```

## Quick-depth External Research handoff

Run `skills/External Research/` by name once on the topic, at Quick depth, as its Depth table defines that depth. One invocation. Hand it one structured request, the shape that selects orchestrated mode, so the package returns here, with the member's constraints in `<scope>` and what the member supplied in `<source_material>`. Where the constraints confine the run to the supplied material, the look reads that material and searches nothing. Its sources are tagged as External Research tags them. Do not restate that tagging. This look is not a check of any idea, and the delivery says so.

```xml
<research_request>
  queries: one query, the topic
  depth: Quick
  question: what is in view on this topic, as background for ideas, not a check of any idea
  where it is going: this skill's general-run delivery
</research_request>
<scope>
  depth: Quick
  constraints: from the member, when any
</scope>
<source_material>
  what the member supplied, when any
</source_material>
```

## Candidate pack and operators

Five operators. Each produces several candidates at once, at least three, distinct from each other. Each candidate states its purpose, its mechanism, its setting and audience, which are the topic's, and how its success is judged, and names by address each source in the pack it drew on. Each operator receives the same pack and does not receive another operator's output. The pack is the framed topic, the types, the constraints, and either the map with the neighbour fields (deep run) or the one look (general run).

The operators are:

- a, transfer. Transfer a mechanism that works in a neighbour field to a bottleneck in the topic.
- b, connect. Connect two bodies of work that serve the same purpose and rarely meet.
- c, invert. Invert an assumption the field holds.
- d, extend. Extend where the field is heading one step further than it has gone.
- e, recombine. Recombine parts of existing approaches into one not yet tried.

## Prior Art Check handoff

Run `skills/Prior Art Check/` by name on each surviving idea. Hand it what its Inputs declare: the idea, its type, and as `<source_material>` what the member supplied, with every source the idea named in step 5 as drawn on: its excerpt where the map or the package returned one, and otherwise its address, which External Research then reads as a supplied source. A work this run already read is compared rather than lost. The labels are that skill's. Their meaning is its `## The Label`. Do not define them here. The result comes back to this skill as the caller, per that skill's Delivery, and this skill carries it to the one gate in step 8.

```xml
<idea>
  the surviving idea, in the words the merge kept
</idea>
<idea_type>
  research hypothesis, business, content angle, or general
</idea_type>
<source_material>
  the member's source material, when any was supplied, and the sources the map and the neighbour packages read that this idea drew on, each with its excerpt or, where none was returned, its address
</source_material>
```
