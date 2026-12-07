# Framing the explainer

Each section here is applied only from the step of SKILL.md that names it.

## Video availability

Is the destination a video? No: continue with Step 1 (Frame) of `SKILL.md`. Yes: take this check before resolving its record folder. Skip only when a calling skill took this same check and continued; a folder-only check does not satisfy this provenance check. What establishes how this skill is available? This skill is in this app's own skill list: the plugin is installed, even when the text being followed also came through `load_skill` or `read_skill_file`; with a folder attached, continue; with none, use the folder prompt: "This needs a folder to keep the work in. Attach one to this chat, then ask again." The text came through the Wiser connector's `load_skill` or `read_skill_file` and this app's own skill list holds no copy of this skill: use the sentence: "You're connected to Wiser, but making a video also needs the Wiser plugin and a folder on your computer, because the footage and the edit stay on your machine. It takes a few minutes to add: https://account.wisermemory.com/install" Cannot establish either: ask nothing about installing and use the folder test alone; with a folder attached, continue; with none, use the folder prompt. The served `Plugin:` label and `find_skill`'s description do not establish what this app has installed. Say the sentence or the prompt only if no plugin sentence or folder prompt has already been said in this chat; otherwise stop without saying it. On any missing path, stop: attempt no workaround, offer no cut-down version, and start none of the work in chat.

## Audience, approver and footprint

**Who is it for, and what must they take from it in five seconds?** The audience in a phrase, and one sentence. The brief states them: record them. It does not: write them from the material and the place the piece sits, and record them as the run's own; the approver sees them in Step 6. The still and any load timeline carry that sentence; it never depends on a response the visitor may not trigger.

**Who approves the words and anything illustrative?** The brief names one person: record that name. It names no one: the requester. It names more than one, or a group or a role: ask which person.

**Where does the piece sit, and what is its footprint?** The brief or `<destination>` says where it sits: on a page, the section it fills, adds or replaces; on a deck, the slide's position and whether it adds a slide or replaces one. Said: record it. Not said: ask. In a video, it sits in the caller's frame for the duration handed over. The footprint is that section, that one slide, or that frame and duration. Everything outside it, the page's title and other sections, a deck's other slides and its shell, a video's other scenes, its narration and its assembly, is not this skill's to change. A change this run would make there is a note for that page's, deck's or video's owner in the delivery record, not an edit.
