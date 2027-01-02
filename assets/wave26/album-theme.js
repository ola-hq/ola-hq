// Art-directed palettes for the current covers. Deliberately use the
// illustration's mood, not its most numerous pixels (gold type is not a wall color).
// Each entry is [background, deep, glow, wash, panel, raised, border,
// accent, secondary, ink, muted, accent ink, header, shadow].
const palettes = {
 'christmas-sessions-2026': ['#123c34','#102b2e','#612e42','#1d5a4a','#143b36','#1d4840','#72978a','#f2d29a','#f0a4ab','#fff9eb','#e0ece5','#16352d','#102d31','#071d2190'],
 laola: ['#193e76','#132747','#43558c','#275582','#172f55','#203e66','#6485ab','#ffdaa2','#adc8fa','#fff8e9','#dce7f8','#192b43','#132b50','#0b163c90'],
 oui: ['#e6dafa','#d3e5f2','#f5cbdc','#bee5e3','#fdf6ff','#f4eefd','#8a79b3','#603e90','#255b69','#282345','#4c405e','#fff9ff','#503b76','#39295c2b'],
 ai: ['#263465','#182343','#58447e','#294b70','#273759','#34476d','#7c90b4','#e1c7ff','#b1e9f4','#fffaff','#e2e7f6','#232d4c','#1b284d','#121a3990'],
 lore: ['#dfcce9','#d9d7ee','#f5cdd3','#c5d7ee','#fff4f8','#f6e5f3','#ac8cb1','#842f62','#4f528d','#38243e','#6b4565','#fff8fd','#503653','#4733592b'],
 'ground-control': ['#32204f','#201533','#653d9a','#493566','#32244e','#43305f','#9c79c5','#efceff','#d5baf6','#fff8ff','#e7dbf6','#251737','#251834','#1009208c'],
 'too-much-lore': ['#193448','#142738','#793d47','#32546b','#203b4d','#29495d','#7b9aaf','#ffd1b1','#e9ab88','#fff6e9','#dbe7eb','#282f39','#142c40','#0c1f2f90'],
 'lore-runs-deep': ['#243a52','#15283e','#344c72','#304f59','#22364b','#2d4359','#7895a5','#e5e0bd','#a2c0cc','#fff9eb','#dae7ef','#22364b','#1b2f46','#0b1b2e88'],
 'la-ola-archive': ['#f2ede0','#e0e8f1','#f5e2b0','#d5e4f6','#fffcf4','#f7f2e6','#8ba2ba','#264f84','#65531e','#203752','#496073','#fffaf0','#1d3e68','#233c5926'],
 singles: ['#d5eafb','#c9deef','#edf7ff','#a9d3f0','#f8fcff','#e9f4ff','#87a9c6','#15558c','#284b76','#193b5d','#45647b','#fffaff','#24517e','#234d7629']
};
const neutral = ['#dbe7f1','#d2dfeb','#f1f5ff','#bcd2e8','#f8fbff','#e8f2fc','#88a0b8','#285e8e','#344b70','#203b57','#51667a','#fffaff','#203d63','#21365328'];
const tokens = ['bg','deep','glow','wash','surface','raised','line','accent','secondary','ink','muted','on-accent','header','shadow'];
export function albumPalette(id){
 const entries=Object.hasOwn(palettes,id)?palettes[id]:neutral;
 return Object.fromEntries(tokens.map((name,index)=>['--album-'+name,entries[index]]));
}
export function createAlbumTheme({root=globalThis.document?.body}={}){
 const properties=Object.keys(albumPalette(''));
 function reset(){
  if(!root)return;
  delete root.dataset.albumTheme;
  for(const name of properties)root.style.removeProperty(name);
 }
 function open(album){
  if(!root||!album?.id){reset();return;}
  for(const [name,value] of Object.entries(albumPalette(album.id)))root.style.setProperty(name,value);
  root.dataset.albumTheme=album.id;
 }
 return {open,reset};
}
