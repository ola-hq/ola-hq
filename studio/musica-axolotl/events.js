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
    const allowed=['id','title','description','startsAt','endsAt','timeZone','venue','city','url','poster','posterAlt','status'];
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
      const status=event.status;
      if (!['announced','postponed','cancelled'].includes(status)) throw new Error('event-status');
      let poster=null;
      if (event.poster!=null) {
        if (typeof event.poster!=='string' || !/^assets\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:png|jpe?g|webp)$/.test(event.poster)) throw new Error('poster-path');
        poster=event.poster;
      }
      return {id,title:bilingual(event.title,140,'event-title'),description:bilingual(event.description,700,'event-description',true),startsAt,endsAt,timeZone,venue:text(event.venue,160,'venue',true),city:text(event.city,120,'city',true),url:publicURL(event.url),poster,posterAlt:bilingual(event.posterAlt,220,'poster-alt',!poster),status};
    });
    return {schemaVersion:1,updatedAt,events};
  }
  function localDay(value,timeZone) {
    return new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
  }
  function partitionEvents(events, now=Date.now()) {
    const upcoming=[],archive=[];
    for (const event of events) {
      const future=!event.startsAt || (event.endsAt ? Date.parse(event.endsAt)>=now : Date.parse(event.startsAt)>=now || localDay(event.startsAt,event.timeZone)===localDay(now,event.timeZone));
      (future?upcoming:archive).push(event);
    }
    upcoming.sort((a,b)=>(a.startsAt?Date.parse(a.startsAt):Infinity)-(b.startsAt?Date.parse(b.startsAt):Infinity));
    archive.sort((a,b)=>Date.parse(b.startsAt)-Date.parse(a.startsAt));
    return {upcoming,archive};
  }
  function eventDate(event,language) {
    const lang=language==='en'?'en':'es';
    return event.startsAt ? new Intl.DateTimeFormat(lang==='es'?'es-MX':'en-US',{timeZone:event.timeZone,dateStyle:'long',timeStyle:'short'}).format(new Date(event.startsAt)) : COPY[lang].pending;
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
      let selected=0,feed={events:[]},loadState='loading';
      function add(parent,tag,className,value) {
        const element=doc.createElement(tag);
        if (className) element.className=className;
        if (value!==undefined) element.textContent=value;
        parent.append(element);return element;
      }
      function draw() {
        const lang=doc.documentElement.lang==='en'?'en':'es',copy=COPY[lang];
        const groups=partitionEvents(feed.events);
        tabs.forEach((tab,index)=>{
          tab.textContent=index?copy.archive:copy.upcoming;
          tab.setAttribute('aria-selected',String(index===selected));tab.tabIndex=index===selected?0:-1;
          panels[index].hidden=index!==selected;
          const panel=panels[index],events=loadState==='ready'?(index?groups.archive:groups.upcoming):[];
          panel.replaceChildren();
          if (!events.length) add(panel,'p','events-empty',feedStateText(loadState,lang,index===1));
          const grid=add(panel,'div','event-bulletin-grid');
          for (const event of events) {
            const article=add(grid,'article','event-announcement');article.dataset.eventId=event.id;
            if (event.poster) {
              const image=add(article,'img','event-poster');image.src=event.poster;image.alt=event.posterAlt[lang];image.loading='lazy';image.decoding='async';
            }
            add(article,'span','event-status',eventLabel(event,lang,index===1));
            add(article,'h3','',event.title[lang]);
            const when=add(article,'time','event-date',eventDate(event,lang));if(event.startsAt)when.dateTime=event.startsAt;
            add(article,'p','event-place',[event.venue,event.city].filter(Boolean).join(' · ')||copy.venue);
            if (event.description[lang]) add(article,'p','event-description',event.description[lang]);
            if (event.url) {const link=add(article,'a','pill',copy.details+' ↗');link.href=event.url;link.target='_blank';link.rel='noopener noreferrer';}
          }
        });
        status.textContent=loadState==='ready'?copy.count((selected?groups.archive:groups.upcoming).length):loadState==='loading'?copy.loading:copy.unavailableStatus;
      }
      tabs.forEach((tab,index)=>{
        tab.addEventListener('click',()=>{selected=index;draw();});
        tab.addEventListener('keydown',event=>{
          if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
          event.preventDefault();selected=event.key==='Home'?0:event.key==='End'?1:1-selected;draw();tabs[selected].focus();
        });
      });
      doc.addEventListener('axolotl:language',draw);
      doc.getElementById('events-tabs').hidden=false;
      draw();
      try {
        const url=new URL('events.json',doc.baseURI);
        if (url.origin!==doc.location.origin) throw new Error('same-origin-events');
        const response=await fetch(url.href,{credentials:'omit',cache:'no-cache'});
        if (!response.ok) throw new Error('event-load');
        feed=validateFeed(await response.json());loadState='ready';
      } catch (_) { loadState='unavailable';feed={events:[]}; }
      draw();
    };
    if (doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
  }
  return {validateFeed,partitionEvents,eventDate,eventLabel,feedStateText,publicURL,mount};
});
