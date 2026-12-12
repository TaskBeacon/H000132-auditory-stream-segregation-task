import {BlockUnit,StimBank,SubInfo,TaskSettings,TrialBuilder,mountTaskApp,next_trial_id,parsePsyflowConfig,preloadPsyflowAudio,reset_trial_counter,type CompiledTrial} from 'psyflow-web';
import {run_trial} from './src/run_trial';
import {summarize,validateProtocol,type Settings} from './src/utils';
import {audioAssets} from './src/audio_assets';
export function buildTrials(settings:Settings,stimBank:StimBank):CompiledTrial[] {
 validateProtocol(settings);
 settings.block_seed=Array.from({length:settings.total_blocks},(_,i)=>Number(settings.overall_seed)+i);
 reset_trial_counter();const trials:CompiledTrial[]=[];let ready=false,continueChecks=true;
 const wait=(id:string,when:()=>boolean=()=>true)=>{const t=new TrialBuilder({trial_id:id,block_id:id,trial_index:-1,condition:id}).excludeFromReduced();
  t.unit(id).when(when).addStim(stimBank.get(id)).waitAndContinue({keys:[String(settings.continue_key)]});trials.push(t.build());};
 wait('instruction');
 for(let attempt=0;attempt<Number(settings.check_attempts);attempt++){
  const t=new TrialBuilder({trial_id:`readiness_${attempt+1}`,block_id:'readiness',trial_index:attempt,condition:'readiness'}).excludeFromReduced();
  const enabled=()=>!ready&&continueChecks;
  t.unit('check_ready').when(enabled).addStim(stimBank.get('check_ready')).waitAndContinue({keys:[String(settings.continue_key)]});
  t.unit('check_audio').when(enabled).addStim(stimBank.get('check_prompt'),stimBank.get('check_audio')).show({duration:Number(settings.check_duration)});
  t.unit('check_confirm').when(enabled).addStim(stimBank.get('check_confirm')).captureResponse({keys:settings.check_keys as string[],duration:Number(settings.check_response_duration),terminate_on_response:true});
  t.finalize(s=>{if(!s.units.check_confirm)return;const response=s.units.check_confirm.response;ready=response===settings.check_accept_key;continueChecks=response===settings.check_repeat_key;});
  trials.push(t.build());
 }
 for(let blockIdx=0;blockIdx<Number(settings.total_blocks);blockIdx++){
  const blockId=`stream_${blockIdx+1}`,block=new BlockUnit({block_id:blockId,block_idx:blockIdx,settings,n_trials:Number(settings.trial_per_block)});
  block.generate_conditions({weights:settings.resolve_condition_weights()});
  block.conditions.forEach((condition,index)=>{
   const t=new TrialBuilder({trial_id:next_trial_id(),block_id:blockId,trial_index:index,condition});t.setTrialState('block_idx',blockIdx);
   t.setTrialState('schedule_seed',block.seed);
   run_trial(t,condition,{settings,stimBank,isReady:()=>ready});
   if(blockIdx===Number(settings.total_blocks)-1&&index===block.conditions.length-1)t.finalize((s,r,h)=>{if(s.units.report)h.setTrialState('session_summary',summarize([...r.getReducedRows(),{condition:s.condition,...s.trial_state}]));});
   trials.push(t.build());
  });
  if(blockIdx+1<Number(settings.total_blocks))wait('block_break',()=>ready);
 }
 wait('good_bye',()=>ready);wait('check_failed',()=>!ready);return trials;
}
export async function main(root:HTMLElement):Promise<unknown> {
 const response=await fetch(new URL('./config/config.yaml',import.meta.url));if(!response.ok)throw new Error(`Config load failed: ${response.status}`);
 const parsed=parsePsyflowConfig(await response.text(),import.meta.url),settings=TaskSettings.from_dict(parsed.task_config) as Settings;settings.triggers=parsed.trigger_config;
 for(const [id,spec] of Object.entries(parsed.stim_config)){if(spec.type==='sound'){const file=audioAssets[id];if(!file)throw new Error(`Unmapped audio asset: ${id}`);spec.file=file;}}
 const subInfo=new SubInfo(parsed.subform_config),stimBank=new StimBank(parsed.stim_config);
 await preloadPsyflowAudio(Object.values(parsed.stim_config).filter(spec=>spec.type==='sound'));
 return mountTaskApp({root,task_id:'H000132-auditory-stream-segregation-task',task_name:String(settings.task_name),settings,subInfo,stimBank,buildTrials:()=>buildTrials(settings,stimBank)});
}
export default main;
