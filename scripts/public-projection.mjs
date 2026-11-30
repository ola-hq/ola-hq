import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

// Keep source and review studies in Git; serve visitors the finished experience.
export function finishPublicProjection(output) {
  function prune(folder) {
    for (const entry of readdirSync(folder, {withFileTypes:true})) {
      const file=join(folder,entry.name),path=relative(output,file).split('\\').join('/');
      if(entry.isDirectory()) {
        if(['docs','reviews'].includes(path))rmSync(file,{recursive:true,force:true});
        else prune(file);
      } else if(/\.md$/i.test(entry.name)||/\.test\.(?:cjs|mjs|js)$/.test(entry.name)||['labs/lore-preview/build-preview.cjs','labs/lore-preview/lore-preview.js','labs/lore-preview/sky-review.js','ai/dashboard.html'].includes(path))rmSync(file);
    }
  }
  prune(output);
  for(const path of ['labs/lore-preview/index.html','labs/lore-preview/sky-review.html']) {
    writeFileSync(join(output,path),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../../"><link rel="canonical" href="https://ola-hq.github.io/ola-hq/"><title>OLA HQ · Our Waves, One Home</title></head><body><p><a href="../../">Explore OLA HQ</a></p></body></html>\n');
  }
}
