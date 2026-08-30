import type { TaskSettings } from 'psyflow-web';
export type Settings=TaskSettings & Record<string,unknown>;
export interface ConditionSpec {gap_semitones:number;rate:string;slot_s:number;exposure_s:number;a_hz:number;b_hz:number;triplets:number;audio_file:string;}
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
