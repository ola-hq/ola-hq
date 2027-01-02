const base=new URL('../',import.meta.url);let catalogPromise,collection=null,watching=false,refreshActive=null;
const providers={letterboxd:{name:'Letterboxd',group:'Audience',type:'Weighted audience average',scale:5},rtAudience:{name:'Rotten Tomatoes audience',group:'Audience',type:'Positive audience ratings',scale:100,percent:true},rtCritics:{name:'Rotten Tomatoes critics',group:'Critics',type:'Positive critic reviews',scale:100,percent:true},metacritic:{name:'Metacritic',group:'Critics',type:'Weighted critic score',scale:100}};
export function comparisonURL(value){try{const u=new URL(value);return u.protocol==='https:'&&['letterboxd.com','www.rottentomatoes.com','www.metacritic.com','www.imdb.com'].includes(u.hostname)&&!u.username&&!u.password?u.href:null;}catch{return null;}}
export function usableRating(key,row){const p=providers[key],host=key==='letterboxd'?'letterboxd.com':key==='metacritic'?'www.metacritic.com':'www.rottentomatoes.com';return Boolean(p&&row&&comparisonURL(row.url)&&new URL(row.url).hostname===host&&Number.isFinite(row.value)&&row.value>=0&&row.value<=p.scale&&row.checkedAt&&Number.isFinite(Date.parse(row.checkedAt)));}
export function checkedDate(value){return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/Los_Angeles'}).format(new Date(value));}
export function scoreOutOfTen(key,value){const p=providers[key];return p&&Number.isFinite(value)&&value>=0&&value<=p.scale?Math.round(value/p.scale*1000)/100:null;}
export function nativeScore(key,value){return String(value)+(providers[key]?.percent?'%':'/'+providers[key]?.scale);}
export function scoreExplanation(key,value){const original=nativeScore(key,value),converted=scoreOutOfTen(key,value)+'/10';if(key==='letterboxd')return original+' × 2 = '+converted+'. A weighted average of audience ratings.';if(key==='metacritic')return original+' ÷ 10 = '+converted+'. A weighted score from professional critics.';return original+' ÷ 10 = '+converted+'. The percentage of positive '+(key==='rtAudience'?'audience ratings':'critic reviews')+', rescaled for this view. Approval measures how many liked it, not their average rating.';}
// Equal-weight index of available source snapshots; approval and rating remain distinct.
export function groupComparison(film,entry,group){
 const keys=Object.keys(providers).filter(key=>providers[key].group===group);
 const sources=keys.filter(key=>usableRating(key,entry?.ratings?.[key]));
 const index=sources.length?Math.round(sources.reduce((sum,key)=>sum+entry.ratings[key].value/providers[key].scale*10,0)/sources.length*100)/100:null;
 const club=film?.clubScore,validClub=Number.isFinite(club)&&club>=0&&club<=10;
 const difference=index!==null&&validClub?Math.round((club-index)*100)/100:null;
 return{group,index,sources,available:sources.length,total:keys.length,difference,relation:difference===null?null:difference>0?'above':difference<0?'below':'equal'};
}
const logos={letterboxd:'letterboxd.svg',rtAudience:'rotten-tomatoes.png',rtCritics:'rotten-tomatoes.png',metacritic:'metacritic.svg'};
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const loadCatalog=()=>catalogPromise||(catalogPromise=fetch(new URL('data/external-ratings.json?v=20261229-compare1',base),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{if(d.schema!==1||!d.films||typeof d.films!=='object')throw Error();return d;}).catch(e=>{catalogPromise=null;throw e;}));
function sourceLink(label,url){const a=node('a',null,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function ensureComparisonStyles(){
 if(document.querySelector('[data-rating-comparison-style]'))return;
 const css=node('link');css.dataset.ratingComparisonStyle='';css.rel='stylesheet';css.href=new URL('assets/rating-comparison.css?v=20261206-137',base);document.head.append(css);
}
// Individual source rows retain their native methods alongside the labeled group indices.
export function comparisonScores(film,entry,order='score'){
 const rows=[];
 if(Number.isFinite(film?.clubScore)&&film.clubScore>=0&&film.clubScore<=10)rows.push({key:'club',name:'La Ola Cinema Club',method:'Brain + Heart',score:film.clubScore});
 for(const [key,p]of Object.entries(providers)){const r=entry?.ratings?.[key];if(usableRating(key,r))rows.push({key,name:p.name,method:p.type,score:scoreOutOfTen(key,r.value)});}
 return order==='source'?rows:rows.sort((a,b)=>b.score-a.score);
}
function comparisonChart(film,entry,group='All'){
 const chart=node('section','comparison-chart');chart.setAttribute('aria-label','Scores side by side');
 chart.append(node('p','eyebrow','A different view'),node('h4',null,'See the scores side by side.'));
 const label=node('label','comparison-chart-sort','Arrange by '),select=node('select');select.setAttribute('aria-label','Arrange comparison scores');
 for(const[value,text]of [['score','Highest first'],['source','Source order']]){const option=node('option',null,text);option.value=value;select.append(option);}label.append(select);
 const plot=node('ol','comparison-bars');plot.setAttribute('aria-live','polite');
 function draw(){plot.replaceChildren();for(const row of comparisonScores(film,entry,select.value).filter(row=>row.key==='club'||group==='All'||providers[row.key].group===group)){const item=node('li','comparison-bar');item.dataset.source=row.key;const text=node('div','comparison-bar-label');text.append(node('strong',null,row.name),node('small',null,row.method));const value=node('strong','comparison-bar-value',row.score+' /10'),track=node('div','comparison-bar-track'),fill=node('span');track.setAttribute('aria-hidden','true');fill.style.width=row.score*10+'%';track.append(fill);item.append(text,value,track);plot.append(item);}}
 select.onchange=draw;draw();chart.append(label,plot,node('p','comparison-chart-caution','Same 0–10 display, different measures. Approval is not an average rating. Missing sources stay off the chart.'));return chart;
}
function renderComparison(content,film,entry,fallbackScore='—'){
  content.replaceChildren();content.append(node('h3',null,'One scale. Different perspectives.'),node('p','comparison-intro','Shown out of 10. Tap or click a score to see its original rating and what it measures.'));
  const own=node('div','comparison-own'),identity=node('div','comparison-club-identity'),logo=node('img','comparison-club-logo');logo.src=new URL('assets/brand/la-ola-horizontal-tan-v97.webp',base);logo.alt='La Ola Cinema Club';logo.width=2172;logo.height=724;identity.append(logo,node('span',null,'Brain + Heart'));const ownValue=node('strong',null,film?String(film.clubScore):fallbackScore);if(film)ownValue.append(node('small',null,' /10'));own.append(identity,ownValue);content.append(own);
  const available=Object.entries(providers).filter(([key])=>usableRating(key,entry?.ratings?.[key]));if(!available.length)content.append(node('p','comparison-empty','No verified outside-score snapshots are saved for this title yet.'));
  const controls=node('div','comparison-group-controls');controls.setAttribute('role','group');controls.setAttribute('aria-label','Choose comparison sources');
  const sourceSections=[],buttons=[],chartSlot=node('div');
  function choose(group){for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.group===group));for(const section of sourceSections)section.hidden=group!=='All'&&section.dataset.group!==group;chartSlot.replaceChildren();if(available.length)chartSlot.append(comparisonChart(film,entry,group));}
  for(const group of['All','Audience','Critics']){const button=node('button',null,group==='All'?'All sources':group);button.type='button';button.dataset.group=group;button.onclick=()=>choose(group);buttons.push(button);controls.append(button);}content.append(controls);
  const indices=node('div','comparison-group-indices');
  for(const group of['Audience','Critics']){const result=groupComparison(film,entry,group),panel=node('section','comparison-group-index');panel.append(node('h4',null,group+' index'),node('strong',null,result.index===null?'Unavailable':result.index.toFixed(2)+' /10'),node('p',null,result.available+' of '+result.total+' source snapshots saved'));
   if(result.relation)panel.append(node('p','comparison-group-relation',result.relation==='equal'?'Club score equals this index.':'Club score is '+Math.abs(result.difference).toFixed(2)+' '+result.relation+' this index.'));
   indices.append(panel);}content.append(indices,node('p','comparison-index-note','Normalized composite indices, not average film ratings. Each available source has equal weight: Letterboxd × 2; Rotten Tomatoes approval % ÷ 10; Metacritic ÷ 10. Missing sources are excluded. Rotten Tomatoes approval measures the share of positive ratings or reviews, not how highly they rated the film.'));
  for(const group of['Audience','Critics']){
   const rows=available.filter(([key])=>providers[key].group===group);if(!rows.length)continue;const section=node('section','comparison-source-group');section.dataset.group=group;sourceSections.push(section);section.append(node('h4',null,group));
   for(const[key,p]of rows){
    const r=entry.ratings[key],row=node('details','comparison-source-row'),head=node('summary'),copy=node('span','comparison-provider'),img=node('img','comparison-provider-logo comparison-provider-logo--'+key),label=node('span','comparison-source-type',key==='rtAudience'?'Audience approval':key==='rtCritics'?'Critic approval':p.type),value=node('strong',null,String(scoreOutOfTen(key,r.value)));row.dataset.source=key;
    img.src=new URL('assets/brand/ratings/'+logos[key],base);img.alt=key.startsWith('rt')?'Rotten Tomatoes®':p.name;copy.append(img,label);value.append(node('small',null,' /10'));head.append(copy,value);head.setAttribute('aria-label',p.name+', '+scoreOutOfTen(key,r.value)+' out of 10. Original score and explanation');
    const body=node('div','comparison-source-detail'),native=node('p','comparison-native-score','Original: '+nativeScore(key,r.value));body.append(native,node('p','comparison-explanation',scoreExplanation(key,r.value)));
    const meta=node('p','comparison-source-meta');if(r.countLabel)meta.append(node('span',null,r.countLabel+' · '));else if(Number.isFinite(r.count))meta.append(node('span',null,new Intl.NumberFormat('en-US').format(r.count)+(group==='Critics'?' reviews · ':' ratings · ')));const date=node('time',null,'Checked '+checkedDate(r.checkedAt));date.dateTime=r.checkedAt;meta.append(date);body.append(meta,sourceLink('View on '+p.name+' ↗',r.url));row.append(head,body);
    row.addEventListener('keydown',e=>{if(e.key==='Escape'&&row.open){e.preventDefault();row.open=false;head.focus();}});section.append(row);
   }content.append(section);
  }
  content.append(chartSlot);choose('All');
  content.append(node('p','comparison-snapshot-note','Saved source snapshots. Open a source for its latest rating.'));
  const how=node('details','comparison-how');how.append(node('summary',null,'About the common scale'),node('p',null,'These numbers share a display scale, not a scoring method. Letterboxd and Metacritic are averages; Rotten Tomatoes measures positive-review percentages. Rescaling does not make them equivalent. The group indices are equal-weight composites of the available rescaled sources, not average film ratings. Compare them as descriptive indices; source coverage can differ between titles.'));content.append(how);
}

let comparisonDialog=null;
export function openRatingComparison(film,opener){
 // The live Unity event is deliberately not matched to an unrelated film.
 if(!film?.id||film.id==='cinema2025-258')return;
 if(comparisonDialog?.open){comparisonDialog.focus();return;}
 ensureComparisonStyles();
 const dialog=node('dialog','rating-comparison-dialog');comparisonDialog=dialog;
 dialog.setAttribute('aria-labelledby','card-rating-comparison-title');
 const header=node('header','comparison-modal-header'),titles=node('div'),heading=node('h2',null,film.title),close=node('button','comparison-modal-close','Close');
 heading.id='card-rating-comparison-title';titles.append(node('p','eyebrow','The Club & the crowd'),heading);close.type='button';close.autofocus=true;close.setAttribute('aria-label','Close ratings comparison');header.append(titles,close);
 const body=node('div','comparison-modal-body'),content=node('div','rating-comparison-content');content.setAttribute('aria-live','polite');body.append(content);dialog.append(header,body);document.body.append(dialog);
 const previousOverflow=document.documentElement.style.overflow,previousScroll={left:scrollX,top:scrollY};let cleaned=false;
 const leave=()=>{if(dialog.open)dialog.close();cleanup();};
 const cleanup=()=>{if(cleaned)return;cleaned=true;document.documentElement.style.overflow=previousOverflow;removeEventListener('pagehide',leave);dialog.remove();if(comparisonDialog===dialog)comparisonDialog=null;opener?.setAttribute('aria-expanded','false');requestAnimationFrame(()=>{if(comparisonDialog)return;scrollTo({...previousScroll,behavior:'instant'});if(opener?.isConnected)opener.focus({preventScroll:true});});};
 dialog.addEventListener('close',cleanup,{once:true});dialog.addEventListener('cancel',event=>{event.preventDefault();leave();});close.onclick=leave;
 dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)leave();});
 addEventListener('pagehide',leave);dialog.showModal();document.documentElement.style.overflow='hidden';opener?.setAttribute('aria-expanded','true');
 async function show(){
  content.replaceChildren(node('p',null,'Opening the comparison…'));
  try{const data=await loadCatalog();if(!dialog.isConnected||!dialog.open)return;renderComparison(content,film,data.films[film.id]);}
  catch{if(!dialog.isConnected||!dialog.open)return;const retry=node('button','comparison-retry','Try again');retry.type='button';retry.onclick=show;content.replaceChildren(node('p',null,'The comparison could not load right now.'),retry);}
 }
 show();
}
export function initRatingComparison(){
 if(!watching){watching=true;document.addEventListener('club-collection',event=>{collection=event.detail.films;initRatingComparison();refreshActive?.();});}
 const id=document.body.dataset.filmId,ratings=document.querySelector('.film-layout .ratings')||document.querySelector('.ratings');
 // Unity is the Tomorrowland/Insomniac live show, not the unrelated documentary.
 if(!id||id==='cinema2025-258'||!ratings){refreshActive=null;return;}if(document.querySelector('[data-rating-comparison]'))return;
 ensureComparisonStyles();
 let film=collection?.find(f=>f.id===id)||null,loaded=false,busy=false;const panel=node('details','rating-comparison');panel.dataset.ratingComparison=id;panel.id='rating-comparison';const summary=node('summary','comparison-invitation'),content=node('div','rating-comparison-content');content.setAttribute('aria-live','polite');const emblem=node('img','comparison-invitation-mark');emblem.src=new URL('assets/brand/la-ola-emblem-v2.webp',base);emblem.alt='';emblem.width=56;emblem.height=56;emblem.setAttribute('aria-hidden','true');const invitation=node('span','comparison-invitation-copy');invitation.append(node('span','comparison-invitation-label','The Club & the crowd'),node('strong',null,'See how we compare'),node('span','comparison-invitation-note','Our take. A few other perspectives.'));const indicator=node('span','comparison-invitation-toggle','+');indicator.setAttribute('aria-hidden','true');summary.append(emblem,invitation,indicator);panel.append(summary,content);ratings.after(panel);
 const original=ratings.querySelector('.rating.total dd');if(original){const button=node('button','club-score-compare');button.type='button';button.setAttribute('aria-label','Compare this Club score with audience and critic ratings');button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded','false');while(original.firstChild)button.append(original.firstChild);original.append(button);button.onclick=()=>{panel.open=!panel.open;};panel.addEventListener('toggle',()=>button.setAttribute('aria-expanded',String(panel.open)));}
 refreshActive=()=>{film=collection?.find(f=>f.id===id)||null;if(loaded&&panel.open)render();};
 function render(entry=panel._entry){renderComparison(content,film,entry,original?.textContent.trim()||'—');}
 async function show(){if(loaded||busy)return;busy=true;content.replaceChildren(node('p',null,'Opening the comparison…'));try{const data=await loadCatalog();if(!panel.isConnected)return;panel._entry=data.films[id];loaded=true;render();if(location.hash==='#rating-comparison'&&!history.state?.cinemaPosition)document.fonts?.ready.then(()=>requestAnimationFrame(()=>panel.scrollIntoView({block:'start',behavior:'instant'})));}catch{const retry=node('button','comparison-retry','Try again');retry.type='button';retry.onclick=()=>show();content.replaceChildren(node('p',null,'The comparison could not load right now.'),retry);}finally{busy=false;}}
 panel.addEventListener('toggle',()=>{if(panel.open)show();});if(location.hash==='#rating-comparison')panel.open=true;
}
