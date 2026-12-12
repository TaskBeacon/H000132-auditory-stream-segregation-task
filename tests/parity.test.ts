import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {parsePsyflowConfig,TaskSettings,StimBank,ExecutionRecorder,resolveValue,type RawStageRow} from 'psyflow-web';
import {buildTrials} from '../main';
import {scoreReport,summarize,type Settings} from '../src/utils';
import {audioAssets} from '../src/audio_assets';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const fixture=JSON.parse(fs.readFileSync(`${root}/validation/python_parity.json`,'utf8'));
function build(){const cfg=parsePsyflowConfig(fs.readFileSync(`${root}/config/config.yaml`,'utf8'));
 const settings=TaskSettings.from_dict(cfg.task_config) as Settings;settings.triggers=cfg.trigger_config;
 return {cfg,settings,trials:buildTrials(settings,new StimBank(cfg.stim_config))};}
function execute(readiness:(string|null)[],reportKeys:(string|null)[]=['1','2',null]){
 const {trials}=build(),recorder=new ExecutionRecorder();let checkIndex=0,reportIndex=0;const seen:string[]=[];
 for(const trial of trials){recorder.ensureTrial(trial);
  for(const stage of trial.units){const snapshot=recorder.buildSnapshot(trial.trial_id);if(stage.when!==undefined&&!resolveValue(stage.when,snapshot,recorder))continue;
   seen.push(stage.unit_label);
   const response=stage.unit_label==='check_confirm'?readiness[checkIndex++]??null:stage.unit_label==='report'?reportKeys[reportIndex++%reportKeys.length]:stage.op==='wait_and_continue'?'space':null;
   const state={response,rt:response===null?null:.25};
   const raw:RawStageRow={trial_id:trial.trial_id,block_id:trial.block_id,trial_index:trial.trial_index,condition:trial.condition,condition_id:trial.condition,unit_label:stage.unit_label,phase:stage.unit_label,op:stage.op,stim_id:null,deadline_s:null,valid_keys:null,onset_time:0,onset_time_global:0,close_time:1,close_time_global:1,duration:1,response,key_press:response!==null,rt:state.rt,response_time:state.rt,response_time_global:state.rt,hit:response!==null,timeout_triggered:response===null,timeout_time:null,task_factors:null,extra_data:{}};
   recorder.storeStageResult(trial,stage.unit_label,state,raw,stage.export_to_reduced);
  }recorder.finalizeTrial(trial);
 }return {rows:recorder.getReducedRows(),raw:recorder.getRawRows(),seen};
}
describe('ABA auditory stream canonical alignment',()=>{
 it('exports demo status and the actual seed without conflating real ID 999 with the demo',()=>{
  for(const demo of [true,false]){
   const {cfg,settings}=build();
   settings.add_subinfo({subject_id:999,...(demo?{preview_mode:'demo'}:{})});
   const trials=buildTrials(settings,new StimBank(cfg.stim_config)).filter(t=>typeof t.trial_id==='number');
   expect(settings.block_seed).toEqual([132031,132032]);
   for(const [i,t] of trials.entries()){
    expect(t.trial_state).toMatchObject({subject_id:999,run_mode:demo?'demo':'human',synthetic_fixture:demo,
     schedule_seed:i<12?132031:132032});
    expect(t.units[2].context?.stim_id).toBe('report_prompt');
   }
  }
 });
 it('refuses incomplete blocks and duration drift before playback',()=>{
  const {cfg,settings}=build(),bank=new StimBank(cfg.stim_config);
  const specs=settings.condition_specs as Record<string,{exposure_s:number}>;
  specs[settings.conditions[0]].exposure_s=3;
  expect(()=>buildTrials(settings,bank)).toThrow(/metadata/);
  settings.conditions[0]=settings.conditions[1];
  expect(()=>buildTrials(settings,bank)).toThrow(/distinct/);
 });
 it('byte-identical canonical config and all13original WAVs',()=>{
  expect(fs.readFileSync(`${root}/config/config.yaml`).equals(fs.readFileSync(`${root}/../T000132-auditory-stream-segregation-task/config/config.yaml`))).toBe(true);
  const manifest=JSON.parse(fs.readFileSync(`${root}/assets/manifest.json`,'utf8'));
  expect(Object.keys(manifest)).toHaveLength(13);
  const {cfg}=build();expect(Object.keys(audioAssets).sort()).toEqual(Object.keys(cfg.stim_config).filter(id=>cfg.stim_config[id].type==='sound').sort());
  for(const spec of Object.values(manifest) as {audio_file:string;sha256:string}[]){const data=fs.readFileSync(`${root}/${spec.audio_file}`);expect(createHash('sha256').update(data).digest('hex')).toBe(spec.sha256);expect(data.equals(fs.readFileSync(`${root}/../T000132-auditory-stream-segregation-task/${spec.audio_file}`))).toBe(true);}
 });
 it('exact two Python balanced schedules and24logical trials',()=>{
  const {trials}=build();const experimental=trials.filter(t=>typeof t.trial_id==='number');expect(experimental).toHaveLength(24);
  for(let i=0;i<2;i++)expect(experimental.filter(t=>t.block_id===`stream_${i+1}`).map(t=>t.condition)).toEqual(fixture.schedules[i]);
 });
 it('actual compiled conditions/phases/response and timing contracts',()=>{
  const {trials}=build();for(const t of trials.filter(t=>typeof t.trial_id==='number')){
   expect(t.units.map(u=>u.unit_label)).toEqual(['fixation','listening','report','saved']);expect(t.units.map(u=>u.duration)).toEqual([4,t.trial_state.exposure_s,5,.4]);
   expect(t.units[1].stim_refs).toEqual([{kind:'stim_ref',key:'fixation'},{kind:'stim_ref',key:t.condition}]);
   expect(t.units[1].response_cfg).toBeUndefined();expect(t.units[2].response_cfg).toMatchObject({keys:['1','2'],terminate_on_response:true,response_trigger:{'1':31,'2':32},timeout_trigger:39});
   expect(t.units.every(u=>u.context?.condition_id===t.condition)).toBe(true);
  }
 });
 it('recorder finalizers preserve1/2/missing subjective outcomes and valid denominators',()=>{
  const {rows,raw}=execute(['1']);expect(rows).toHaveLength(24);expect(raw.filter(r=>r.unit_label==='report')).toHaveLength(24);
  expect(rows.slice(0,3).map(r=>[r.stream_count,r.two_stream,r.missing_response])).toEqual([[1,false,false],[2,true,false],[null,null,true]]);
  expect(rows.at(-1)?.session_summary).toEqual(summarize(rows));expect(rows.filter(r=>r.missing_response)).toHaveLength(8);
  expect(rows.every(r=>!Object.hasOwn(r,'accuracy'))).toBe(true);
 });
 it('readiness accept/retry and stop/timeout/three-repeat cap execute actual compiled branches',()=>{
  const accept=execute(['1']);expect(accept.seen.filter(s=>s==='check_audio')).toHaveLength(1);expect(accept.seen.at(-1)).toBe('good_bye');
  const repeat=execute(['2','1']);expect(repeat.rows).toHaveLength(24);expect(repeat.seen.filter(s=>s==='check_audio')).toHaveLength(2);
  for(const keys of [['3'],[null],['2','2','2']] as (string|null)[][]){const r=execute(keys);expect(r.rows).toHaveLength(0);expect(r.seen).not.toContain('listening');expect(r.seen.at(-1)).toBe('check_failed');expect(r.seen.filter(s=>s==='check_audio')).toHaveLength(keys.length);}
 });
 it('pure outcomes and summary equal exported Python fixtures including invalid/missing keys',()=>{
  for(const f of fixture.fixtures)expect(scoreReport(f.response,f.rt)).toEqual(f.outcome);
  expect(summarize(fixture.fixtures.map((f:{outcome:Record<string,unknown>})=>({condition:'fixture',...f.outcome})))).toEqual(fixture.summary);
 });
});
