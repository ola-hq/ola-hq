// Delivery-only projection for the newly approved Main06. No legacy art or source original is rewritten.
import {readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export const wave26Identity={
 source:{path:'assets/wave26/brand/current/main06-b589218e7875.png',bytes:1718653,sha256:'b589218e78752295c808ee95a31cda006f8e3fae999d4c24c2763ed58bbb7732'},
 delivery:{path:'assets/wave26/brand/current/main06-d55cdd38d937.webp',bytes:408778,sha256:'d55cdd38d937dc002a5ca7afbb08497dbf9e80258fc0853fc9893fac5b200cc1'},
 icon:{path:'assets/wave26/brand/current/main06-icon180-67044df0415c.png',bytes:53292,sha256:'67044df0415c4cbe018a44a18ac91356755df1a0b2c6fd3ecd84f813f031659d'}
};
export function projectCurrentWave26Identity(output){
 // Validate every body before removing only the new, never-published source-only PNG from this disposable output.
 for(const row of Object.values(wave26Identity)){const b=readFileSync(join(output,row.path));if(b.length!==row.bytes||createHash('sha256').update(b).digest('hex')!==row.sha256)throw Error('Unreviewed Wave26 identity body: '+row.path);}
 const html=readFileSync(join(output,'wave-26.html'),'utf8');
 if(html.includes(wave26Identity.source.path)||!html.includes(wave26Identity.delivery.path)||!html.includes(wave26Identity.icon.path))throw Error('Unbound Wave26 identity delivery references');
 rmSync(join(output,wave26Identity.source.path));
 return {sourceOnly:wave26Identity.source.path,delivery:wave26Identity.delivery.path,icon:wave26Identity.icon.path};
}
