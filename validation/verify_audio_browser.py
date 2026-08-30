"""Recompute actual browser public-WebAudio observations; no acoustic claims."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent
data = json.loads((root / 'downloads/H000132_audio_observations.json').read_text())
checks = []
def check(name, value):
    checks.append({'name': name, 'pass': bool(value)})
check('all13 decoded before start UI and no autoplay source', len(data['decodes']) == 13 and data['start_ui']['decoded_count'] == 13 and data['start_ui']['source_count'] == 0 and max(d['performance_ms'] for d in data['decodes']) <= data['start_ui']['performance_ms'])
check('no browser audio exceptions', not data['errors'])
check('all decoded at48000Hz stereo', all(d['sample_rate'] == 48000 and d['channels'] == 2 for d in data['decodes']))
check('two readiness and24actual sources', len(data['sources']) == 26 and [s['buffer_duration_s'] for s in data['sources'][:2]] == [2, 2])
observations=[]
for source in data['sources']:
    elapsed = source['stop_context_s'] - source['start_context_s']
    coverage = min(elapsed, source['buffer_duration_s']) - source['last_nonzero_end_s']
    observations.append({'source': source['id'], 'duration_s': source['buffer_duration_s'], 'stop_elapsed_context_s': elapsed, 'audible_coverage_margin_s': coverage, 'nominal_tail_shortfall_s': max(0, source['buffer_duration_s'] - elapsed)})
    check(f"source{source['id']} running before start", source['start_state'] == 'running')
    check(f"source{source['id']} audible PCM covered before stop", coverage >= 0)
    check(f"source{source['id']} ended callback recorded", 'ended_context_s' in source)
result={'status': 'pass' if all(c['pass'] for c in checks) else 'fail', 'provenance':'Actual browser observations from validation-only wrapper of public Web Audio. Digital sample coverage; not acoustic latency, SPL, participant perception or exact hardware onset.', 'checks':checks, 'observations':observations}
(root/'audio_browser_validation.json').write_text(json.dumps(result,indent=2))
print(result['status'],len(checks),'checks; minimum audible margin',min(o['audible_coverage_margin_s'] for o in observations))
assert result['status']=='pass'
