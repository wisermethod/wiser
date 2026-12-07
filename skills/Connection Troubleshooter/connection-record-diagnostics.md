# Connection record and teardown diagnostics

Each section here is applied only from the step of SKILL.md that names it.

## Incomplete teardown

- `teardown_incomplete`: a `disconnect` ran and did not end with the credential gone. **Nothing local was removed.** Retained rows are unchanged recovery metadata and **may be stale**: neither their survival nor a `teardown_incomplete` proves the credential is still present or still usable. `binding_denied_after_revoke` is the clearest case, where the credential is definitely gone and the rows are kept anyway, but a row can also outlive a revoke whose confirming check never landed. Read `steps` for what each call did and `provider_status` for what the provider says now. `not_absent_after_revoke` means the credential is still there; `absent_but_teardown_failed` means the provider reports it absent but the teardown's own last step failed, which is deliberately treated as ambiguous rather than as success; `no_teardown_evidence` means the adapter reported no steps at all. **Each reason has one next step, not a choice**: `not_absent_after_revoke` means the provider says the credential is still there, so the step is to retry `disconnect` once; `absence_unverified` means the check could not be made at all, so the state is unknown and the step is to check at the vendor rather than retry; `no_teardown_evidence` means the adapter reported nothing, so the step is to revoke at the vendor by the route that connector's `auth.md` names; `absent_but_teardown_failed` is the ambiguous one, where the provider says gone and the teardown's own last call failed, and the step is to check at the vendor whether the credential is really gone before doing anything else, because retrying acts on an unknown state. **Do not tell a person to remove records by hand**; nothing outside `disconnect` removes one.

## Disconnect confirming read failed

- **A `vendor_error` carrying `op: disconnect` is the confirming read failing, not the teardown.** The revoke may well have happened; what could not be done is asking the provider whether the credential is gone, so nothing local was removed. `steps` says what the teardown itself did and `teardown_error`, when present, carries the teardown's own failure rather than this one. The next step is to run `disconnect` again once the provider is reachable: it is safe to repeat, because it removes nothing without a fresh absence reading. **Do not report the credential as still connected**; its state is unknown.

## Orphaned record without privilege or provider

- **A `denied` carrying `orphaned_record_without_privilege` or `orphaned_record_without_provider` is about the record, not the caller's role.** The connection row outlived whatever declared it and carries metadata no manifest ever validated, so the gateway cannot establish what it may do or which provider it belongs to and refuses rather than guessing. Either tool can answer this way, `disconnect` or `connect_status`. **Do not suggest a different role and do not invent the missing value**; a role change cannot fix a row that names nothing. Report the field the answer names, and that clearing this record needs somebody who knows what it was.

## Orphaned connection record

- **A `needs_connector` carrying `reason: orphaned_record` came from `connect_status`.** Nothing declares this service and module any more. The row has been refreshed to what the provider says (`provider_status`). There is nothing to connect. If you want the row gone, `disconnect` is the only tool that removes one, and it cannot remove a row whose account answers 404: that is the open limit `absent_but_teardown_failed` names.

## Orphaned status unreadable

- **A `needs_connector` carrying `reason: orphaned_status_unreadable` is an orphan whose status could not be read**, because the provider answered nothing a status can be taken from. **It carries no `provider_status` and the row was not refreshed**, so whatever it reads is as stale as it was before the call. Do not report the row as checked. **This particular answer wrote nothing**, which is why the row is unchanged; a later `connect_status` that does get a reading will write one, so do not read this as the orphan path never writing. The step is to run `connect_status` again.

## Orphaned local file record

- **A `needs_connector` carrying `reason: orphaned_local_file_record` is the same kind of row, for a local file.** The path and variables lived in the missing manifest, and guessing them would report a status for a file we never located. Do not invent a path. There is nothing to connect.

## Record removed or rebound during the check

- **A `reason` of `removed_while_checking` or `rebound_while_checking` means the row changed underneath the call, and the two need different answers.** `removed_while_checking`: the record was taken down while the provider was being asked, which is what `disconnect` does, so the record is gone and that is the outcome. Say so and stop; **do not reconnect**, because a removal is usually what somebody just asked for. `rebound_while_checking`: the service and module now point at a **different** provider account than the one the reading was taken against, so **the status in hand belongs to the old account and must not be reported against the new one**. The step is to run `connect_status` again, which reads the binding that is there now.

## Completed teardown

- **A `disconnected` answer means the teardown finished; `credential_revoked` says what it established.** `yes` means every step the adapter reported succeeded. **`unknown` means the provider's record of the credential is gone and an earlier step failed**, so the credential itself may still work at the vendor; the local rows are correctly removed either way, and the next step is to revoke at the vendor by the route that connector's `auth.md` names. Do not report `unknown` as a completed cutoff. A value that is neither `yes` nor `unknown`: stop and name the value. Do not report a completed cutoff, and do not revoke.

## Nothing to disconnect

- **A `needs_connect` carrying `reason: nothing_to_disconnect` came from `disconnect`, not from work that needs a grant.** It means this machine holds **no recorded provider account that this call could disconnect**: either no row at all, or a row carrying no account id, which a `local-file` connection checked by `connect_status` without a prior `start_connect` can be. Do not report it as nothing being recorded, because an ACTIVE row may well exist. **Do not route it to Connect Account**, which would reverse what the person asked for and could hand them a fresh grant. Say there is nothing recorded here to disconnect, and say that this is a statement about the local record and not about whether a credential still exists at the provider; checking that is a vendor visit.

## Binding denied after revoke

- A `disconnect` `teardown_incomplete` with `reason: binding_denied_after_revoke` means the credential **was** revoked and the local rows were kept, because a module bound to it became denied while the provider call was in flight. **Those rows are now stale and may still read ACTIVE**: they are kept for recovery, not because they are true, and the teardown's answer is what to believe. Name the module the answer carries and stop; the policy has to change before a second `disconnect` can clear them.

## Bound module denied

- A `disconnect` `denied` with `reason: bound_module_denied` is not about the module the caller named. One credential backs several modules, and the policy denies tearing down one of the others. Name that module, which the answer carries, and stop.
