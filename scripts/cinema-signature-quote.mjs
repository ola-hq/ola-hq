import {dirname,relative} from 'node:path';

export function withCinemaSignatureQuote(html,path,revision){
  if(!/^la-ola-cinema-club\/films\/[^/]+\/index\.html$/.test(path) ||
     !/<body\b[^>]*\bdata-film-id\s*=/.test(html) ||
     !/<blockquote\b[^>]*\bclass=["'][^"']*\bfilm-quote\b[^"']*["']/.test(html) ||
     !/<\/head\s*>/i.test(html) || html.includes('data-cinema-signature-quote')) return html;
  if(!/^[a-f0-9]{12,40}$/.test(revision)) throw new Error('Expected source revision for quote stylesheet');
  const href=relative(dirname(path),'la-ola-cinema-club/assets/signature-quote.css').split('\\').join('/');
  return html.replace(/<\/head\s*>/i,`<link rel="stylesheet" data-cinema-signature-quote href="${href}?v=${revision.slice(0,12)}"></head>`);
}
