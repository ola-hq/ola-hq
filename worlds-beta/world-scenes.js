/* OLA WORLDS: Rooms are real local utilities inside their illustrated worlds.
 * No remote storage, automatic media, or invented World Doors. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const storageCache={};
function readLocal(key,fallback){try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}catch{return Object.hasOwn(storageCache,key)?storageCache[key]:fallback}}
function writeLocal(key,value){storageCache[key]=value;try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
let activeOverlay=null,priorFocus=null,breakTicker=null,breakSeconds=Math.max(0,Math.min(300,Number(readLocal('ola-worlds-break-remaining-v1',300))||300)),breakRunning=false;
function element(tag,attrs={},text){const el=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='className')el.className=v;else el.setAttribute(k,v)}if(text!==undefined)el.textContent=text;return el}
function modalShell(id,world){const el=element('div',{id,className:'ola-world-room-overlay',role:'dialog','aria-modal':'true','aria-label':world==='work'?'OLA HQ working room':'Chill Gardens working room'});el.dataset.world=world;el.hidden=true;el.innerHTML='<div class="ola-room-top"><div><h2 class="ola-room-title"></h2><p class="ola-room-subtitle"></p></div><div class="ola-room-actions"><button class="ola-room-village" type="button">↙ Village</button><button class="ola-room-stop" type="button">■ Stop sound</button><button class="ola-room-return" type="button">← Back to world</button></div></div><div class="ola-room-panel" tabindex="-1"></div><p class="ola-room-status">Your saved notes and links stay in this browser. No cross-device sync or public posts.</p>';document.getElementById('app').append(el);el.querySelector('.ola-room-village').addEventListener('click',()=>{closeOverlay();$('navBack').click()});el.querySelector('.ola-room-stop').addEventListener('click',()=>window.olaSound.stop());el.querySelector('.ola-room-return').addEventListener('click',closeOverlay);el.addEventListener('click',e=>{if(e.target===el)closeOverlay()});return el}
const hqOverlay=modalShell('hqRoomOverlay','work');const gardenOverlay=modalShell('gardenRoomOverlay','calm');
function closeOverlay(){if(!activeOverlay)return;const which=activeOverlay;activeOverlay.hidden=true;if(which===gardenOverlay)setGardenRoom(null);activeOverlay=null;stopBreak();document.body.classList.remove('ola-room-open');window.dispatchEvent(new Event('ola-room-close'));if(priorFocus?.isConnected)priorFocus.focus();priorFocus=null;}
function showOverlay(el,title,subtitle){if(activeOverlay&&activeOverlay!==el)closeOverlay();priorFocus=document.activeElement;activeOverlay=el;el.querySelector('.ola-room-title').textContent=title;el.querySelector('.ola-room-subtitle').textContent=subtitle;el.hidden=false;document.body.classList.add('ola-room-open');el.querySelector('.ola-room-panel').scrollTop=0;el.querySelector('.ola-room-return').focus()}
document.addEventListener('keydown',e=>{if(!activeOverlay)return;if(e.key==='Escape'){e.preventDefault();if(activeOverlay===gardenOverlay&&gardenOverlay.dataset.room==='treehouse'&&!$('treehouseJournal').hidden){setTreehouseJournal(false);return}closeOverlay();return}if(e.key==='Tab'){
 const nodes=Array.from(activeOverlay.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')).filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&!n.closest('[hidden]'));
 if(!nodes.length)return;const i=nodes.indexOf(document.activeElement);if(e.shiftKey&&i===0){e.preventDefault();nodes.at(-1).focus()}else if(!e.shiftKey&&i===nodes.length-1){e.preventDefault();nodes[0].focus()}
}});
// Reuse original working tools, with their existing event handlers and IDs, instead of cloning/mocking them.
const focusTools=document.querySelector('#work .ola-scene-tool-original .two');
const calmTools=document.querySelector('#calm .ola-scene-tool-original .two');
const hqPanel=hqOverlay.querySelector('.ola-room-panel');
const gardenPanel=gardenOverlay.querySelector('.ola-room-panel');
const focusSpace=element('section',{'data-hq-space':'focus'});hqPanel.append(focusSpace);
if(focusTools)focusSpace.append(focusTools);
const ideasSpace=element('section',{'data-hq-space':'ideas'});ideasSpace.innerHTML='<article><div class="sectiontag">THINK TANK · LOCAL IDEAS</div><h3>Give the next idea somewhere to land.</h3><p>Capture an idea, save it in this browser, and bring it into your real workflow later. No AI or collaboration backend is connected.</p><form id="hqIdeaForm"><label for="hqIdeaText" class="small">Your idea</label><textarea id="hqIdeaText" class="ola-room-input" rows="4" required maxlength="650" placeholder="What if we…"></textarea><button class="ola-room-primary" type="submit">+ Keep this idea</button></form><h4>Saved ideas</h4><ul id="hqIdeaList" class="ola-room-list"></ul><button id="hqIdeaExport" class="ghost" type="button">Export my ideas</button></article>';hqPanel.append(ideasSpace);
const librarySpace=element('section',{'data-hq-space':'library'});librarySpace.innerHTML='<article><div class="sectiontag">LIBRARY · OWNED REFERENCES</div><h3>Your resource shelf.</h3><p>Add genuine links you want to remember. These are your links, not invented endorsements, and remain saved only on this browser.</p><form id="hqLibraryForm"><label class="small" for="hqResourceName">Resource name</label><input class="ola-room-input" id="hqResourceName" required maxlength="70" placeholder="Project brief, artist, tutorial…"><label class="small" for="hqResourceUrl">Secure URL</label><input class="ola-room-input" id="hqResourceUrl" required type="url" placeholder="https://example.com/..."><button type="submit" class="ola-room-primary">+ Save reference</button></form><h4>Saved references</h4><ul id="hqLibraryList" class="ola-room-list"></ul><button id="hqLibraryExport" class="ghost" type="button">Export references</button></article>';hqPanel.append(librarySpace);
const loungeSpace=element('section',{'data-hq-space':'lounge'});loungeSpace.innerHTML='<article><div class="sectiontag">LOUNGE · AN ACTUAL BREAK</div><h3>Five quiet minutes.</h3><p>The timer is local. Start when ready, pause whenever you want. Return to your work when you feel ready.</p><div id="hqBreakTime" aria-live="off" class="ola-break-time">05:00</div><div class="btnrow"><button class="ola-room-primary" id="hqBreakToggle" type="button">▶ Start break</button><button class="ghost" id="hqBreakReset" type="button">↻ Reset</button></div><p id="hqBreakStatus" role="status">No pressure to be productive every minute.</p></article>';hqPanel.append(loungeSpace);
let ideas=readLocal('ola-worlds-hq-ideas',[]);if(!Array.isArray(ideas))ideas=[];
let resources=readLocal('ola-worlds-hq-resources',[]);if(!Array.isArray(resources))resources=[];
function drawIdeas(){const host=$('hqIdeaList');host.replaceChildren();if(!ideas.length){host.append(element('li',{},'No ideas saved yet.'));return}ideas.forEach((item,i)=>{const row=element('li');row.append(element('span',{},item.text));const del=element('button',{type:'button','aria-label':'Remove idea '+(i+1)},'Remove');del.addEventListener('click',()=>{ideas.splice(i,1);writeLocal('ola-worlds-hq-ideas',ideas);drawIdeas()});row.append(del);host.append(row)})}
$('hqIdeaForm').addEventListener('submit',e=>{e.preventDefault();const v=$('hqIdeaText').value.trim();if(!v)return;ideas.push({text:v,created:new Date().toISOString()});writeLocal('ola-worlds-hq-ideas',ideas);$('hqIdeaText').value='';drawIdeas()});drawIdeas();
function drawResources(){const host=$('hqLibraryList');host.replaceChildren();if(!resources.length){host.append(element('li',{},'Your shelf is empty.'));return}resources.forEach((item,i)=>{const row=element('li'),link=element('a',{href:item.url,target:'_blank',rel:'noopener noreferrer'},item.name+' ↗');const del=element('button',{type:'button','aria-label':'Remove reference '+(i+1)},'Remove');del.addEventListener('click',()=>{resources.splice(i,1);writeLocal('ola-worlds-hq-resources',resources);drawResources()});row.append(link,del);host.append(row)})}
$('hqLibraryForm').addEventListener('submit',e=>{e.preventDefault();const name=$('hqResourceName').value.trim(),raw=$('hqResourceUrl').value.trim();let url;try{url=new URL(raw);if(url.protocol!=='https:'&&url.protocol!=='http:')throw Error('Unsupported address')}catch{alert('Please enter a valid http(s) address.');return}if(!name)return;resources.push({name:name.slice(0,70),url:url.href});writeLocal('ola-worlds-hq-resources',resources);e.target.reset();drawResources()});drawResources();
function exportJson(name,items){const url=URL.createObjectURL(new Blob([JSON.stringify(items,null,2)],{type:'application/json'}));const a=element('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('hqIdeaExport').addEventListener('click',()=>exportJson('ola-hq-ideas.json',ideas));$('hqLibraryExport').addEventListener('click',()=>exportJson('ola-hq-resources.json',resources));
function fmt(t){t=Math.max(0,Math.ceil(t));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function showBreak(){if($('hqBreakTime'))$('hqBreakTime').textContent=fmt(Math.max(0,breakSeconds));$('hqBreakToggle').textContent=breakRunning?'Ⅱ Pause break':'▶ Start break'}
function stopBreak(){if(breakTicker)clearInterval(breakTicker);breakTicker=null;breakRunning=false;showBreak();writeLocal('ola-worlds-break-remaining-v1',breakSeconds)}
$('hqBreakToggle').addEventListener('click',()=>{if(breakRunning){stopBreak();return}if(breakSeconds<=0)breakSeconds=300;breakRunning=true;let prev=Date.now();breakTicker=setInterval(()=>{const now=Date.now();breakSeconds=Math.max(0,breakSeconds-(now-prev)/1000);prev=now;if(breakSeconds<=0){stopBreak();$('hqBreakStatus').textContent='Five minutes complete. Return whenever you like.'}showBreak()},250);showBreak()});
$('hqBreakReset').addEventListener('click',()=>{stopBreak();breakSeconds=300;showBreak();writeLocal('ola-worlds-break-remaining-v1',breakSeconds);$('hqBreakStatus').textContent='No pressure to be productive every minute.'});
function hqEnter(which){const titles={focus:['The Observatory · Workspace','Focus sprint, actionable tasks and your own soundtrack searches'],ideas:['The Think Tank','Private idea capture that actually saves in this browser'],library:['The Library','Your own reference shelf, without invented links'],lounge:['The Lounge','A working five-minute break timer']};const match=titles[which];if(!match)return;hqPanel.querySelectorAll('[data-hq-space]').forEach(el=>el.hidden=el.dataset.hqSpace!==which);showOverlay(hqOverlay,...match);if(!priorFocus?.matches('button,a,input,textarea,select')||!priorFocus.getClientRects().length||priorFocus.closest('#mapShell'))priorFocus=document.querySelector('#work .ola-hq-stage [data-hq-room="'+which+'"]')}
document.querySelectorAll('[data-hq-room]').forEach(btn=>btn.addEventListener('click',()=>hqEnter(btn.dataset.hqRoom)));
// Garden: one location, real inner Still Room; each working station opens the same existing toolset with relevant context.
const gardenToolsMount=element('section',{'data-garden-space':'still'});gardenPanel.append(gardenToolsMount);if(calmTools)gardenToolsMount.append(calmTools);
const audioControls=element('section',{className:'ola-room-audio-actions'});audioControls.innerHTML='<button type="button" id="gardenPlayAudio">♫ Play original browser ambience</button><button type="button" id="gardenStopAudio">■ Stop all sound</button><p>This is app-generated ambient music, not a real waterfall recording or a streaming service. Nothing plays automatically.</p>';gardenPanel.insertBefore(audioControls,gardenToolsMount);
// A focused room can borrow existing controls without cloning their data or handlers.
const treehouseRoom=element('section',{className:'ola-treehouse-room','aria-label':'The Treehouse interior'});
treehouseRoom.hidden=true;
treehouseRoom.innerHTML=`<div class="ola-treehouse-view" id="treehouseView" tabindex="0" aria-label="Treehouse interior. Pan horizontally to explore the lounge and writing desk."><div class="ola-treehouse-canvas"><img id="treehouseArt" data-src="assets/treehouse-room02-20261029-1672.webp" data-srcset="assets/treehouse-room02-20261029-1000.webp 1000w, assets/treehouse-room02-20261029-1672.webp 1672w" sizes="(max-width: 700px) 1000px, 100vw" width="1672" height="941" alt="Warm Mexican-inspired jungle Treehouse at sunset, with a lounge, hammock and writing desk beside black onyx and green jade figures." decoding="async"/><button id="treehouseDeskOpen" class="ola-treehouse-desk-open" type="button" aria-controls="treehouseJournal" aria-expanded="false"><span class="ola-treehouse-desk-label"><span aria-hidden="true">✧</span> Open journal</span></button><p class="ola-treehouse-art-fallback" id="treehouseArtFallback" hidden>The Treehouse image is unavailable. Open the journal to keep writing.</p></div></div><p class="ola-treehouse-pan-hint">Explore the room ↔ · Your journal is on the writing desk</p><section id="treehouseJournal" class="ola-treehouse-desk" aria-labelledby="treehouseTitle" hidden><div class="ola-treehouse-journal-top"><h3 id="treehouseTitle">Your Treehouse journal</h3><button id="treehouseJournalClose" type="button">Back to the room</button></div><p class="small">One ongoing note · saved in this browser</p><div id="treehouseJournalMount"></div><details class="ola-treehouse-prompts"><summary>A gentle invitation, if you like</summary><p>Look around and name five things you can see, then notice one steady sound.</p><p>If you spoke to yourself like a trusted friend, what would you say?</p><p>What is one doable act of kindness toward yourself after this moment?</p></details></section><details class="ola-treehouse-atmosphere"><summary>Optional Atmosphere</summary><div id="treehouseAudioMount"></div></details>`;
gardenPanel.prepend(treehouseRoom);
const journalLabel=document.querySelector('label[for="reflection"]');
const journalHome=journalLabel.parentNode,journalAnchor=document.createComment('Existing journal position');
journalHome.insertBefore(journalAnchor,journalLabel);
const journalNodes=[journalLabel,$('reflection'),$('saveReflection').closest('.btnrow'),$('noteStatus')];
const gardenQuick=element('button',{type:'button',className:'ola-treehouse-quick'},'Quick Controls');
gardenQuick.hidden=true;gardenOverlay.querySelector('.ola-room-actions').prepend(gardenQuick);
gardenQuick.addEventListener('click',()=>{setGardenRoom(null);gardenOverlay.querySelector('.ola-room-return').focus()});
function setTreehouseJournal(open,restoreFocus=true){
 $('treehouseJournal').hidden=!open;
 $('treehouseDeskOpen').setAttribute('aria-expanded',String(open));
 if(open)$('reflection').focus({preventScroll:true});
 else if(restoreFocus)$('treehouseDeskOpen').focus({preventScroll:true});
}
$('treehouseDeskOpen').addEventListener('click',()=>setTreehouseJournal(true));
$('treehouseJournalClose').addEventListener('click',()=>setTreehouseJournal(false));
function treehouseArtFailed(){
 treehouseRoom.classList.add('is-art-unavailable');$('treehouseArtFallback').hidden=false;
}
$('treehouseArt').addEventListener('error',treehouseArtFailed);
function prepareTreehouseArt(){
 const image=$('treehouseArt');
 if(!image.getAttribute('src')){image.setAttribute('srcset',image.dataset.srcset);image.setAttribute('src',image.dataset.src);}
 requestAnimationFrame(()=>{if(gardenOverlay.dataset.room==='treehouse'){
 const view=$('treehouseView');view.scrollLeft=Math.max(0,view.scrollWidth-view.clientWidth);
 }});
}
function setGardenRoom(which){
 const focused=which==='treehouse';
 window.dispatchEvent(new CustomEvent('ola-treehouse-room-change',{detail:{focused}}));
 setTreehouseJournal(false,false);
 gardenOverlay.dataset.room=focused?'treehouse':'';
 treehouseRoom.hidden=!focused;gardenToolsMount.hidden=focused;gardenQuick.hidden=!focused;
 if(focused){$('treehouseJournalMount').append(...journalNodes);$('treehouseAudioMount').append(audioControls);prepareTreehouseArt();}
 else{journalNodes.forEach(node=>journalHome.insertBefore(node,journalAnchor));gardenPanel.insertBefore(audioControls,gardenToolsMount);}
 gardenOverlay.setAttribute('aria-label',focused?'The Treehouse · Chill Gardens':'Chill Gardens working room');
 gardenOverlay.querySelector('.ola-room-return').textContent=focused?'← Back to Gardens':'← Back to world';
 if(!focused){gardenOverlay.querySelector('.ola-room-title').textContent='Chill Gardens · Quick Controls';gardenOverlay.querySelector('.ola-room-subtitle').textContent='Reflection, breathing and optional listening in the existing Still Room tools';}
}
$('gardenPlayAudio').addEventListener('click',()=>$('playAudio')?.click());$('gardenStopAudio').addEventListener('click',()=>$('stopAudio')?.click());
const gardenRooms={
 treehouse:['The Treehouse','Chill Gardens · A moment of your own','treehouseActivitiesToggle'],
 waterfall:['The Waterfall · Reset','Choose original browser ambience or use the optional breathing guide. No waterfall recording is included.','gardenPlayAudio'],
 hammocks:['The Hammocks · Rest','A gentle breathing guide you control, with no forced timing','breathStart'],
 fire:['The Fire Circle · Gather','Optional group reflection prompts; sharing is never required','calmCardTitle'],
 sanctuary:['The Still Room · Sanctuary','Arrive, reflect or integrate in the quiet room inside Chill Gardens','calmCardTitle'],
 listening:['The Listening Station','Open your own audio source or use the optional browser-generated ambience','gardenPlayAudio']
};
function gardenEnter(which){const info=gardenRooms[which];if(!info)return;setGardenRoom(which);if(which==='fire')document.querySelector('[data-mode="group"]')?.click();if(which==='sanctuary')document.querySelector('[data-mode="solo"]')?.click();showOverlay(gardenOverlay,info[0],info[1]);if(!priorFocus?.matches('button,a,input,textarea,select')||!priorFocus.getClientRects().length||priorFocus.closest('#mapShell'))priorFocus=document.querySelector('#calm .ola-garden-stage [data-garden-room="'+which+'"]');const target=$(info[2]);if(target)setTimeout(()=>{if(activeOverlay===gardenOverlay){target.scrollIntoView({block:'center'});if(target.matches('button,textarea,input'))target.focus({preventScroll:true})}},40)}
document.querySelectorAll('[data-garden-room]').forEach(btn=>btn.addEventListener('click',()=>gardenEnter(btn.dataset.gardenRoom)));
let afterhours=true;
$('gardenLightToggle').addEventListener('click',()=>{afterhours=!afterhours;document.querySelector('.ola-garden-stage').classList.toggle('is-daylight',!afterhours);$('gardenLightToggle').textContent=afterhours?'☾ Afterhours lighting':'☀ Daylight tint preview';$('gardenLightToggle').setAttribute('aria-pressed',String(afterhours))});
// Closing the tool panel restores the source World without navigation or a second app.
document.querySelectorAll('#navBack,#mapReturn,#homeNav,.worldtab,[data-enter]').forEach(btn=>btn.addEventListener('click',()=>{if(activeOverlay)closeOverlay()},true));
document.documentElement.classList.add('ola-scenes-ready');
})();
