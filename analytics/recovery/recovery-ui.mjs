import {createRecovery} from './state-recovery.mjs?v=root-recovery-media30-v2';
import {LEGACY_ORIGIN,TARGET_ORIGIN} from './domain-base.mjs?v=root-recovery-media30-v2';
const by=id=>document.getElementById(id),status=text=>by('status').textContent=text;
let recovery,preview=null;
const old=location.origin===LEGACY_ORIGIN&&location.pathname.startsWith('/ola-hq/analytics/recovery/');
const target=location.origin===TARGET_ORIGIN&&location.pathname.startsWith('/analytics/recovery/');
if(!old&&!target)by('context').textContent='This uninstalled preview cannot read or write browser choices here. Use the reviewed recovery route on the existing or new OLA HQ website.';
else{
 try{
  const response=await fetch('./public-state-policy.json',{cache:'no-store',credentials:'omit'});if(!response.ok)throw Error('Recovery policy is unavailable.');
  recovery=createRecovery(await response.json());
  by('context').textContent=old?'Existing website: download your recovery file here.':'New website: choose your recovery file, review it, then confirm.';
  by('export').disabled=!old;by('backup').disabled=!old;by('file').disabled=!target;
 }catch{status('The recovery tool could not start. Nothing has been changed.');}
}
by('export').addEventListener('click',()=>{
 if(!recovery||!old)return;
 try{
  const result=recovery.exportState(localStorage,location.origin,new Date().toISOString(),{globalPrivacyControl:navigator.globalPrivacyControl,doNotTrack:navigator.doNotTrack});
  const blob=new Blob([JSON.stringify(result.file,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='ola-hq-saved-choices.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  status('Recovery file prepared. Your existing saved choices were not changed.\n'+result.notice+'\n'+result.warnings.join('\n'));
 }catch{status('Your saved choices could not be read safely. Nothing was changed or sent. Keep the existing browser data and ask for help.');}
});
by('backup').addEventListener('click',()=>{
 if(!recovery||!old)return;
 try{
  const result=recovery.exportChoicesBackup(localStorage,location.origin,new Date().toISOString());
  const blob=new Blob([JSON.stringify(result.file,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='ola-hq-original-choices-and-labels.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  status('Original choices and labels backup prepared. Your browser data was not changed.\n'+result.notice+'\n'+result.warnings.join('\n'));
 }catch{status('The choices and labels backup could not be validated safely. No file was generated and nothing was changed or sent. Keep the original browser data.');}
});
by('file').addEventListener('change',async()=>{
 preview=null;by('import').disabled=true;by('preview').textContent='';
 if(!recovery||!target)return;const file=by('file').files?.[0];if(!file)return;
 if(file.size>1000000){status('That file is too large. Nothing was changed.');return;}
 try{
  const selected=file,plan=recovery.planImport(await file.text(),localStorage,location.origin);
  if(by('file').files?.[0]!==selected)return;
  preview=plan;by('preview').textContent=`Ready to merge ${plan.summary.cinema} saved Cinema IDs and ${plan.summary.polaroid} approved photo selections across ${plan.summary.keys} kinds of saved choices.`;
  status(plan.warnings.join('\n'));by('import').disabled=plan.summary.keys===0;
 }catch{status('This recovery file or the existing saved choices could not be verified. Nothing was changed. Keep both copies.');}
});
by('import').addEventListener('click',()=>{
 if(!recovery||!preview||!target)return;
 try{recovery.commitImport(preview,localStorage,true);preview=null;by('import').disabled=true;status('Saved choices merged on this device. Your old website data remains untouched. Reload the relevant world and check your shelf and globe progress.');}
 catch{preview=null;by('import').disabled=true;status('The import could not finish safely. Keep your recovery file. Check current choices before trying another import; nothing was sent to a server.');}
});
