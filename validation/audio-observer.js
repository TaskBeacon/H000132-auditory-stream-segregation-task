/* Synthetic QA observer, injected ONLY into local built preview before app load.
 * Wraps public Web Audio methods without changing arguments, scheduling, gain,
 * buffers, cache, task phases or response logic. Not an acoustic measurement.
 */
(() => {
 const evidence={provenance:'synthetic browser software validation; not speaker/headphone measurements',clock:'performance_ms is performance.now; context_s is AudioContext.currentTime; compare only like clocks',decodes:[],sources:[],resumes:[],errors:[],start_ui:null};
 const buffers=new WeakMap();let panel;
 function render(){if(panel)panel.textContent=JSON.stringify(evidence,null,2);}
 const Ctor=window.AudioContext||window.webkitAudioContext;
 if(!Ctor){evidence.errors.push('WebAudio unavailable');return;}
 const decode=Ctor.prototype.decodeAudioData,create=Ctor.prototype.createBufferSource,resume=Ctor.prototype.resume;
 Ctor.prototype.decodeAudioData=function(...args){return decode.apply(this,args).then(buffer=>{
  let last=-1;for(let c=0;c<buffer.numberOfChannels;c++){const samples=buffer.getChannelData(c);for(let i=samples.length-1;i>last;i--){if(Math.abs(samples[i])>0){last=i;break;}}}
  const record={id:evidence.decodes.length,duration_s:buffer.duration,sample_rate:buffer.sampleRate,channels:buffer.numberOfChannels,last_nonzero_end_s:(last+1)/buffer.sampleRate,performance_ms:performance.now(),context_s:this.currentTime,context_state:this.state};
  buffers.set(buffer,record);evidence.decodes.push(record);render();return buffer;
 },error=>{evidence.errors.push(String(error));render();throw error;});};
 Ctor.prototype.resume=function(...args){const record={requested_performance_ms:performance.now(),initial_state:this.state};evidence.resumes.push(record);return resume.apply(this,args).then(value=>{record.completed_performance_ms=performance.now();record.final_state=this.state;render();return value;});};
 Ctor.prototype.createBufferSource=function(...args){const source=create.apply(this,args),context=this,start=source.start,stop=source.stop;let record;
  source.start=function(...startArgs){record={id:evidence.sources.length,decode_id:buffers.get(source.buffer)?.id,buffer_duration_s:source.buffer?.duration,last_nonzero_end_s:buffers.get(source.buffer)?.last_nonzero_end_s,start_performance_ms:performance.now(),start_context_s:context.currentTime,start_state:context.state,start_args:startArgs};evidence.sources.push(record);const value=start.apply(this,startArgs);render();return value;};
  source.stop=function(...stopArgs){if(record){record.stop_performance_ms=performance.now();record.stop_context_s=context.currentTime;record.stop_args=stopArgs;}const value=stop.apply(this,stopArgs);render();return value;};
  source.addEventListener('ended',()=>{if(record){record.ended_performance_ms=performance.now();record.ended_context_s=context.currentTime;}render();});return source;};
 window.addEventListener('error',event=>{evidence.errors.push(event.message);render();});
 window.addEventListener('unhandledrejection',event=>{evidence.errors.push(String(event.reason));render();});
 document.addEventListener('DOMContentLoaded',()=>{
  const details=document.createElement('details');details.id='task132-observer';details.style.cssText='position:fixed;right:0;top:0;z-index:99999;background:#fff;font:11px monospace;max-width:350px;max-height:180px;overflow:auto;border:1px solid #aaa';
  const summary=document.createElement('summary');summary.textContent='Synthetic QA audio evidence';details.append(summary);
  const button=document.createElement('button');button.textContent='Download audio evidence';button.onclick=()=>{const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(evidence,null,2)],{type:'application/json'}));link.download='H000132_audio_observations.json';link.click();URL.revokeObjectURL(link.href);};details.append(button);
  panel=document.createElement('pre');details.append(panel);document.body.append(details);render();
  new MutationObserver(()=>{if(!evidence.start_ui&&[...document.querySelectorAll('button')].some(b=>['Start Task','Enter Fullscreen and Start'].includes(b.textContent.trim()))){evidence.start_ui={performance_ms:performance.now(),decoded_count:evidence.decodes.length,source_count:evidence.sources.length};render();}}).observe(document.getElementById('app'),{childList:true,subtree:true});
 });
})();
