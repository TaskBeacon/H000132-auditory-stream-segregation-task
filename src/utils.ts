import type { TaskSettings } from 'psyflow-web';
import manifest from '../assets/manifest.json';
export type Settings=TaskSettings & Record<string,unknown>;
export interface ConditionSpec {gap_semitones:number;rate:string;slot_s:number;exposure_s:number;a_hz:number;b_hz:number;triplets:number;audio_file:string;}
const audioMetadata:Record<string,ConditionSpec & {samples:number;sample_rate:number}>=manifest;
const fields=(['gap_semitones','rate','slot_s','exposure_s','a_hz','b_hz','triplets','audio_file'] as const);

export function validateProtocol(settings:Settings) {
 const labels=settings.conditions, specs=settings.condition_specs as Record<string,ConditionSpec>;
 if(settings.synthetic_fixture || settings.total_blocks!==2 || settings.total_trials!==24 ||
    settings.trial_per_block!==12 || labels.length!==12 || new Set(labels).size!==12 ||
    settings.condition_weights!=null || labels.includes('check'))
  throw new Error('Use two unweighted blocks of twelve distinct ABA sequences');
 if(settings.check_duration!==manifest.check.samples/manifest.check.sample_rate)
  throw new Error('Readiness duration must match the sample');
 for(const id of labels) {
  const sound=audioMetadata[id], spec=specs[id];
  if(!sound || !spec || spec.exposure_s!==sound.samples/sound.sample_rate ||
     fields.some(field=>spec[field]!==sound[field]))throw new Error('Audio metadata mismatch: '+id);
 }
}
export function scoreReport(response:unknown,rt:unknown,oneKey='1',twoKey='2') {
 const count=response===oneKey?1:response===twoKey?2:null;
 return {stream_count:count,two_stream:count===null?null:count===2,missing_response:count===null,report_rt_s:count===null?null:rt};
}
export function summarize(rows:Record<string,unknown>[]) {
 const groups:Record<string,{total:number;valid:number;two:number;missing:number;two_stream_fraction?:number|null}>={};
 for(const row of rows){const group=groups[String(row.condition)]??={total:0,valid:0,two:0,missing:0};group.total++;
  if(row.missing_response)group.missing++;else {group.valid++;group.two+=Number(Boolean(row.two_stream));}}
 for(const group of Object.values(groups))group.two_stream_fraction=group.valid?group.two/group.valid:null;
 return {by_condition:groups,interpretation:'subjective endpoint reports; no threshold or accuracy estimate'};
}
