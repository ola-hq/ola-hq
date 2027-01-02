let language=new URLSearchParams(location.search).get('lang')==='en'?'en':'es';
const lang=document.getElementById('language'),menu=document.getElementById('nav-toggle');
document.documentElement.classList.add('has-brand-js');document.documentElement.dataset.navOpen='false';
function closeMenu(){menu.setAttribute('aria-expanded','false');document.documentElement.dataset.navOpen='false'}
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));document.documentElement.dataset.navOpen=String(open)});
document.querySelectorAll('#site-navigation a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus()}});
function renderLanguage(){document.documentElement.lang=language;document.querySelectorAll('[data-es]').forEach(e=>{e.innerHTML=e.dataset[language]});document.querySelectorAll('[data-aria-es]').forEach(e=>e.setAttribute('aria-label',e.dataset[language==='es'?'ariaEs':'ariaEn']));lang.textContent=language==='es'?'🇺🇸 English':'🇲🇽 Español';const languageState=document.getElementById('language-state');if(languageState)languageState.textContent=language==='es'?'🇲🇽 ES':'🇺🇸 EN';lang.setAttribute('aria-label',language==='es'?'Read in English':'Leer en español');if(gallery.open)renderGallery();document.dispatchEvent(new Event('axolotl:language'))}
lang.addEventListener('click',()=>{language=language==='es'?'en':'es';renderLanguage()});
const allowedEmbeds=['DB7KlbesvZ8','DPAtp-JjoxK'];document.querySelectorAll('[data-load-embed]').forEach(button=>button.addEventListener('click',()=>{const code=button.dataset.loadEmbed;if(!allowedEmbeds.includes(code))return;const frame=document.createElement('iframe');frame.src='https://www.instagram.com/p/'+code+'/embed/';frame.title=(language==='es'?'Presentación en Instagram: ':'Performance on Instagram: ')+code;frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';frame.setAttribute('allow','fullscreen');frame.setAttribute('allowfullscreen','');const slot=document.getElementById('video-'+code);slot.replaceChildren(frame);slot.classList.add('embed-active')}));
const galleryImages=[{"src": "assets/live-posadas-musicians.jpg", "es": "El son, en vivo.", "en": "Son jarocho, live.", "credit": "@photovato · Cultura Con Llantas", "source": "https://www.instagram.com/p/DgeSf6LGyf-/?img_index=4"}, {"src": "assets/archive-posadas-ensemble.jpg", "es": "El ensamble entre la comunidad.", "en": "The ensemble among the community.", "credit": "@photovato · Cultura Con Llantas", "source": "https://www.instagram.com/p/DgeSf6LGyf-/?img_index=3"}, {"src": "assets/archive-posadas-community.jpg", "es": "Una tradición que se comparte.", "en": "A tradition shared together.", "credit": "@photovato · Cultura Con Llantas", "source": "https://www.instagram.com/p/DgeSf6LGyf-/?img_index=2"}, {"src": "assets/martin-ucr-2025.jpg", "es": "Martincito · Archivo de formación con UCR Mariachi Los Alteños.", "en": "Martincito · Education archive with UCR Mariachi Los Alteños.", "credit": "@musica_axolotl", "source": "https://www.instagram.com/p/DJnal5dPWX0/"}, {"src": "assets/miguel-ayala-2025.jpg", "es": "Miguelito · Archivo de la Orquesta de Ayala High School.", "en": "Miguelito · Ayala High School Orchestra archive.", "credit": "@musica_axolotl", "source": "https://www.instagram.com/p/DJnaBLCP4Kf/"}, {"src": "assets/trio-blue-owner179.jpg", "es": "Tres hermanos sobre el escenario.", "en": "Three brothers on stage.", "credit": "Archivo de Música Axolotl", "source": ""}, {"src": "assets/trio-green-owner181.jpg", "es": "Una historia musical en familia.", "en": "A family story in music.", "credit": "Archivo de Música Axolotl", "source": ""}, {"src": "assets/trio-black-ties-owner180.jpg", "es": "Música Axolotl · Del archivo del ensamble.", "en": "Música Axolotl · From the ensemble archive.", "credit": "Archivo de Música Axolotl", "source": ""}];
const gallery=document.getElementById('gallery-dialog');let galleryIndex=0,galleryTrigger=null;
function renderGallery(){const p=galleryImages[galleryIndex],img=document.getElementById('gallery-image');img.src=p.src;img.alt=p[language];document.getElementById('gallery-caption').textContent=p[language];document.getElementById('gallery-credit').textContent=p.credit;const source=document.getElementById('gallery-source');source.hidden=!p.source;if(p.source){source.href=p.source;source.textContent=language==='es'?'Ver publicación original ↗':'View original post ↗'}else source.removeAttribute('href')}
document.querySelectorAll('[data-gallery-index]').forEach(button=>button.addEventListener('click',()=>{galleryTrigger=button;galleryIndex=Number(button.dataset.galleryIndex);renderGallery();gallery.showModal()}));document.getElementById('gallery-prev').addEventListener('click',()=>{galleryIndex=(galleryIndex+galleryImages.length-1)%galleryImages.length;renderGallery()});document.getElementById('gallery-next').addEventListener('click',()=>{galleryIndex=(galleryIndex+1)%galleryImages.length;renderGallery()});document.getElementById('gallery-close').addEventListener('click',()=>gallery.close());gallery.addEventListener('close',()=>galleryTrigger?.focus());gallery.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();document.getElementById('gallery-prev').click()}if(e.key==='ArrowRight'){e.preventDefault();document.getElementById('gallery-next').click()}});renderLanguage();

(function () {
  'use strict';
  const form = document.getElementById('inquiry');
  const dialog = document.getElementById('inquiry-dialog');
  const preview = document.getElementById('inquiry-message');
  const email = document.getElementById('inquiry-email');
  const status = document.getElementById('inquiry-status');
  const prepare = document.getElementById('prepare-inquiry');
  let lastMessage = null;
  function values() {
    const result = {};
    const ids = {name: 'contact-name', email: 'contact-email', phone: 'contact-phone', occasion: 'occasion', date: 'date', city: 'city', duration: 'duration', audience: 'audience', budget: 'budget', sound: 'sound', notes: 'notes'};
    for (const key of Object.keys(ids)) result[key] = document.getElementById(ids[key]).value;
    return result;
  }
  function updateMessage() {
    lastMessage = AxolotlInquiry.buildInquiry(values(), language);
    preview.value = lastMessage.body;
    email.href = lastMessage.mailto;
    status.textContent = '';
  }
  const fields = document.getElementById('inquiry-fields');
  const fallback = document.getElementById('inquiry-fallback');
  const error = document.getElementById('inquiry-error');
  const nameField = document.getElementById('contact-name');
  const emailField = document.getElementById('contact-email');
  const directEmail = email.getAttribute('href');
  if (!window.AxolotlInquiry || typeof window.AxolotlInquiry.buildInquiry !== 'function' ||
      typeof dialog.showModal !== 'function') return;

  let invalidField = null;
  function clearError() {
    if (invalidField) {
      invalidField.removeAttribute('aria-invalid');
      invalidField.removeAttribute('aria-describedby');
    }
    invalidField = null;
    error.textContent = '';
    error.hidden = true;
  }
  function showError(field, focus = true) {
    clearError();
    invalidField = field;
    const en = language === 'en';
    if (field === nameField) {
      error.textContent = en ? 'Enter your name.' : 'Escribe tu nombre.';
    } else if (field === emailField) {
      error.textContent = en ? 'Enter a complete email address, including the domain ending.' : 'Escribe un correo completo, incluido el final del dominio.';
    } else {
      error.textContent = en ? 'We could not prepare the draft. Use the email link above.' : 'No se pudo preparar el borrador. Usa el enlace de correo de arriba.';
    }
    error.hidden = false;
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', error.id);
      if (focus) field.focus();
    } else if (focus) {
      error.focus();
    }
  }
  form.addEventListener('input', event => {
    if (!invalidField || invalidField === event.target) clearError();
  });
  form.addEventListener('invalid', event => {
    if (event.target === nameField || (event.target === emailField && nameField.validity.valid)) {
      showError(event.target);
    }
  }, true);
  form.addEventListener('submit', event => {
    event.preventDefault();
    clearError();
    if (!form.reportValidity()) return;
    try {
      updateMessage();
      dialog.showModal();
    } catch (failure) {
      showError(failure.message === 'name-required' ? nameField :
                failure.message === 'email-required' ? emailField : null);
    }
  });
  document.getElementById('close-inquiry').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    lastMessage = null;
    email.setAttribute('href', directEmail);
    preview.value = '';
    status.textContent = '';
    prepare.focus();
  });
  document.getElementById('copy-inquiry').addEventListener('click', async () => {
    const message = lastMessage;
    if (!message || !dialog.open) return;
    try {
      await navigator.clipboard.writeText(message.body);
      if (message !== lastMessage || !dialog.open) return;
      status.textContent = language === 'es' ? 'Consulta copiada. Puedes pegarla en tu correo.' : 'Inquiry copied. You can paste it into your email.';
    } catch (_) {
      if (message !== lastMessage || !dialog.open) return;
      preview.focus();
      preview.select();
      status.textContent = language === 'es' ? 'Selecciona y copia el mensaje para pegarlo en tu correo.' : 'Select and copy the message to paste it into your email.';
    }
  });
  lang.addEventListener('click', () => {
    if (!error.hidden) showError(invalidField, false);
  });
  // Only enable the local composer once validation and review handlers are ready.
  fields.disabled = false;
  prepare.disabled = false;
  fields.hidden = false;
  fallback.hidden = true;
})();
