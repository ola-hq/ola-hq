import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url),folder=new URL('gdb-university/assets/bulletin-202611/',root);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',folder)));
const missing=[];
for(const page of manifest.pages){
 const path=new URL(page.file,folder);
 if(!existsSync(path)){missing.push(page.title);continue;}
 const bytes=readFileSync(path);
 assert.equal(bytes.length,page.bytes,page.file+' byte count');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),page.sha256,page.file+' approved original hash');
 assert.equal(bytes.readUInt32BE(16),page.width);assert.equal(bytes.readUInt32BE(20),page.height);
}
if(missing.length)throw new Error('Publication blocked: missing approved original artwork: '+missing.join('; '));
const media=readFileSync(new URL('gdb-university/media.html',root),'utf8');
const home=readFileSync(new URL('gdb-university/index.html',root),'utf8');
assert.equal((media.match(/data-issue-page/g)||[]).length,3);
assert.match(home,/href="media.html#bulletin"/);
assert.ok(media.indexOf('id="bulletin"')<media.indexOf('id="artist-feed"'));
for(const page of manifest.pages)assert.ok(media.includes('assets/bulletin-202611/'+page.file));
assert.match(media,/data-gdb-issue data-no-room/);
assert.match(media,/https:\/\/form.jotform.com\/263498214609061/);
console.log('PASS: exact approved three-page originals, dimensions, Media reader, homepage entry and separate monthly signup.');
