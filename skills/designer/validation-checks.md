# Validation checks

Each section here is applied only from the step of SKILL.md that names it.

## Intentional Choice Check

- **Intentional Choice Check.** Point at any element and state its job in one phrase and the reason behind its value. "It looks nice", "it is modern", and "standard practice" are not reasons. An element whose reason cannot be stated is redesigned until it can; if it still cannot, remove it unless the brief requires it, in which case it stays and the missing reason is a finding for the ship-gate review in Phase 5 of `SKILL.md`.

## Distinctiveness Check

- **Distinctiveness Check.** Scan the artifact against the Prohibited Defaults Taxonomy in `experts/Creative Director/EXPERT.md`, the list's single home; it is dated and it changes, so read it rather than working from memory, and replace each match with an intentional alternative. A match the brief fixed or Phase 2 chose as the justified signature is exempt: a deliberate, stated choice on an axis the brief or direction settled is a decision, not a default, and the check records the justification instead of replacing the choice. Then run the same-prompt test on the whole direction: work through a generic version of this brief and see where it lands. Landing in the same palette, pairing, and layout means the direction is a default rather than a decision. Revise what fails, and state what changed and why. Where the artifact documents or extends a system that already shipped, a match inside that system is reported to its owner as a finding rather than replaced: a deliverable that documents a system never quietly rewrites it.

## Accessibility pass

Six axes, run over the artifact before it goes to review. Contrast thresholds live in Contrast Requirements of `skills/color-palette-design/SKILL.md` and are not restated here. The Accessibility dimension of the Audit in `experts/Creative Director/EXPERT.md` remains the reference for how those thresholds combine with focus, target size, color independence, and motion in a full review. An axis with no rendered surface to run against, as with an extracted system or a tokens-only delivery, is named as not applicable rather than silently skipped.

- **Contrast.** Every text and background pairing that will appear, and every interface element against what sits next to it. Compute the ratios rather than judging by eye; the computation belongs to `skills/color-palette-design/`, run by name, and the pass thresholds are that skill's Contrast Requirements.
- **Focus and states.** Every interactive element carries the states its type needs, and a focus indicator that is visible, distinguishable from hover, and not carried by color alone.
- **Target size.** The visible mark may be small; the hit area may not. Padding extends it.
- **Semantic structure.** Headings descend without skipping a level, lists are lists, a button is a `<button>` and a link is an `<a>`, navigation and main content sit in their landmarks, every input has a real label rather than a placeholder standing in for one, images carry alternative text (empty for decorative ones), and tables carry scoped headers.
- **Color independence.** Status, form validation, chart series, and links inside running text each carry a second cue.
- **Motion.** Animation honors a reduced-motion preference, nothing autoplays without a way to stop it, and nothing flashes. A piece made by `skills/animated-explainer/` is held instead to The accessibility floor in that skill's `build.md`, which says when a loop carries a pause control, and under which a once piece plays once and holds.

Group the findings blocking, then major, then minor, each naming its location and its fix, which is the order the review expert works in, so the two lists merge instead of competing.
