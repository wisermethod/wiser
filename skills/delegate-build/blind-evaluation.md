# Blind evaluation

Each section here is applied only from the step of SKILL.md that names it.

## Isolate the build from the cases and key

Build the artifact under test and commit it before any case or any key exists. A builder is isolated only by order, and a case or a key that already exists is something it can read. Nothing reachable from a delegate may reveal what is being measured: build the case roots outside the repository, in this session's own scratch directory, and have the builder refuse a root inside the directory that holds the measurement. A delegate's write boundary does not limit its reads, so an instruction to behave is not the control.

## Brief the judging run

Give every judging run its material inline, forbid commands and tool calls, count those its record of reads holds, which the section **Verify the run’s read boundary** of `blind-evaluation.md` names, and re-run any run that recorded one. Where no record of its reads exists, the count cannot show isolation, and the run is not cited as isolated. Before the judging read, apply `blind-read.md`, in this skill's directory.

## Verify the run’s read boundary

A blind evaluation's run has a read boundary only where a record of its reads proves one; a means that keeps no such record, or a log that records no reads, proves nothing, and the run is not cited as isolated. A Codex run's `stderr.log` records every command it runs as an `exec` entry. A Grok run's folder records no reads, but Grok's own transcript, `~/.grok/sessions/<url-encoded cwd>/*/chat_history.jsonl`, records every tool call with its arguments and every result keyed by call id, and `events.jsonl` beside it times each MCP call. Sweep the transcript of this run alone: the session under that directory that started between this run's recorded start and end, and whose task record, inside Grok's `<user_query>`, holds this brief; none, or more than one: the run's isolation is unverified. Split the file on `\n` alone, since `splitlines()` also breaks on U+2028 inside a record. Sweep every argument and every result as text; where a result's content holds a JSON document, decode that too, with `strict=False`, since it can carry a newline every 2,000 characters inside its strings. A record or a JSON document that still does not decode leaves the run's isolation unverified. Pairing a session's gateway calls, in order, with its `mcp_tool_call_started` times splits a gateway audit window other sessions share.

## Count a judging run’s calls

Where Brief step 3 named a judging run, do its count now, and re-run a run that recorded a command or a tool call.
