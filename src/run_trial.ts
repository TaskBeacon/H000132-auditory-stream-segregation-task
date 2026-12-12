import {set_trial_context,type TrialBuilder,type StimBank,type StimRef} from 'psyflow-web';
import {scoreReport,type Settings,type ConditionSpec} from './utils';
export function run_trial(trial:TrialBuilder,condition:string,{settings,stimBank,isReady=()=>true}:{settings:Settings;stimBank:StimBank;isReady?:()=>boolean}):TrialBuilder {
 const spec=(settings.condition_specs as Record<string,ConditionSpec>)[condition],triggers=settings.triggers as Record<string,number>;
 const demo=settings.preview_mode==='demo';
 Object.entries({...spec,material_version:settings.material_version,synthetic_fixture:demo,
  subject_id:settings.subject_id==null?null:Number(settings.subject_id),run_mode:demo?'demo':'human'
 }).forEach(([k,v])=>trial.setTrialState(k,v));
 const unit=(phase:string,stims:StimRef[],keys:string[]=[],duration:number|null=null)=>{
  const u=trial.unit(phase).when(isReady).addStim(...stims);
  set_trial_context(u,{trial_id:trial.trial_id,phase,deadline_s:duration,valid_keys:keys,block_id:trial.block_id,condition_id:condition,stim_id:phase==='listening'?condition:phase==='report'?'report_prompt':phase,task_factors:{...spec}});return u;
 };
 unit('fixation',[stimBank.get('fixation')],[],Number(settings.fixation_duration)).show({duration:Number(settings.fixation_duration),onset_trigger:triggers.fixation_onset}).to_dict();
 unit('listening',[stimBank.get('fixation'),stimBank.get(condition)],[],spec.exposure_s).show({duration:spec.exposure_s,onset_trigger:triggers.listening_onset}).to_dict();
 unit('report',[stimBank.get('report_prompt')],settings.report_keys as string[],Number(settings.report_duration)).captureResponse({
  keys:settings.report_keys as string[],duration:Number(settings.report_duration),terminate_on_response:true,
  onset_trigger:triggers.report_onset,response_trigger:{[String(settings.one_key)]:triggers.report_one,[String(settings.two_key)]:triggers.report_two},timeout_trigger:triggers.report_missing}).to_dict();
 unit('saved',[stimBank.get('saved')],[],Number(settings.saved_duration)).show({duration:Number(settings.saved_duration),onset_trigger:triggers.saved_onset}).to_dict();
 trial.omitIfEmpty().finalize((s,_runtime,helpers)=>{if(!s.units.report)return;
  Object.entries(scoreReport(s.units.report.response,s.units.report.rt,String(settings.one_key),String(settings.two_key))).forEach(([k,v])=>helpers.setTrialState(k,v));
 });return trial;
}
