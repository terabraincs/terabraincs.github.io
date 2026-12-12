// STV-CHR-064. Private owner of the chronicle article's original Guide panel.
import {
 createChronicleGuide,moveChronicleGuide,sampleChronicleGuide,moveChronicleGuidePointer,
 createChronicleGuidePointer,endChronicleGuideDrag,chronicleGuideDirection,
 CHRONICLE_GUIDE_SECONDS,CHRONICLE_GUIDE_EASING,
 type ChronicleGuidePointer,type ChronicleGuideState,
} from './storyChronicleGuide.ts';

export function mountChronicleGuide(root:HTMLElement,onIndex:(index:number)=>void) {
 const panel=root.querySelector<HTMLElement>('[data-story-chronicle-guide-panel]')!;
 const pages=[0,1].map(i=>root.querySelector<HTMLElement>(`[data-story-chronicle-guide-surface="${i}"]`)!);
 const previous=root.querySelector<HTMLButtonElement>('[data-story-chronicle-guide-arrow="prev"]')!;
 const next=root.querySelector<HTMLButtonElement>('[data-story-chronicle-guide-arrow="next"]')!;
 const dots=Array.from(root.querySelectorAll<HTMLElement>('[data-story-chronicle-guide-dot]'));
 const state=createChronicleGuide(),animations=new Map<number,Animation>();
 const mouse=new Map<number,ChronicleGuidePointer>(),pointers=new Map<number,ChronicleGuidePointer>();
 let disposed=false,mousePointerId:number|null=null;
 const copy=():ChronicleGuideState=>structuredClone(state);
 const surface=(target:EventTarget|null)=>target instanceof Element&&Boolean(target.closest('[data-story-chronicle-guide-surface]'));
 const sync=()=>{const animation=animations.values().next().value as Animation|undefined;if(animation)sampleChronicleGuide(state,Number(animation.currentTime??0)/1000);};
 const publish=(kind:string,before:ChronicleGuideState|null,delta?:number)=>{
  if(disposed)return;
  previous.hidden=state.index===0;next.hidden=state.index===1;
  panel.dataset.storyChronicleGuidePage=String(state.index+1);
  root.dataset.storyChronicleGuideOffset=String(state.offset);
  root.dataset.storyChronicleGuideRoles=state.roles.join(',');
  root.dataset.storyChronicleGuidePositions=state.positions.join(',');
  for(let i=0;i<2;i++)dots[i].style.opacity=String(i===state.index?1:128/255);
  onIndex(state.index);
  root.dispatchEvent(new CustomEvent('story-chronicle-guide-trace',{detail:{kind,before,after:copy(),delta}}));
 };
 const apply=()=>{
  for(const animation of animations.values())animation.cancel();animations.clear();
  for(let id=0;id<2;id++){
   pages[id].style.transform=`translateX(${state.positions[id]}px)`;
   const tween=state.tweens[id];if(!tween)continue;
   const animation=pages[id].animate([
    {transform:`translateX(${tween.from}px)`},{transform:`translateX(${tween.to}px)`},
   ],{duration:CHRONICLE_GUIDE_SECONDS*1000,easing:CHRONICLE_GUIDE_EASING,fill:'both'});
   animations.set(id,animation);
  }
 };
 const move=(direction:-1|1,kind='pointer')=>{sync();const before=copy();moveChronicleGuide(state,direction);apply();publish(kind,before);};
 const canHotkey=(button:HTMLButtonElement)=>{
  if(button.hidden||!root.isConnected)return false;
  const box=button.getBoundingClientRect(),hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
  return hit?.closest('[data-story-chronicle-guide-arrow]')===button;
 };
 const key=(event:KeyboardEvent)=>{
  if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  // Native custom buttons have no ISubmitHandler. A focused HTML button must
  // not manufacture an Enter/Space click or pointer sound.
  if(['Enter','NumpadEnter','Space'].includes(event.code)&&event.target instanceof Element&&event.target.closest('button')&&root.contains(event.target)){
   event.preventDefault();return;
  }
  const direction=chronicleGuideDirection(event);if(direction===0)return;
  const button=direction===-1?previous:next;if(!canHotkey(button))return;
  event.preventDefault();event.stopPropagation();move(direction,'hotkey');
 };
 const wheel=(event:WheelEvent)=>{
  if(!surface(event.target))return;
  event.preventDefault();event.stopPropagation();if(event.deltaY!==0)move(event.deltaY>0?1:-1,'wheel');
 };
 const movePointer=(pointer:ChronicleGuidePointer,x:number,y:number)=>{
  sync();const before=copy(),delta=Math.fround(x-pointer.lastX);
  if(!moveChronicleGuidePointer(state,pointer,x,y))return false;
  apply();publish('drag',before,delta);return true;
 };
 const finishPointer=(pointer:ChronicleGuidePointer)=>{
  if(!pointer.dragging)return;
  sync();const before=copy();endChronicleGuideDrag(state);apply();publish('end',before);
 };
 // StandaloneInputModule processes left, right and middle mouse drags. The
 // source panel has no button filter; MouseEvents retain independent buttons.
 const mouseDown=(event:MouseEvent)=>{
  if(![0,1,2].includes(event.button)||!surface(event.target))return;
  mouse.set(event.button,createChronicleGuidePointer(event.clientX,event.clientY));
 };
 const mouseMove=(event:MouseEvent)=>{
  let dragging=false;
  for(const button of [0,2,1]){const pointer=mouse.get(button);if(pointer)dragging=movePointer(pointer,event.clientX,event.clientY)||dragging;}
  if(dragging){event.preventDefault();if(mousePointerId!==null)try{panel.setPointerCapture(mousePointerId);}catch{/* Released. */}}
 };
 const mouseUp=(event:MouseEvent)=>{
  const pointer=mouse.get(event.button);if(!pointer)return;
  mouse.delete(event.button);finishPointer(pointer);
  if(mouse.size===0&&mousePointerId!==null&&panel.hasPointerCapture(mousePointerId))panel.releasePointerCapture(mousePointerId);
 };
 const pointerDown=(event:PointerEvent)=>{
  if(event.pointerType==='mouse'){mousePointerId=event.pointerId;return;}
  if(event.button!==0||!surface(event.target))return;
  pointers.set(event.pointerId,createChronicleGuidePointer(event.clientX,event.clientY));
 };
 const pointerMove=(event:PointerEvent)=>{
  if(event.pointerType==='mouse')return;
  const pointer=pointers.get(event.pointerId);if(pointer&&movePointer(pointer,event.clientX,event.clientY)){
   event.preventDefault();try{panel.setPointerCapture(event.pointerId);}catch{/* Released. */}
  }
 };
 const pointerUp=(event:PointerEvent)=>{
  if(event.pointerType==='mouse')return;
  const pointer=pointers.get(event.pointerId);if(!pointer)return;pointers.delete(event.pointerId);finishPointer(pointer);
  if(panel.hasPointerCapture(event.pointerId))panel.releasePointerCapture(event.pointerId);
 };
 const context=(event:MouseEvent)=>{if(surface(event.target))event.preventDefault();};
 const dragStart=(event:DragEvent)=>event.preventDefault();
 panel.addEventListener('wheel',wheel,{passive:false});panel.addEventListener('mousedown',mouseDown);
 panel.addEventListener('pointerdown',pointerDown);panel.addEventListener('contextmenu',context);panel.addEventListener('dragstart',dragStart);
 window.addEventListener('keydown',key,true);window.addEventListener('mousemove',mouseMove,{capture:true,passive:false});window.addEventListener('mouseup',mouseUp,true);
 window.addEventListener('pointermove',pointerMove,{capture:true,passive:false});window.addEventListener('pointerup',pointerUp,true);window.addEventListener('pointercancel',pointerUp,true);
 apply();publish('prepare',null);
 return {move,dispose(){
  disposed=true;for(const animation of animations.values())animation.cancel();animations.clear();
  for(const id of pointers.keys())if(panel.hasPointerCapture(id))panel.releasePointerCapture(id);
  if(mousePointerId!==null&&panel.hasPointerCapture(mousePointerId))panel.releasePointerCapture(mousePointerId);
  pointers.clear();mouse.clear();panel.removeEventListener('wheel',wheel);panel.removeEventListener('mousedown',mouseDown);
  panel.removeEventListener('pointerdown',pointerDown);panel.removeEventListener('contextmenu',context);panel.removeEventListener('dragstart',dragStart);
  window.removeEventListener('keydown',key,true);window.removeEventListener('mousemove',mouseMove,true);window.removeEventListener('mouseup',mouseUp,true);
  window.removeEventListener('pointermove',pointerMove,true);window.removeEventListener('pointerup',pointerUp,true);window.removeEventListener('pointercancel',pointerUp,true);
 }};
}
