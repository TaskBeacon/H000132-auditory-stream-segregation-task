# Genuine initial validation failures

- Initial scoped TypeScript run flagged an optional stage context access in the new test. Corrected to optional access; source-inclusive archived config passes.
- Initial Vitest config used Windows backslashes in its absolute test glob and skipped the task suite. Corrected path normalization; the archived config actually executes the six task tests.
- First actual task-suite run timed out on deep object comparison of large WAV buffers. Replaced with native Buffer.equals, retaining exact byte comparison rather than relaxing it.
- The actual ExecutionRecorder test exposed a real final-summary defect: final trial state omitted its condition metadata before reduction, creating an undefined condition group. The task finalizer now supplies snapshot.condition when combining the final row. Recomputed complete summary matches all24 reduced rows. Initial failing log is retained.
- These failures did not change the canonical experimental protocol or weaken an assertion.
- The first real cold production-browser run rejected all13audio decodes and never mounted Start. YAML-relative paths resolved relative to the emitted JS bundle and returned the Vite HTML fallback. Added explicit literal new URL mappings for all13canonical WAVs, so Vite includes them in production. Retained actual downloaded audio-initial-decode-failure.json. Rebuilt bundle contains all13exact canonical SHA256s; cold reload successfully decoded every file before Start, with zero source starts. Canonical YAML and WAV bytes remain unchanged.
