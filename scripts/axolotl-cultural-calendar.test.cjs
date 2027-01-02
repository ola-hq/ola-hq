const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const api=require('../studio/musica-axolotl/events.js');
const actualNow=Date.now;Date.now=()=>Date.parse('2026-12-16T06:00:00Z');test.after(()=>{Date.now=actualNow;});
const source=JSON.parse(fs.readFileSync(__dirname+'/../studio/musica-axolotl/events.json','utf8'));
test('primary announcements remain archived without invented years',()=>{
 const feed=api.validateFeed(source),groups=api.partitionEvents(feed.events,Date.parse('2026-12-16T05:40:00Z'));
 assert.equal(feed.events.length,10);assert.equal(groups.archive.length,10);assert.equal(groups.upcoming.length,0);
 assert.equal(feed.events.filter(e=>e.startsAt).length,3);
 for(const event of feed.events.filter(e=>!e.startsAt)){assert.equal(event.timeZone,null);assert.ok(event.dateLabel.es);assert.ok(event.dateLabel.en);}
 assert.match(api.eventDate(feed.events[1],'en'),/year not stated/);
});
test('strict data and URL guards reject unsafe or ambiguous fields',()=>{
 for(const change of [e=>e.venueUrl='javascript:alert(1)',e=>e.url='https://name:secret@example.com',e=>e.archiveOnly='yes',e=>e.dateLabel={es:'Solo'},e=>e.privateSource='/Users/private']){
  const raw=structuredClone(source);change(raw.events[0]);assert.throws(()=>api.validateFeed(raw));
 }
 const raw=structuredClone(source);raw.events[0].startsAt='2026-02-30T19:00:00-08:00';assert.throws(()=>api.validateFeed(raw));
});
test('month navigation, leap days and local-day boundaries are correct',()=>{
 assert.equal(api.monthShift('2026-12',1),'2027-01');assert.equal(api.monthShift('2026-01',-1),'2025-12');
 const leap=api.calendarMonth([],'2024-02');assert.equal(leap.days.length,29);assert.equal(leap.offset,3);
 assert.throws(()=>api.calendarMonth([],'2026-13'));
 const event={startsAt:'2027-01-01T01:00:00Z',timeZone:'America/Los_Angeles'};
 assert.equal(api.localDay(event.startsAt,event.timeZone),'2026-12-31');assert.equal(api.calendarMonth([event],'2026-12').days[30].events.length,1);
});
test('legacy feeds and postponed/cancelled labels retain their meanings',()=>{
 const feed=api.validateFeed({schemaVersion:1,updatedAt:null,events:[]});assert.equal(feed.events.length,0);
 assert.equal(api.eventLabel({status:'cancelled'},'en',true),'Cancelled');
 assert.equal(api.eventLabel({status:'postponed'},'es',true),'Nueva fecha por confirmar');
 assert.equal(api.eventLabel({status:'announced'},'en',true),'From the archive');
 const future=api.validateFeed({...source,events:[{...source.events[0],id:'later',startsAt:'2027-01-10T19:00:00-08:00',archiveOnly:false}]});
 assert.equal(api.partitionEvents(future.events,Date.parse('2026-12-15T00:00:00Z')).upcoming.length,1);
});
class Element{
 constructor(tag,doc){this.tagName=tag;this.doc=doc;this.children=[];this.attrs={};this.listeners={};this.dataset={};this.hidden=false;this.open=false;this.textContent='';}
 append(e){this.children.push(e);e.parent=this;}
 replaceChildren(){this.children=[];}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
 fire(k,event={}){for(const fn of this.listeners[k]||[])fn(event);}
 focus(){this.doc.activeElement=this;}
 scrollIntoView(){this.scrolled=true;}
 querySelector(selector){return descendants(this).find(e=>selector.startsWith('.')?(e.className||'').split(' ').includes(selector.slice(1)):e.tagName===selector)||null;}
}
function descendants(e){return e.children.flatMap(c=>[c,...descendants(c)]);}
function documentFixture(){
 const doc={documentElement:{lang:'es'},readyState:'complete',baseURI:'https://example.test/lab/musica-axolotl/',location:{origin:'https://example.test'},listeners:{},activeElement:null};
 doc.createElement=tag=>new Element(tag,doc);doc.addEventListener=(k,fn)=>(doc.listeners[k]??=[]).push(fn);doc.fire=k=>(doc.listeners[k]||[]).forEach(fn=>fn());
 doc.root=new Element('main',doc);doc.ids={};
 for(const id of ['event-bulletin','events-upcoming-tab','events-archive-tab','events-upcoming-panel','events-archive-panel','events-status','events-tabs']){const e=new Element('div',doc);doc.ids[id]=e;doc.root.append(e);}
 doc.getElementById=id=>doc.ids[id];return doc;
}
test('mounted calendar defaults to past, opens details, restores focus and changes months/language',async()=>{
 const doc=documentFixture(),before=global.fetch;let request;
 global.fetch=async(url,options)=>{request={url,options};return{ok:true,json:async()=>source};};
 try{
  api.mount(doc);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(doc.ids['events-archive-tab'].attrs['aria-selected'],'true');assert.equal(doc.ids['events-upcoming-panel'].hidden,true);
  assert.deepEqual(request.options,{credentials:'omit',cache:'no-cache'});
  const panel=doc.ids['events-archive-panel'];assert.equal(panel.querySelector('.calendar-month').textContent,'diciembre de 2026');
  assert.equal(descendants(panel).filter(e=>e.tagName==='article').length,8);
  const day=panel.querySelector('.calendar-day-button');day.fire('click');
  const details=panel.querySelector('.event-details');assert.equal(details.open,true);assert.equal(doc.activeElement.tagName,'summary');
  details.querySelector('.event-calendar-back').fire('click');assert.equal(details.open,false);assert.equal(doc.activeElement,day);
  assert.equal(panel.querySelector('.calendar-next').disabled,true);
  assert.match(doc.ids['events-status'].textContent,/3 fechas confirmadas.*7 anuncios/);
  assert.match(panel.querySelector('.calendar-day-button').attrs['aria-label'],/^2026-12-11/);
  assert.equal(panel.querySelector('.calendar-day-button').querySelector('img').className,'calendar-mascot');
  panel.querySelector('.calendar-prev').fire('click');assert.equal(panel.querySelector('.calendar-month').textContent,'septiembre de 2026');assert.equal(doc.activeElement.className,'calendar-month');
  assert.equal(panel.querySelector('.calendar-prev').disabled,true);assert.equal(descendants(panel).filter(e=>e.className==='calendar-day-button').length,2);assert.equal(descendants(panel).filter(e=>e.tagName==='article').length,9);
  panel.querySelector('.calendar-prev').fire('click');assert.equal(panel.querySelector('.calendar-month').textContent,'septiembre de 2026');
  panel.querySelector('.calendar-next').fire('click');doc.documentElement.lang='en';doc.fire('axolotl:language');
  assert.equal(panel.querySelector('.calendar-month').textContent,'December 2026');assert.equal(panel.querySelector('.event-details-toggle').textContent,'Explore gathering');
  let prevented=false;doc.ids['events-archive-tab'].fire('keydown',{key:'Home',preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(doc.activeElement,doc.ids['events-upcoming-tab']);
  assert.equal(doc.ids['events-upcoming-tab'].attrs['aria-selected'],'true');
 }finally{global.fetch=before;}
});
test('network failure stays distinct from an empty confirmed feed',async()=>{
 const doc=documentFixture(),before=global.fetch;global.fetch=async()=>({ok:false});
 try{api.mount(doc);await new Promise(resolve=>setImmediate(resolve));assert.match(doc.ids['events-upcoming-panel'].children[0].textContent,/no está disponible/);assert.equal(doc.ids['events-status'].textContent,'Consulta los anuncios en Instagram');}finally{global.fetch=before;}
});

test('populated-month navigation skips gaps and clamps both boundaries',()=>{
 const feed=api.validateFeed(source),months=api.populatedMonths(feed.events);
 assert.deepEqual(months,['2026-09','2026-12']);
 assert.equal(api.monthStep(months,'2026-12',-1),'2026-09');
 assert.equal(api.monthStep(months,'2026-09',1),'2026-12');
 assert.equal(api.monthStep(months,'2026-09',-1),'2026-09');
 assert.equal(api.monthStep(months,'2026-12',1),'2026-12');
 assert.equal(api.selectMonth(months,'1990-01'),'2026-12');
 assert.equal(api.monthStep([],'2026-12',1),null);
 assert.deepEqual(api.populatedMonths([{startsAt:'2027-01-01T01:00:00Z',timeZone:'America/Los_Angeles'}]),['2026-12']);
 assert.deepEqual(api.populatedMonths(feed.events.filter(e=>!e.startsAt)),[]);
});
test('unknown-year-only archive has no visible empty calendar and remains readable in both languages',async()=>{
 const doc=documentFixture(),before=global.fetch;
 global.fetch=async()=>({ok:true,json:async()=>({...source,events:source.events.filter(e=>!e.startsAt)})});
 try{
  api.mount(doc);await new Promise(resolve=>setImmediate(resolve));
  const panel=doc.ids['events-archive-panel'];
  assert.equal(panel.querySelector('.cultural-calendar').hidden,true);
  assert.equal(descendants(panel).filter(e=>e.tagName==='article').length,7);
  assert.match(panel.querySelector('.calendar-undated-note').textContent,/fuera del calendario/);
  doc.documentElement.lang='en';doc.fire('axolotl:language');
  assert.equal(panel.querySelector('.cultural-calendar').hidden,true);
  assert.match(panel.querySelector('.calendar-undated-note').textContent,/outside the calendar/);
  assert.match(doc.ids['events-status'].textContent,/0 confirmed calendar dates.*7 announcements/);
 }finally{global.fetch=before;}
});
test('latest control returns to December and tab switches retain a populated month',async()=>{
 const doc=documentFixture(),before=global.fetch;global.fetch=async()=>({ok:true,json:async()=>source});
 try{
  api.mount(doc);await new Promise(resolve=>setImmediate(resolve));const panel=doc.ids['events-archive-panel'];
  panel.querySelector('.calendar-prev').fire('click');
  doc.ids['events-upcoming-tab'].fire('click');doc.ids['events-archive-tab'].fire('click');
  assert.equal(panel.querySelector('.calendar-month').textContent,'septiembre de 2026');
  panel.querySelector('.calendar-today').fire('click');
  assert.equal(panel.querySelector('.calendar-month').textContent,'diciembre de 2026');
  assert.equal(doc.activeElement.className,'calendar-today');assert.equal(panel.querySelector('.calendar-next').disabled,true);
 }finally{global.fetch=before;}
});
