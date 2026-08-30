# Canonical alignment boundary
Canonical T000132 Python task. H000132 is a source-only browser port loaded by shared PsyFlow Web08041fd or newer; no app shell or per-task dependencies.
| Area | Alignment |
|---|---|
| Materials | config.yaml byte-identical;13WAVs byte-identical; same Chinese SimHei instructions |
| Conditions | 2blocks×12, exact Python-compatible BlockUnit seeded order132031+i |
| Readiness | Space→2s sample→1 accept /2 repeat /3 or60s timeout stop;max3; no experimentalrows if failed |
| Trial phases | fixation4s→listening4/12s→report1/2 up to5s→saved0.4s |
| Outcome | Subjective stream_count/two_stream/missing_response/report_rt_s; no accuracy |
| Summary | Per-condition valid denominator; no threshold fit |
| Export | One reducedrow per experimentaltrial; startup/readiness stays raw; native separate readiness sidecar |
| Browser differences | Shared fullscreen/start/abort/export shell; no physical triggers; wall-clock onset is not acoustic onset |
| Audio preloading | Await public strictpreload of all files before mounting Start. Requires WebAudio; fetch/decode failures reject. Start user gesture resumes context. No muted warmup/private cache access |

Native WAV buffer play is scheduled via flip callback; web buffer play follows an asynchronous resolved-cache callback. File timing is identical; software stage onsets and device output latency are not asserted identical or hardware calibrated. In the actual synthetic browser run, cached source starts followed software listening onsets by at most0.4ms. AudioContext stop timing preceded nominal buffer end by up to10.67ms for some buffers, entirely within the encoded final silence; all nonzeroPCM samples were covered and all26sources emitted ended events. These are software observations, not an acoustic timing guarantee. Canonical final silence and phase durations were not modified.

No shortened public protocol. Synthetic browser response/export tests are not hearing/perceptual observations. Fine-grained TASKBEACON_ORG_DISPATCH_TOKEN must grant TaskBeacon/psyflow-web Contents:Read and write (Actions:write alone insufficient), with organization approval if required.
