# Organize completed batches

Approved workflow: add Organize into project next to completed downloads. Preview finished work and download counts, choose a new or existing project, move with progress, and retry failures while preserving prompts, ordering, and download history. Version 0.9.11.

Approaches: move completed work (selected and approved) or rename its folder (rejected because unrelated work would be affected).

Implementation choices: group saved completed history by generation run, falling back to source folder for legacy queues. Move source images with their completed videos. Missing video IDs must be resolved before transfer. Persist a transfer journal after each server operation; reuse the same destination on retry. Rekey history only after both assets move. Keep completed run items linked to their destination so background follow-up cannot move them back. Block conflicting actions while moving. Show an explicit review before the user presses Move; do not regenerate, rename, or download outputs automatically.

Only known completed history is eligible. No inference of batches from unrelated website media. Existing expiration behavior remains visible; newly created archive projects are not enrolled in automatic deletion.
