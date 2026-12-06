export const LEGACY_ORIGIN='https://ola-hq.github.io';
export const LEGACY_BASE='/ola-hq/';
export const TARGET_ORIGIN='https://ola-hq.com';

function safePath(value){
 if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||/[\\\u0000-\u0020\u007f]/.test(value)||/%(?:2e|2f|5c|00|0a|0d)/i.test(value))throw Error('Unsafe first-party path');
 if(value.split('/').some(p=>p==='.'||p==='..'))throw Error('Unsafe first-party path');
 return value;
}
export function baseFor(origin){
 if(origin===LEGACY_ORIGIN)return LEGACY_BASE;
 if(origin===TARGET_ORIGIN)return '/';
 throw Error('Unsupported website origin');
}
export function logicalPath(value,origin){
 const base=baseFor(origin),path=safePath(value);
 if(!path.startsWith(base))throw Error('Path outside website base');
 const logical=path.slice(base.length);if(logical.startsWith('ola-hq/'))throw Error('Nested legacy prefix');
 return logical;
}
export function pathFor(logical,origin){
 if(typeof logical!=='string'||logical.startsWith('/'))throw Error('Expected repository-relative path');
 safePath('/'+logical);if(logical.startsWith('ola-hq/'))throw Error('Nested legacy prefix');
 return baseFor(origin)+logical;
}
export function firstPartyURL(value,from,to){
 baseFor(from);baseFor(to);
 if(typeof value!=='string'||value.includes('\\')||/[\u0000-\u0020\u007f]/.test(value))throw Error('Unsafe URL');
 const rawPath=value.match(/^(?:https:\/\/[^/]+)?([^?#]*)/)?.[1];if(rawPath?.startsWith('/'))safePath(rawPath);
 const url=new URL(value,from+baseFor(from));
 if(url.origin!==from||url.username||url.password||url.protocol!=='https:')throw Error('Not an owned site URL');
 return to+pathFor(logicalPath(url.pathname,from),to)+url.search+url.hash;
}
export function projectManifest(manifest,origin){
 baseFor(origin);
 if(!manifest||manifest.id!==LEGACY_BASE+'app/'||manifest.start_url!==LEGACY_BASE+'app/'||manifest.scope!==LEGACY_BASE)throw Error('Unexpected manifest contract');
 return {...manifest,id:baseFor(origin)+'app/',start_url:baseFor(origin)+'app/',scope:baseFor(origin)};
}
// Proposal-only route alias resolver. No redirect is installed by this module.
// Caller must supply routes from the final public projection, not the raw Git tree.
export function legacyAlias(value,publicRoutes){
 const url=new URL(value);if(url.origin!==TARGET_ORIGIN||url.username||url.password)throw Error('Unsupported alias origin');
 if(!url.pathname.startsWith(LEGACY_BASE))return null;
 const logical=logicalPath(url.pathname,LEGACY_ORIGIN);
 if(!publicRoutes.has(logical))return null;
 return TARGET_ORIGIN+pathFor(logical,TARGET_ORIGIN)+url.search+url.hash;
}
