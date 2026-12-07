# Corpus sources by kind

Apply in Phase 2 when gathering the corpus for the recorded kind.

| Kind | How the corpus is gathered |
|------|----------------------------|
| Book | The owner supplies the files. Convert PDF or EPUB to UTF-8 markdown or text before chunking or compile. Keep the original in `corpus/originals/`; the conversion uses `templates/corpus-header.md` and its Source names the original. One file per book or per chapter, named descriptively |
| Blog or website | `tools/Content Harvester/` takes a request naming the feeds and pages and returns ranked candidates. Put the candidates to the requester: which to include, which to drop, which it missed. The selected addresses go to `skills/External Research/` inside `<source_material>` to be read and tagged; each page's text is saved into `corpus/` as one file with its address, title, retrieval date, and `source_type` in a header. Where the host has no fetch capability, the owner supplies the pages |
| Domain | Primary sources first, per Phase 0. Where research was chosen, `skills/Deep Research/` runs it; its report's source index names the documents, and each primary document is fetched and saved as above with its register. The report itself goes into `reports/`, never into `corpus/`: it is research inference, and the canon is grounded in the sources it points at. Where research was declined, the owner supplies the primary documents and nothing is searched |
| Mixed | Each part by its own row, and the recipe's `node_sets` name the parts |
