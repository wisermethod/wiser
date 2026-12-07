# Sweep procedures

Each section here is applied only from the step of SKILL.md that names it.

## Read the search results

Sweep by stem plus an entity anchor rather than a list of expected wordings, and accept the larger count.
A grep locates candidates; read each for polarity, and read claims about what a run concluded rather than count them.
Use `command grep` with a hitting control.
A zero-hit search proves only that it ran: re-read by what each passage does, sweep whitespace-insensitively, stop only at zero, and open any line that says a fact is carried elsewhere.
Read the exit status for what it means: for grep, 0 is matches found, 1 is none found, and 2 or more is an error. The hitting control hit, and the population search ended 0 or 1: its count is a result about the population. The hitting control missed, or either search ended in an error: the search proved nothing; fix it and run it again, and do not record that zero as a pass.

## Show the sweep read the bytes

A sweep's control term comes from the exact bytes swept; a negative control plants the pattern into a copy.
A validator asserts the exact expected population, its header, its column count and its full key set, first and as loudly as the property.
Is the check bounded by time? Yes: scope it to session start, with a liveness control, a file certainly written inside the window, and a discrimination control that returns nonzero where it should. No: do not add a time bound to make the check pass.
A sweep that fails prints `SWEEP FAILED`, never `echo clean`: a sweep fails on an execution error or when the property does not hold, and grep's status 1 on a clean absence search is neither.
Collapse wrapped prose, print the population and byte counts, check a quoted count a second way, and say whether a count is of lines or hits.
The negative control did not fire, the population assertion failed, or the two ways of checking a quoted count disagree: the sweep is not evidence; fix the failing part and sweep again.

## Self-sweep the checker

Write a checker so a sweep over the checker itself fires: build a planted character by a call such as `chr()` rather than by typing it, keep alternations as raw strings or otherwise unescaped, and probe every pattern against a string it must match before trusting a zero.
When the enforcement under test refuses the detector, that is the mechanism working: assemble or escape the pattern.
The self-sweep did not fire, and the enforcement did not refuse the detector: do not trust a zero from that checker.
