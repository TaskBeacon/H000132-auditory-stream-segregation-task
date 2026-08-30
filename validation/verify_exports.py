"""Audit actual downloaded synthetic files. Never regenerate exports."""
import csv, hashlib, json
from pathlib import Path
from collections import Counter

root=Path(__file__).resolve().parent
downloads=root/'downloads'
slug='H000132-auditory-stream-segregation-task'
rows=json.loads((downloads/f'{slug}_reduced.json').read_text())
raw=[json.loads(line) for line in (downloads/f'{slug}_raw.jsonl').read_text().splitlines()]
with (downloads/f'{slug}_reduced.csv').open(newline='',encoding='utf-8-sig') as handle:
    csvrows=list(csv.DictReader(handle))
audio=json.loads((downloads/'H000132_audio_observations.json').read_text())
fixture=json.loads((root/'python_parity.json').read_text())
checks=[]
def check(name,value): checks.append({'name':name,'pass':bool(value)})
check('24logical rows and105raw stages',len(rows)==24 and len(raw)==105 and len(csvrows)==24)
check('ids1through24', [r['trial_id'] for r in rows]==list(range(1,25)))
check('exact Python schedule', [r['condition'] for r in rows]==sum(fixture['schedules'],[]))
check('two of each condition',set(Counter(r['condition'] for r in rows).values())=={2})
check('actual retry then accept', [r['response'] for r in raw if r['unit_label']=='check_confirm']==['2','1'])
check('actual one two missing paths',set(r['stream_count'] for r in rows)=={1,2,None})
summary={}
timings=[]
for row in rows:
    rid=row['trial_id']; stages=[r for r in raw if r['trial_id']==rid]
    check(f'{rid}: four canonical phases', [r['phase'] for r in stages]==['fixation','listening','report','saved'])
    key=row['report_response']; count={'1':1,'2':2}.get(key)
    check(f'{rid}: subjective score and missingness',row['stream_count']==count and row['missing_response']==(count is None) and row['two_stream']==(None if count is None else count==2))
    check(f'{rid}: raw response matches reduced',stages[2]['response']==key and stages[2]['rt']==row['report_rt'])
    check(f'{rid}: hit means valid key only',row['report_hit']==(count is not None) and 'accuracy' not in row)
    check(f'{rid}: missing has null RT and timeout',not row['missing_response'] or (row['report_rt_s'] is None and row['report_timeout_triggered']))
    observed=[stages[i+1]['onset_time_monotonic_s']-stages[i]['onset_time_monotonic_s'] for i in range(3)]
    wanted=[4,row['exposure_s'],5 if count is None else row['report_rt_s']]
    check(f'{rid}: measured phase intervals within100ms',all(abs(a-b)<.1 for a,b in zip(observed,wanted)))
    source=audio['sources'][rid+1]
    onset_delay=source['start_performance_ms']/1000-stages[1]['onset_time_monotonic_s']
    check(f'{rid}: cached source starts within100ms of software listening onset',0<=onset_delay<.1)
    timings.append({'trial_id':rid,'fixation_observed_s':observed[0],'listening_observed_s':observed[1],'report_observed_s':observed[2],'cached_source_onset_delay_s':onset_delay})
    group=summary.setdefault(row['condition'],{'total':0,'valid':0,'two':0,'missing':0})
    group['total']+=1;group['missing']+=int(count is None);group['valid']+=int(count is not None);group['two']+=int(count==2)
for group in summary.values():group['two_stream_fraction']=group['two']/group['valid'] if group['valid'] else None
check('complete summary independently recomputed',rows[-1]['session_summary']['by_condition']==summary)
def same_csv(actual,expected):
    if expected is None:return actual==''
    if isinstance(expected,bool):return actual.lower()==str(expected).lower()
    if isinstance(expected,(list,dict)):return json.loads(actual)==expected
    if isinstance(expected,(float,int)):return float(actual)==expected
    return actual==str(expected)
check('every populated CSV field equals JSON',all(same_csv(csvrow.get(key,''),value) for row,csvrow in zip(rows,csvrows) for key,value in row.items()))
stopraw=[json.loads(line) for line in (downloads/'stop_raw.jsonl').read_text().splitlines()]
check('real stop has zero rows and no listening',json.loads((downloads/'stop_reduced.json').read_text())==[] and len(stopraw)==5 and not any(r['unit_label']=='listening' for r in stopraw) and [r['response'] for r in stopraw if r['unit_label']=='check_confirm']==['3'])
hashes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in downloads.iterdir() if p.is_file()}
result={'status':'pass' if all(c['pass'] for c in checks) else 'fail','provenance':'Synthetic browser responses via real visible UI. Original downloaded bytes preserved. All comparisons use like monotonic performance clocks, never epoch differences or acoustic claims.','outcomes':{'one':sum(r['stream_count']==1 for r in rows),'two':sum(r['stream_count']==2 for r in rows),'missing':sum(r['missing_response'] for r in rows)},'checks':checks,'timing_observations':timings,'download_sha256':hashes}
(root/'browser_export_validation.json').write_text(json.dumps(result,indent=2))
print(result['status'],len(checks),'checks',result['outcomes'])
print('maximum cached-source software onset delay',max(t['cached_source_onset_delay_s'] for t in timings))
for c in checks:
    if not c['pass']: print('FAIL',c['name'])
assert result['status']=='pass'
