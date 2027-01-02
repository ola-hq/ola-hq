(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.AxolotlEvents = api; api.mount(root.document); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const COPY = {
    es: {pending:'Fecha por confirmar', venue:'Lugar por confirmar', announced:'Próximo encuentro', archivedAnnounced:'Del archivo', loading:'Preparando la agenda…', unavailable:'La agenda no está disponible en este momento. Consulta los anuncios oficiales de la banda en Instagram.', unavailableStatus:'Consulta los anuncios en Instagram', postponed:'Nueva fecha por confirmar', cancelled:'Cancelado', details:'Ver anuncio', upcoming:'Próximos', archive:'Encuentros anteriores', emptyUpcoming:'Aquí aparecerán las próximas fechas confirmadas por la banda. Consulta también sus anuncios oficiales.', emptyArchive:'Descubre los encuentros documentados en la trayectoria y el archivo fotográfico.', count:n=>`${n} ${n===1?'encuentro':'encuentros'}`},
    en: {pending:'Date to be confirmed', venue:'Venue to be confirmed', announced:'Upcoming gathering', archivedAnnounced:'From the archive', loading:'Preparing the events bulletin…', unavailable:'The events bulletin is unavailable right now. See the band’s official announcements on Instagram.', unavailableStatus:'See announcements on Instagram', postponed:'New date to be confirmed', cancelled:'Cancelled', details:'View announcement', upcoming:'Upcoming', archive:'Past gatherings', emptyUpcoming:'The band’s next confirmed dates will appear here. You can also follow its official announcements.', emptyArchive:'Explore documented gatherings in the history and photo archive.', count:n=>`${n} ${n===1?'gathering':'gatherings'}`}
  };
  function text(value, limit, label, optional=false) {
    if (optional && (value===undefined || value===null || value==='')) return '';
    if (typeof value!=='string' || !value.trim() || value.length>limit) throw new Error(label);
    return value.trim();
  }
  function bilingual(value, limit, label, optional=false) {
    if (optional && value==null) return {es:'',en:''};
    if (!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).some(k=>!['es','en'].includes(k))) throw new Error(label);
    return {es:text(value.es,limit,label,optional),en:text(value.en,limit,label,optional)};
  }
  function date(value, label, optional=true) {
    if (optional && value==null) return null;
    if (typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(label);
    const [year,month,day]=value.slice(0,10).split('-').map(Number);
    if (month<1 || month>12 || day<1 || day>new Date(Date.UTC(year,month,0)).getUTCDate()) throw new Error(label);
    return value;
  }
  function publicURL(value) {
    if (value==null || value==='') return null;
    if (typeof value!=='string' || value.length>2048) throw new Error('public-url');
    const url=new URL(value);
    if (url.protocol!=='https:' || url.username || url.password) throw new Error('public-url');
    return url.href;
  }
  function validateFeed(raw) {
    if (!raw || raw.schemaVersion!==1 || !Array.isArray(raw.events) || raw.events.length>100 || Object.keys(raw).some(k=>!['schemaVersion','updatedAt','events'].includes(k))) throw new Error('event-feed');
    const updatedAt=date(raw.updatedAt,'updated-at');
    const ids=new Set();
    const allowed=['id','title','description','startsAt','endsAt','timeZone','venue','city','url','poster','posterAlt','status','archiveOnly','dateLabel','venueContext','venueUrl'];
    const events=raw.events.map(event=>{
      if (!event || typeof event!=='object' || Array.isArray(event) || Object.keys(event).some(k=>!allowed.includes(k))) throw new Error('event-fields');
      const id=text(event.id,80,'event-id');
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ids.has(id)) throw new Error('event-id');
      ids.add(id);
      const startsAt=date(event.startsAt,'start-date');
      const endsAt=date(event.endsAt,'end-date');
      let timeZone=null;
      if (startsAt) {
        timeZone=text(event.timeZone,80,'time-zone');
        new Intl.DateTimeFormat('en',{timeZone}).format(new Date(startsAt));
      } else if (event.timeZone!=null) throw new Error('time-zone-without-date');
      if (endsAt && (!startsAt || Date.parse(endsAt)<Date.parse(startsAt))) throw new Error('end-date');
      if (event.archiveOnly!==undefined && typeof event.archiveOnly!=='boolean') throw new Error('archive-only');
      const archiveOnly=event.archiveOnly===true;
      const dateLabel=bilingual(event.dateLabel,180,'date-label',event.dateLabel==null);
      const venueContext=bilingual(event.venueContext,700,'venue-context',event.venueContext==null);
      const venueUrl=publicURL(event.venueUrl);
      const status=event.status;
      if (!['announced','postponed','cancelled'].includes(status)) throw new Error('event-status');
      let poster=null;
      if (event.poster!=null) {
        if (typeof event.poster!=='string' || !/^assets\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:png|jpe?g|webp)$/.test(event.poster)) throw new Error('poster-path');
        poster=event.poster;
      }
      return {archiveOnly,dateLabel,venueContext,venueUrl,id,title:bilingual(event.title,140,'event-title'),description:bilingual(event.description,700,'event-description',true),startsAt,endsAt,timeZone,venue:text(event.venue,160,'venue',true),city:text(event.city,120,'city',true),url:publicURL(event.url),poster,posterAlt:bilingual(event.posterAlt,220,'poster-alt',!poster),status};
    });
    return {schemaVersion:1,updatedAt,events};
  }
  function localDay(value,timeZone) {
    const parts=new Intl.DateTimeFormat('en',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
    const field=name=>parts.find(part=>part.type===name).value;
    return `${field('year')}-${field('month')}-${field('day')}`;
  }
  function partitionEvents(events, now=Date.now()) {
    const upcoming=[],archive=[];
    for (const event of events) {
      const future=!event.archiveOnly && (!event.startsAt || (event.endsAt ? Date.parse(event.endsAt)>=now : Date.parse(event.startsAt)>=now || localDay(event.startsAt,event.timeZone)===localDay(now,event.timeZone)));
      (future?upcoming:archive).push(event);
    }
    upcoming.sort((a,b)=>(a.startsAt?Date.parse(a.startsAt):Infinity)-(b.startsAt?Date.parse(b.startsAt):Infinity));
    archive.sort((a,b)=>(b.startsAt?Date.parse(b.startsAt):-Infinity)-(a.startsAt?Date.parse(a.startsAt):-Infinity));
    return {upcoming,archive};
  }
  function eventDate(event,language) {
    const lang=language==='en'?'en':'es';
    return event.startsAt ? new Intl.DateTimeFormat(lang==='es'?'es-MX':'en-US',{timeZone:event.timeZone,dateStyle:'long',timeStyle:'short'}).format(new Date(event.startsAt)) : event.dateLabel?.[lang] || COPY[lang].pending;
  }
  function monthShift(month,delta) {
    const [year,number]=month.split('-').map(Number), instant=new Date(Date.UTC(year,number-1+delta,1));
    return `${instant.getUTCFullYear()}-${String(instant.getUTCMonth()+1).padStart(2,'0')}`;
  }
  function populatedMonths(events) {
    return [...new Set(events.filter(event=>event.startsAt).map(event=>localDay(event.startsAt,event.timeZone).slice(0,7)))].sort();
  }
  function selectMonth(months,preferred) {
    return months.includes(preferred)?preferred:months[months.length-1]||null;
  }
  function monthStep(months,current,delta) {
    if(!months.length)return null;
    const index=months.indexOf(selectMonth(months,current));
    return months[Math.max(0,Math.min(months.length-1,index+Math.sign(delta)))];
  }
  function calendarMonth(events,month) {
    if (!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(month))throw new Error('calendar-month');
    const [year,number]=month.split('-').map(Number);
    const days=new Date(Date.UTC(year,number,0)).getUTCDate(),offset=(new Date(Date.UTC(year,number-1,1)).getUTCDay()+6)%7;
    return {month,offset,days:Array.from({length:days},(_,index)=>{
      const date=`${month}-${String(index+1).padStart(2,'0')}`;
      return {date,number:index+1,events:events.filter(event=>event.startsAt && localDay(event.startsAt,event.timeZone)===date)};
    })};
  }
  function eventLabel(event, language, archived=false) {
    const copy=COPY[language==='en'?'en':'es'];
    return archived && event.status==='announced' ? copy.archivedAnnounced : copy[event.status];
  }
  function feedStateText(state, language, archived=false) {
    const copy=COPY[language==='en'?'en':'es'];
    return state==='loading' ? copy.loading : state==='unavailable' ? copy.unavailable : archived ? copy.emptyArchive : copy.emptyUpcoming;
  }
  function mount(doc) {
    if (!doc) return;
    const init=async()=>{
      const region=doc.getElementById('event-bulletin');
      if (!region) return;
      const tabs=[doc.getElementById('events-upcoming-tab'),doc.getElementById('events-archive-tab')];
      const panels=[doc.getElementById('events-upcoming-panel'),doc.getElementById('events-archive-panel')];
      const status=doc.getElementById('events-status');
      let selected=0,feed={events:[]},loadState='loading',month=localDay(Date.now(),'America/Los_Angeles').slice(0,7);
      const UI={
        es:{previous:'Mes anterior',next:'Mes siguiente',today:'Más reciente',calendar:'Calendario cultural',undated:'Más encuentros del archivo',undatedNote:'Estos anuncios aparecen aquí, fuera del calendario, porque su año o fecha completa no está confirmado.',details:'Explorar encuentro',back:'Volver al calendario',when:'Cuándo',where:'Dónde',about:'El encuentro',culture:'El lugar y su cultura',venue:'Explorar el lugar',emptyMonth:'No hay fechas documentadas en este mes.',week:['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'],coverage:(dated,undated)=>`${dated} ${dated===1?'fecha confirmada en el calendario':'fechas confirmadas en el calendario'}${undated?` · ${undated} anuncios con fecha incompleta, debajo`:''}`,day:n=>`${n} encuentro${n===1?'':'s'}`},
        en:{previous:'Previous month',next:'Next month',today:'Latest',calendar:'Cultural calendar',undated:'More gatherings from the archive',undatedNote:'These announcements appear here, outside the calendar, because their year or full date is not confirmed.',details:'Explore gathering',back:'Back to calendar',when:'When',where:'Where',about:'The gathering',culture:'The place and its culture',venue:'Explore the venue',emptyMonth:'No documented dates in this month.',week:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],coverage:(dated,undated)=>`${dated} confirmed calendar ${dated===1?'date':'dates'}${undated?` · ${undated} announcements with incomplete dates below`:''}`,day:n=>`${n} gathering${n===1?'':'s'}`}
      };
      function add(parent,tag,className,value) {
        const element=doc.createElement(tag);
        if (className) element.className=className;
        if (value!==undefined) element.textContent=value;
        parent.append(element);return element;
      }
      function button(parent,className,label,action) {
        const item=add(parent,'button',className,label);item.type='button';item.addEventListener('click',action);return item;
      }
      function link(parent,label,url) {
        if (!url)return;
        const item=add(parent,'a','pill',label+' ↗');item.href=url;item.target='_blank';item.rel='noopener noreferrer';
      }
      function draw() {
        const lang=doc.documentElement.lang==='en'?'en':'es',copy=COPY[lang],ui=UI[lang];
        const groups=partitionEvents(feed.events);
        tabs.forEach((tab,index)=>{
          tab.textContent=index?copy.archive:copy.upcoming;
          tab.setAttribute('aria-selected',String(index===selected));tab.tabIndex=index===selected?0:-1;
          panels[index].hidden=index!==selected;
          const panel=panels[index],events=loadState==='ready'?(index?groups.archive:groups.upcoming):[];
          panel.replaceChildren();
          if (loadState!=='ready' || !events.length) {add(panel,'p','events-empty',feedStateText(loadState,lang,index===1));return;}
          const months=populatedMonths(events),visibleMonth=selectMonth(months,month);
          if(index===selected && visibleMonth)month=visibleMonth;
          const calendar=add(panel,'section','cultural-calendar');calendar.setAttribute('aria-label',ui.calendar);
          calendar.hidden=!visibleMonth;
          const controls=add(calendar,'div','calendar-controls');
          const move=(delta,focusClass)=>{
            month=monthStep(months,visibleMonth,delta);draw();
            const control=panel.querySelector('.'+focusClass);
            (control&&!control.disabled?control:panel.querySelector('.calendar-month'))?.focus();
          };
          const previous=button(controls,'calendar-prev','←',()=>move(-1,'calendar-prev'));previous.setAttribute('aria-label',ui.previous);previous.disabled=!visibleMonth||visibleMonth===months[0];
          const heading=add(controls,'h3','calendar-month',visibleMonth?new Intl.DateTimeFormat(lang==='es'?'es-MX':'en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(visibleMonth+'-01T12:00:00Z')):ui.undated);heading.setAttribute('aria-live','polite');heading.tabIndex=-1;
          const next=button(controls,'calendar-next','→',()=>move(1,'calendar-next'));next.setAttribute('aria-label',ui.next);next.disabled=!visibleMonth||visibleMonth===months[months.length-1];
          const latest=button(controls,'calendar-today',ui.today,()=>{month=months[months.length-1];draw();panel.querySelector('.calendar-today')?.focus();});latest.disabled=!visibleMonth;
          const weekdays=add(calendar,'div','calendar-weekdays');weekdays.setAttribute('aria-hidden','true');ui.week.forEach(day=>add(weekdays,'span','',day));
          const grid=add(calendar,'div','calendar-grid'),model=calendarMonth(events,visibleMonth||month),dateButtons=new Map(),detailsById=new Map();
          for(let blank=0;blank<model.offset;blank++){const cell=add(grid,'div','calendar-day calendar-blank');cell.setAttribute('aria-hidden','true');}
          for(const day of model.days){
            const cell=add(grid,'div','calendar-day'+(day.events.length?' has-events':''));
            if(day.date===localDay(Date.now(),'America/Los_Angeles'))cell.setAttribute('aria-current','date');
            if(!day.events.length){add(cell,'span','calendar-date-number',String(day.number));continue;}
            const item=button(cell,'calendar-day-button','',()=>{
              const target=detailsById.get(day.events[0].id);if(!target)return;
              target.details.open=true;target.summary.focus();target.details.scrollIntoView?.({block:'nearest',behavior:'auto'});
            });
            item.setAttribute('aria-label',day.date+' · '+day.events.map(event=>event.title[lang]).join(' · '));
            add(item,'span','calendar-date-number',String(day.number));
            const mascot=add(item,'img','calendar-mascot');mascot.src='assets/axolotl-face-original-study04.png';mascot.alt='';mascot.setAttribute('aria-hidden','true');mascot.width=52;mascot.height=28;
            add(item,'span','calendar-day-title',day.events[0].title[lang]);
            if(day.events.length>1)add(item,'span','calendar-event-count','+'+(day.events.length-1));
            day.events.forEach(event=>dateButtons.set(event.id,item));
          }
          const dated=events.filter(event=>event.startsAt&&localDay(event.startsAt,event.timeZone).slice(0,7)===visibleMonth),undated=events.filter(event=>!event.startsAt);
          if(!dated.length)add(calendar,'p','calendar-empty-month',ui.emptyMonth);
          function cards(items,parent){
            const list=add(parent,'div','event-bulletin-grid');
            for(const event of items){
              const article=add(list,'article','event-announcement');article.dataset.eventId=event.id;
              if(event.poster){const image=add(article,'img','event-poster');image.src=event.poster;image.alt=event.posterAlt[lang];image.loading='lazy';image.decoding='async';}
              add(article,'span','event-status',eventLabel(event,lang,index===1));
              add(article,'h3','',event.title[lang]);
              const when=add(article,'time','event-date',eventDate(event,lang));if(event.startsAt)when.dateTime=event.startsAt;
              add(article,'p','event-place',[event.venue,event.city].filter(Boolean).join(' · ')||copy.venue);
              const details=add(article,'details','event-details'),summary=add(details,'summary','event-details-toggle',ui.details);
              const body=add(details,'div','event-details-body');
              add(body,'h4','',ui.when);add(body,'p','',eventDate(event,lang));
              add(body,'h4','',ui.where);add(body,'p','',[event.venue,event.city].filter(Boolean).join(' · ')||copy.venue);
              if(event.description[lang]){add(body,'h4','',ui.about);add(body,'p','',event.description[lang]);}
              if(event.venueContext?.[lang]){add(body,'h4','',ui.culture);add(body,'p','',event.venueContext[lang]);}
              link(body,copy.details,event.url);link(body,ui.venue,event.venueUrl);
              button(body,'event-calendar-back',ui.back,()=>{details.open=false;(dateButtons.get(event.id)||summary).focus();});
              detailsById.set(event.id,{details,summary});
            }
          }
          cards(dated,calendar);
          if(undated.length){const section=add(panel,'section','calendar-undated');add(section,'h3','',ui.undated);add(section,'p','calendar-undated-note',ui.undatedNote);cards(undated,section);}
        });
        const selectedEvents=selected?groups.archive:groups.upcoming;
        status.textContent=loadState==='ready'?ui.coverage(selectedEvents.filter(event=>event.startsAt).length,selectedEvents.filter(event=>!event.startsAt).length):loadState==='loading'?copy.loading:copy.unavailableStatus;
      }
      tabs.forEach((tab,index)=>{
        tab.addEventListener('click',()=>{selected=index;draw();});
        tab.addEventListener('keydown',event=>{
          if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
          event.preventDefault();selected=event.key==='Home'?0:event.key==='End'?1:1-selected;draw();tabs[selected].focus();
        });
      });
      doc.addEventListener('axolotl:language',draw);
      doc.getElementById('events-tabs').hidden=false;draw();
      try{
        const url=new URL('events.json',doc.baseURI);if(url.origin!==doc.location.origin)throw new Error('same-origin-events');
        const response=await fetch(url.href,{credentials:'omit',cache:'no-cache'});if(!response.ok)throw new Error('event-load');
        feed=validateFeed(await response.json());loadState='ready';const groups=partitionEvents(feed.events);
        if(!groups.upcoming.length&&groups.archive.length)selected=1;
        const anchor=(selected?groups.archive:groups.upcoming).find(event=>event.startsAt);
        if(anchor)month=localDay(anchor.startsAt,anchor.timeZone).slice(0,7);
      }catch(_){loadState='unavailable';feed={events:[]};}
      draw();
    };
    if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
  }
  return {validateFeed,partitionEvents,eventDate,eventLabel,feedStateText,publicURL,localDay,monthShift,populatedMonths,selectMonth,monthStep,calendarMonth,mount};
});
