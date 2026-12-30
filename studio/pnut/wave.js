(function(){
const {effectDefaults,createEffectsRack}=window.pnutEffects;
let graph=null,active=null,raf=0;
window.pnutWave=function(audio,canvas,controls){
 if(graph){try{graph.rack.dispose();graph.c.close()}catch(_){}graph=null}
 cancelAnimationFrame(raf);active=audio;
 const labels=[['lowpass','Low-pass'],['highpass','High-pass'],['delay','Echo'],['reverb','Space'],['wah','Sweep']];
 const settings=effectDefaults();
 function enable(){if(!audio.src.startsWith('blob:'))throw Error('Effects require a selected local audio file');if(graph)return graph;const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio unavailable');
 const c=new C(),src=c.createMediaElementSource(audio),rack=createEffectsRack(c),an=c.createAnalyser();an.fftSize=128;src.connect(rack.input);rack.output.connect(an);an.connect(c.destination);rack.update(settings);graph={c,rack,an};return graph}
 function paint(){if(!graph||active!==audio||!document.body.contains(audio))return;const d=new Uint8Array(graph.an.frequencyBinCount);graph.an.getByteFrequencyData(d);const ctx=canvas.getContext('2d');ctx.fillStyle='#080e0b';ctx.fillRect(0,0,canvas.width,canvas.height);const w=canvas.width/d.length;for(let i=0;i<d.length;i++){const h=d[i]/255*canvas.height;ctx.fillStyle='hsl('+(155+i*.8)+',55%,64%)';ctx.fillRect(i*w,canvas.height-h,w-2,h)}raf=requestAnimationFrame(paint)}
 audio.addEventListener('play',()=>{if(!audio.src.startsWith('blob:'))return;try{const g=enable();g.c.resume();cancelAnimationFrame(raf);paint()}catch(e){controls.title=e.message}});
 labels.forEach(([key,label])=>{const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed','false');b.onclick=()=>{try{const g=enable();g.c.resume();settings[key]=!settings[key];g.rack.update(settings);b.setAttribute('aria-pressed',String(settings[key]));cancelAnimationFrame(raf);paint()}catch(e){b.textContent='Unavailable'}};controls.appendChild(b)});
 const reset=document.createElement('button');reset.textContent='Reset FX';reset.onclick=()=>{Object.assign(settings,effectDefaults());if(graph)graph.rack.update(settings);controls.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false'))};controls.appendChild(reset);
};

})();
