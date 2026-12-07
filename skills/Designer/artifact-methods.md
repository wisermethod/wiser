# Artifact methods

Each section here is applied only from the step of SKILL.md that names it.

## Wireframes

A wireframe answers what goes where and why, before how it looks. It is a different deliverable from a designed page, and the two are never swapped: a wireframe request is not designed, and a design request is not wireframed.

| | Wireframe | Designed page |
|-|-----------|---------------|
| Color | Grayscale only | The palette |
| Type | One system font | The selected families and scale |
| Imagery | Labeled placeholder blocks | Real or realistic images |
| Content | Realistic labels and annotations | Realistic copy |
| States | Noted | Designed |
| Job | Validate the structure | Deliver the design |

Four moves. Inventory the content and rank it in tiers: what the page's job requires, what supports it, what can sit lower. Choose a structural pattern and state why: a single column for content and forms, two columns for a sidebar beside a main area, a grid for collections, alternating blocks for a narrative page, a top-and-left shell for data-heavy screens, a hub for a portal. Two that match equally are both stated, with the one that will be written named and why, and confirmed before the file is written. When none matches, ask which of the six, and do not invent a seventh, before writing the file. Write it as one self-contained HTML file with a small grayscale custom-property set, a system font, and no decoration. Then annotate, since the annotations carry what a grayscale block cannot: interaction behavior, content rules, conditional content, and what changes at each breakpoint. Does an onboarding state describe a member's app? Yes: state only the account fact the page can observe, never what this computer has installed; keep install steps reachable for a second computer or a reinstall. No: describe the observed state.

Hierarchy has to survive without color, carried by size, weight, and space alone. Every label is the real thing ("Add to cart", "Unit price"), never "Heading 1" and never Lorem ipsum, and every placeholder block states its aspect ratio and what belongs in it.

## Style guides

One self-contained HTML page, browsable by opening it, with anchor-linked sections: overview (the visual identity and its principles), color, typography, spacing, components, and patterns.

Each section shows the system working rather than listing it. Color: swatches carrying name, value, role, and the contrast result for each pairing that will appear. Typography: a specimen at every scale level with its size, weight, and line height, plus a paragraph at real measure and a heading above body text so the vertical rhythm is visible. Spacing: each step drawn at its size with the context it is for. Components: each one in its variants and states, with its markup beside it. Patterns: the compositions the system expects.

The guide is styled with the system's own tokens, which is what proves they work, and a token the guide cannot style itself with is a finding rather than a footnote. The file opens with no build step.

**A section with no surface to document is named as not applicable rather than dropped or invented**, the same way the section **Accessibility pass** of `validation-checks.md` treats an axis with nothing to run against. A system that governs printed material has no components and no interaction patterns; say so in the section and say what governs instead, and never manufacture a component for a system that has none.

## Brand extraction

Reading back a system that exists but was never written down. Three sources, in order of reliability.

- **The code**, which is definitive: stylesheets, custom properties in `:root`, a Tailwind configuration, theme objects in JavaScript. Read out the colors and group them by apparent role (repeated values are brand, near-grays are neutral, small quantities of red, green, amber, and blue are semantic); the families, sizes, weights, and line heights; the padding, margin, and gap values and the base unit they imply; and the recurring component treatments: radius, shadow, border, transition.
- **The live site**, where the code is not reachable: drive it with `tools/Browser Control/`, reading computed styles off the rendered page with its `execute` command and capturing the pages that matter for reference.
- **A screenshot or a mockup**, where nothing else exists: sample the palette, characterize the type, and judge spacing and component patterns by eye. This source is the least precise, and everything read this way is marked approximate.

The output is the observed system handed to `skills/Design System/` to compose into a specification and token file, together with what was approximate, what was inferred, and what needs a person to confirm. Extraction reports what is there, inconsistencies included; resolving them is a design decision and belongs to a later phase.
