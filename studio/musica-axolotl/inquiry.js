(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AxolotlInquiry = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const recipient = 'musicaaxolotl@gmail.com';
  const fields = [
    ['name', 'Nombre', 'Name', 100],
    ['email', 'Correo de respuesta', 'Reply email', 254],
    ['phone', 'Teléfono', 'Phone', 50],
    ['occasion', 'Encuentro', 'Gathering', 100],
    ['date', 'Fecha tentativa', 'Proposed date', 40],
    ['city', 'Ciudad o lugar', 'City or venue', 150],
    ['duration', 'Duración aproximada', 'Approximate performance length', 100],
    ['audience', 'Público estimado', 'Estimated audience', 100],
    ['budget', 'Presupuesto aproximado', 'Budget range', 100],
    ['sound', 'Sonido disponible', 'Sound equipment provided', 200],
    ['notes', 'Detalles de la idea', 'Your idea', 800]
  ];
  const occasions = {
    cultural: ['Evento cultural', 'Cultural event'],
    celebration: ['Boda / celebración', 'Wedding / celebration'],
    fandango: ['Fandango', 'Fandango'],
    other: ['Por conversar', 'Let’s discuss']
  };
  function clean(value, limit, multiline) {
    const text = String(value == null ? '' : value).replace(/\r\n?/g, '\n');
    const bounded = text.replace(multiline ? /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g : /[\x00-\x1f\x7f]/g, multiline ? '' : ' ').trim().slice(0, limit);
    return bounded.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, function (part) { return part.length === 2 ? part : '\uFFFD'; });
  }
  function buildInquiry(input, language) {
    const en = language === 'en';
    const values = {};
    for (const [key, , , limit] of fields) values[key] = clean(input[key], limit, key === 'notes');
    if (!values.name) throw new Error('name-required');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email)) throw new Error('email-required');
    values.occasion = (occasions[input.occasion] || occasions.other)[en ? 1 : 0];
    const lines = [en ? 'Hello Música Axolotl,' : 'Hola, Música Axolotl:', '', en ? 'I would like to talk about music for this gathering:' : 'Me gustaría conversar sobre música para este encuentro:', ''];
    for (const [key, esLabel, enLabel] of fields) {
      if (key === 'phone' && !values[key]) continue;
      lines.push((en ? enLabel : esLabel) + ': ' + (values[key] || (en ? 'To be discussed' : 'Por conversar')));
    }
    lines.push('', en ? 'Thank you. Please reply to the email above.' : 'Gracias. Pueden responder al correo indicado arriba.');
    const subject = en ? 'Booking inquiry · Música Axolotl' : 'Consulta para Música Axolotl';
    const body = lines.join('\n');
    return { recipient, subject, body, mailto: 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body) };
  }
  return { buildInquiry };
});
