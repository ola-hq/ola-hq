// Reuse the existing pure owner adapter, never the Polaroid auto-enhancer or writes.
import {PolaroidTrackpad} from '../../our-polaroid-project/trackpad.js?v=4ecc46351b6e4fb5';
export class GDBTrackpad extends PolaroidTrackpad {
 accepts(event){return super.accepts(event)&&!event.target?.closest?.('[data-gdb-project-target]');}
}
// Capture runs BEFORE CardViewer's stage bubble handlers cancel native touch.
// Stop propagation only: native button focus/click generation must remain available.
export function guardProjectControls(stage,cancelOwner=()=>{}){
 const guard=event=>{if(event.target?.closest?.('[data-gdb-project-target]')){if(event.type==='pointerdown'||event.type==='touchstart')cancelOwner();event.stopImmediatePropagation();}};
 const names=['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','touchcancel'];
 for(const name of names)stage.addEventListener(name,guard,{capture:true,passive:true});
 return ()=>{for(const name of names)stage.removeEventListener(name,guard,true);};
}
export function bindProjectControl(button,activate){
 const click=event=>{event.preventDefault();event.stopPropagation();activate();};
 const key=event=>{if(event.key!=='Escape'&&event.key!=='Tab')event.stopPropagation();};
 button.addEventListener('click',click);button.addEventListener('keydown',key);
 return ()=>{button.removeEventListener('click',click);button.removeEventListener('keydown',key);};
}
