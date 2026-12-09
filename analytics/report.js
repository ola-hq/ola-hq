(()=>{
 'use strict';
 const API='https://fgtowzonkmirmugnzlsf.supabase.co/functions/v1/ola-analytics',ANON='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZndG93em9ua21pcm11Z256bHNmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1MTk5MDIsImV4cCI6MjEwNzA5NTkwMn0.XgVqz_1hvkHv-TptiAXou5RTQMCi8kkJUQjJ6wS3gQc';
 const by=id=>document.getElementById(id);let token='',loading=false;
 const status=text=>{by('status').textContent=text};
 const names={hq_site:'OLA HQ website',hq_app:'OLA HQ app',loda_site:'La Ola de Amor website',loda_app:'Festival Guide app',loda_app_entrance:'Festival Guide entrance'};
 function table(id,headings,rows){
  const node=by(id);if(!node)return;node.replaceChildren();
  if(!rows.length){const p=document.createElement('p');p.textContent='Nothing recorded in this category for the selected site and period.';node.append(p);return}
  const table=document.createElement('table'),thead=document.createElement('thead'),tbody=document.createElement('tbody'),tr=document.createElement('tr');
  for(const title of headings){const th=document.createElement('th');th.textContent=title;tr.append(th)}thead.append(tr);table.append(thead,tbody);
  for(const row of rows){const tr=document.createElement('tr');for(let value of row){if(value==='unknown'||value==='')value='Not recorded';const td=document.createElement('td');td.textContent=String(value??'');tr.append(td)}tbody.append(tr)}node.append(table);
 }
 function coach(data){
  const s=data.summary||{},e=data.extended||{},visits=Number(s.visits||0),visitors=Number(s.visitors||0),views=Number(s.page_views||0);
  by('coach-title').textContent=visits?'Here’s what your visitors are doing':'Your first insights are coming';
  by('coach-summary').textContent=visits?`${visits} browsing sessions from ${visitors} anonymous visitor IDs generated ${views} page views in this selected period. That doesn't mean ${visitors} distinct people.`:'No sessions in this filter yet. Check a longer period or confirm that the tracker has started collecting on the live site.';
  const tips=[];
  if(!visits)tips.push(['Start with a test','Open an instrumented page, click a navigation link, then refresh this report. Check live deployment if no events appear.']);
  else{
   tips.push(['Understand repeat browsing',visits>visitors?`There are ${visits-visitors} more sessions than visitor IDs. Some browsers returned, but this is not a precise count of returning people.`:'Sessions and visitor IDs are close. Observe a longer period before drawing conclusions.']);
   const top=(data.pages||[])[0];if(top)tips.push(['Start with your top page',`${top.path} has ${top.views} recorded views. Check whether it leads visitors to the next action you want.`]);
   if((data.sources||[]).length===0||data.sources.every(x=>!x.referrer_host))tips.push(['Make sharing measurable','Add UTM source, medium and campaign labels to links you share. Direct visits and in-app browsers often hide referral data.']);
   if(!e.devices?.some(x=>x[0]!=='unknown'))tips.push(['Give device tracking time','Older events have no device label. New visits should begin filling the mobile/desktop report after the updated site is live.']);
   if(!(e.active_seconds>0))tips.push(['Engagement is still warming up','Active-time measurements only begin with the upgraded tracker; zero does not necessarily mean nobody read your content.']);
  }
  const node=by('coach-tips');node.replaceChildren();
  for(const [title,description] of tips.slice(0,4)){const card=document.createElement('article'),heading=document.createElement('b'),p=document.createElement('p');card.className='tip';heading.textContent=title;p.textContent=description;card.append(heading,p);node.append(card)}
 }
 const worlds=[['wedding','La Ola de Amor'],['cinema','La Ola Cinema Club'],['blockbuster','Blockbuster Wave archive'],['polaroid','Polaroid Project'],['wave26','Wave 26'],['fpl','FPL Wave'],['simulation','Simulation Wave'],['gdb','GDB Wave'],['arsenal','Arsenal Wave'],['offbrand','Offbrand Wave'],['willpwr','Willpwr Wave'],['wuwei','Wu Wei Wave'],['capybara','Capybara Wave'],['aios','AIOS'],['tools','Tools'],['archive','Archive']];
 const sites=[['all','All experiences'],['hq_site','OLA HQ website'],['hq_app','OLA HQ app'],['loda_site','La Ola de Amor'],['loda_app','Festival Guide'],['loda_app_entrance','Guide entrance']];
 function siteNavigation(data){
  const focus=by('focus-tabs');if(focus){focus.replaceChildren();
  for(const [id,name] of [['all','All OLA HQ'],['cinema','Cinema'],['polaroid','Polaroid'],['wedding','La Ola de Amor']]){const button=document.createElement('button');button.type='button';button.textContent=name;button.setAttribute('aria-pressed',String(by('scope').value===id));button.addEventListener('click',()=>{if(loading)return;by('scope').value=id;load()});focus.append(button)}}
  const tabs=by('site-tabs');tabs.replaceChildren();
  for(const [id,name] of sites){const button=document.createElement('button');button.type='button';button.textContent=name;button.setAttribute('aria-pressed',String(by('scope').value===id));button.addEventListener('click',()=>{by('scope').value=id;load()});tabs.append(button)}
  const area=by('site-breakdown');area.replaceChildren();
  const rows=data.surfaces||[];
  for(const [id,name] of sites.slice(1)){
   const entry=rows.find(x=>x.surface===id);
   const card=document.createElement('article');card.className='site-box';
   const heading=document.createElement('h3');heading.textContent=name;
   const subtitle=document.createElement('p');subtitle.className='muted';subtitle.textContent='One distinct OLA experience';
   const count=document.createElement('strong');count.textContent=entry?Number(entry.views||0).toLocaleString():'—';
   const explanation=document.createElement('p');explanation.textContent=entry?`${entry.visitors} anonymous visitor IDs · page views`:'Choose this site to see its own activity';
   const button=document.createElement('button');button.type='button';button.textContent='View this site →';button.addEventListener('click',()=>{by('scope').value=id;load()});
   card.append(heading,subtitle,count,explanation,button);area.append(card)
  }
  const worldsNode=by('world-breakdown');worldsNode.replaceChildren();
  for(const [id,name] of worlds){
   const metric=(data.worlds||[]).find(x=>x.id===id);const card=document.createElement('article');card.className='site-box';
   const heading=document.createElement('h3');heading.textContent=name;
   const number=document.createElement('strong');number.textContent=metric?Number(metric.views).toLocaleString():'—';
   const explanation=document.createElement('p');explanation.className='stats';explanation.textContent=metric?`${metric.visitors} visitor IDs · ${metric.sessions} sessions · ${metric.clicks} clicks`:'Select this World to examine its activity';
   const button=document.createElement('button');button.type='button';button.textContent='Explore world analytics →';button.addEventListener('click',()=>{by('scope').value=id;load()});
   card.append(heading,number,explanation,button);worldsNode.append(card);
  }
 }
 function render(data){
  siteNavigation(data);
  const limit=by('data-limit');if(limit){limit.hidden=!data.extended?.sampled;limit.textContent=data.extended?.sampled?'This report reached its 10,000-event detail limit. Project and audience details may cover only the newest activity in this period; some overall totals use the full period. Choose a shorter period before comparing.':'';}
  const photoLimit=by('photo-limit');if(photoLimit){photoLimit.hidden=!data.report_metadata?.photo_rows_limit_reached;photoLimit.textContent='The photo list reached its 100-pair limit. Additional photographs may be omitted; total photo views and total browser reach still use the full selected period.';}
  coach(data);
  by('cards').replaceChildren();
  for(const [key,label] of [['photo_views','Photo views'],['photo_reach','Photo browser reach'],['visitors','Visitors'],['visits','Visits'],['page_views','Page views'],['clicks','Clicks'],['app_visitors','App visitors'],['installed_app_visits','Installed app visits'],['observed_installs','Observed installations']]){
   const card=document.createElement('div'),number=document.createElement('strong'),caption=document.createElement('span'),help=document.createElement('small');card.className='card';number.textContent=Number(data.summary[key]||0).toLocaleString();caption.textContent=label;const guides={photo_views:'Successful deliberate photo displays, including repeats.',photo_reach:'Distinct browsers that displayed a tracked photograph.',visitors:'Anonymous browser IDs, not named individuals.',visits:'Sessions reset after 30 minutes inactive.',page_views:'Pages or tracked in-page routes opened.',clicks:'Tracked buttons and navigation links.',app_visitors:'Visitors to app-designated routes.',installed_app_visits:'Sessions recorded in standalone mode.',observed_installs:'Only installations reported by supported browsers.'};help.textContent=guides[key]||'';card.append(number,caption,help);by('cards').append(card);
  }
  by('started').textContent=data.tracking_started?(data.report_metadata?.tracking_started_is_window?'Earliest activity in the loaded report period: ':'First recorded visit: ')+new Date(data.tracking_started).toLocaleString('en-US',{timeZone:'America/Mexico_City'})+' · Mexico City time.':'No visits recorded in this report period.';
  const audience=by('audience')?.value||'unclassified';
  if(by('audience-note'))by('audience-note').textContent=audience==='unclassified'?'Unclassified browsers have no owner-verified category and may include unregistered staff devices. They are not confirmed outside people.':'Selected category: '+audience+'. Categories are owner-verified browser metadata, not people or access permissions. Automated test events remain excluded.';
  table('audiences',['Category · selected site and period','Browsers','Sessions','Page views'],(data.audiences||[]).map(r=>[r.category,r.browsers,r.sessions,r.views]));
  table('photos',['Collection ID','Photograph ID','Views','Browser reach'],(data.photos||[]).map(r=>[r.collection_id.replace(/^button:photo:/,''),r.photo_id,r.views,r.browser_reach]));
  table('pages',['Page','Views','Visitors'],data.pages.map(r=>[r.path,r.views,r.visitors]));
  table('clicks',['Destination or button','From page','Clicks'],data.clicks.map(r=>[r.target,r.path,r.clicks]));
  table('surfaces',['Experience','Visitors','Views'],data.surfaces.map(r=>[names[r.surface]||r.surface,r.visitors,r.views]));
  table('days-table',['Date · Mexico City','Visitors','Views','Clicks'],data.days.map(r=>[r.day,r.visitors,r.views,r.clicks]));
  table('sources',['Referring website','Visitors'],data.sources.map(r=>[r.referrer_host,r.visitors]));
  const more=data.extended||{};table('cinema-actions',['Club action','Count'],more.cinema_actions||[]);
  for(const [id,key,label] of [['devices','devices','Device'],['oses','operating_systems','OS'],['browsers','browsers','Browser'],['locations','locations','Country'],['campaigns','campaigns','Campaign source'],['files','files','Attachment'],['activity','activity','Event type']])table(id,[label,'Count'],more[key]||[]);
  by('active-time').textContent='Measured active time (new events only): '+Math.round((more.active_seconds||0)/60)+' minutes (from new engagement events only).'+(more.sampled?' Recent rows capped at 10,000.':'');
 }
 async function load(){
  if(loading)return;loading=true;by('refresh').disabled=true;by('unlock').disabled=true;status('Loading your report…');const requestToken=token;
  try{
   const response=await fetch(API,{method:'POST',headers:{'content-type':'application/json','apikey':ANON,'authorization':'Bearer '+ANON,'x-loda-moderator-token':token},body:JSON.stringify({action:'report',days:Number(by('days').value),scope:by('scope').value,audience:by('audience')?.value||'unclassified'})});
   if(token!==requestToken)return;
   if(response.status===401){token='';by('report').hidden=true;by('login').hidden=false;throw Error('That host password was not accepted.')}
   if(!response.ok)throw Error('The report is temporarily unavailable. Please try again.');
   render(await response.json());by('report').hidden=false;by('login').hidden=true;status('Updated just now.');
  }catch(error){status(error.message||'Unable to load report.')}finally{loading=false;by('refresh').disabled=false;by('unlock').disabled=false}
 }
 by('login-form').addEventListener('submit',async event=>{
  event.preventDefault();if(loading)return;by('unlock').disabled=true;status('Unlocking…');
  try{const password=by('password').value;by('password').value='';const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
   const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('loda-host-password-v2:'+by('host').value),iterations:600000},material,256);
   token=[...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('');await load();
  }catch{status('Unable to unlock the report.');by('unlock').disabled=false}
 });
 by('refresh').addEventListener('click',load);by('days').addEventListener('change',load);by('scope').addEventListener('change',load);by('audience')?.addEventListener('change',load);
 by('lock').addEventListener('click',()=>{token='';by('report').hidden=true;by('login').hidden=false;by('cards').replaceChildren();aiHistory.length=0;aiThread.replaceChildren();aiStatus.textContent='Conversation cleared on lock.';for(const id of ['pages','clicks','surfaces','days-table','sources','devices','oses','browsers','locations','campaigns','files','activity','cinema-actions','audiences','photos'])by(id).replaceChildren();status('Report locked.');});

 const aiHistory=[],aiThread=by('ola-ai-thread'),aiInput=by('ola-ai-input'),aiStatus=by('ola-ai-status');
 let aiBusy=false;
 function aiBubble(role,message){const node=document.createElement('div');node.className='ola-ai-bubble '+role;node.textContent=message;aiThread.append(node);aiThread.scrollTop=aiThread.scrollHeight;return node}
 async function askOLA(message){
  if(aiBusy||!token||!message.trim())return;
  if(by('audience')?.value!=='all'){aiStatus.textContent='The AI coach currently uses all traffic categories. Choose All categories to ask it a question; the filtered report above stays separate.';return;}aiBusy=true;by('ola-ai-send').disabled=true;
  const clean=message.trim().slice(0,1500);aiInput.value='';aiBubble('user',clean);
  const pending=aiBubble('assistant','Thinking about your OLA universe…');
  aiStatus.textContent='Asking OLA AI…';
  try{
   const messages=[...aiHistory,{role:'user',content:clean}].slice(-12);
   const r=await fetch('https://fgtowzonkmirmugnzlsf.supabase.co/functions/v1/ola-ai-chat',{method:'POST',headers:{'content-type':'application/json',apikey:ANON,authorization:'Bearer '+ANON,'x-loda-moderator-token':token},body:JSON.stringify({action:'chat',days:Number(by('days').value),scope:by('scope').value,messages})});
   const result=await r.json();
   if(!r.ok){pending.textContent=result.error==='AI_NOT_CONFIGURED'?'OLA AI is installed but needs an OpenAI API key configured in Supabase before it can answer.':result.error==='RATE_LIMIT'?'The hourly chat limit has been reached. Please try again later.':result.error==='NOT_AUTHORIZED'?'Host session expired. Lock and unlock your report again.':'OLA AI could not respond right now. ('+(result.error||'Service unavailable')+')';aiStatus.textContent='No answer generated.';return}
   pending.textContent=result.reply;
   aiHistory.push({role:'user',content:clean},{role:'assistant',content:result.reply});
   if(aiHistory.length>12)aiHistory.splice(0,aiHistory.length-12);
   aiStatus.textContent='Answered using OLA aggregate analytics. Your conversation stays in this tab only.';
  }catch{pending.textContent='Could not contact OLA AI. Check your connection and try again.';aiStatus.textContent='Connection error.'}
  finally{aiBusy=false;by('ola-ai-send').disabled=false;aiThread.scrollTop=aiThread.scrollHeight}
 }
 by('ola-ai-form').addEventListener('submit',e=>{e.preventDefault();void askOLA(aiInput.value)});
 document.querySelectorAll('[data-ola-prompt]').forEach(b=>b.addEventListener('click',()=>void askOLA(b.dataset.olaPrompt||'')));

 by('identify-browser')?.addEventListener('click',()=>{
  const output=by('browser-identity');output.hidden=false;let id=null;try{id=JSON.parse(localStorage.getItem('olaAnalyticsVisitor')||'null')}catch{}
  output.textContent=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id||'')?'This browser’s existing ID: '+id+'. Private classification must be confirmed by an owner. Exclusion remains unchanged.':'This browser has no existing analytics ID on this site. Nothing was created or sent. Your privacy and exclusion settings remain unchanged.';
 });
 try{by('exclude').checked=JSON.parse(localStorage.getItem('olaAnalyticsDisabled')||'false')===true}catch{}
 by('exclude').addEventListener('change',()=>{try{localStorage.setItem('olaAnalyticsDisabled',JSON.stringify(by('exclude').checked));if(by('exclude').checked)localStorage.removeItem('olaAnalyticsQueue')}catch{}status(by('exclude').checked?'This browser is excluded.':'Tracking is enabled for this browser.');});
})();

