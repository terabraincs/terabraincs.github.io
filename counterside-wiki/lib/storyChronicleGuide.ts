// STV-CHR-064: current client DragSelectablePanel, Init(false,true).
const f=Math.fround;
export const CHRONICLE_GUIDE_WIDTH=1472.5;
export const CHRONICLE_GUIDE_HEIGHT=828.300048828125;
export const CHRONICLE_GUIDE_SCENE_WIDTH=1527.849853515625;
export const CHRONICLE_GUIDE_SCENE_HEIGHT=828.9600219726562;
export const CHRONICLE_GUIDE_STRIDE=1572.5;
export const CHRONICLE_GUIDE_SECONDS=f(.4);
// DOTween Ease.OutQuad=6. Linear x(t), y(t)=2t-t*t; no CSS ease approximation.
export const CHRONICLE_GUIDE_EASING='cubic-bezier(0.3333333333333333,0.6666666666666666,0.6666666666666666,1)';
export type ChronicleGuideState={
  index:number;offset:number;paused:boolean;roles:[number,number,number];
  positions:number[];tweens:Array<{from:number;to:number}|null>;
};
export type ChronicleGuidePointer={pressX:number;pressY:number;lastX:number;lastY:number;dragging:boolean};
export function createChronicleGuide():ChronicleGuideState {
  return {index:0,offset:0,paused:false,roles:[2,0,1],positions:[0,CHRONICLE_GUIDE_STRIDE,-CHRONICLE_GUIDE_STRIDE],tweens:[null,null,null]};
}
export function sampleChronicleGuide(state:ChronicleGuideState,seconds:number) {
  const time=f(Math.max(0,Math.min(CHRONICLE_GUIDE_SECONDS,seconds))),t=f(time/CHRONICLE_GUIDE_SECONDS),ease=f(f(-t)*f(t-2));
  for(let i=0;i<3;i++){const tween=state.tweens[i];if(tween)state.positions[i]=f(tween.from+f(f(tween.to-tween.from)*ease));}
}
export function chronicleGuideRubber(offset:number) {
  if(offset===0)return 0;
  const limit=f(CHRONICLE_GUIDE_WIDTH*f(.4)),amount=Math.abs(f(offset));
  return f(f(f(limit*amount)/f(limit+amount))*(offset<0?-1:1));
}
function repositionChronicleGuide(state:ChronicleGuideState) {
  for(let role=0;role<3;role++){const id=state.roles[role];state.tweens[id]={from:state.positions[id],to:(role-1)*CHRONICLE_GUIDE_STRIDE};}
}
export function moveChronicleGuide(state:ChronicleGuideState,direction:-1|1) {
  const next=state.index+direction;
  if(next>=0&&next<=1){
    const [prev,current,following]=state.roles;
    state.roles=direction===1?[current,following,prev]:[following,prev,current];
    state.index=next;
    const farId=state.roles[direction===1?2:0],base=direction*CHRONICLE_GUIDE_STRIDE;
    state.positions[farId]=f(base+f(base+chronicleGuideRubber(state.offset)));
  }
  repositionChronicleGuide(state);
}
export function beginChronicleGuideDrag(state:ChronicleGuideState) {
  for(let i=0;i<3;i++){if(state.tweens[i])state.positions[i]=state.tweens[i]!.to;}
  state.tweens=[null,null,null];state.offset=0;state.paused=true;
}
export function dragChronicleGuide(state:ChronicleGuideState,deltaX:number) {
  state.offset=f(state.offset+f(deltaX));const rubber=chronicleGuideRubber(state.offset);
  for(let role=0;role<3;role++)state.positions[state.roles[role]]=f((role-1)*CHRONICLE_GUIDE_STRIDE+rubber);
  state.tweens=[null,null,null];
}
export function endChronicleGuideDrag(state:ChronicleGuideState) {
  if(state.offset>=10)moveChronicleGuide(state,-1);
  else if(state.offset<=-10)moveChronicleGuide(state,1);
  else repositionChronicleGuide(state);
  state.offset=0;state.paused=false;
}
export function createChronicleGuidePointer(x:number,y:number):ChronicleGuidePointer {
  return {pressX:f(x),pressY:f(y),lastX:f(x),lastY:f(y),dragging:false};
}
export function moveChronicleGuidePointer(state:ChronicleGuideState,pointer:ChronicleGuidePointer,x:number,y:number) {
  x=f(x);y=f(y);const dx=f(x-pointer.pressX),dy=f(y-pointer.pressY),delta=f(x-pointer.lastX);
  pointer.lastX=x;pointer.lastY=y;
  if(!pointer.dragging&&f(f(dx*dx)+f(dy*dy))>=2500){pointer.dragging=true;beginChronicleGuideDrag(state);}
  // PointerInputModule invokes OnDrag in the same frame as OnBeginDrag. This
  // panel uses that frame's delta, unlike ScrollRect's rebased absolute point.
  if(pointer.dragging)dragChronicleGuide(state,delta);
  return pointer.dragging;
}
export function chronicleGuideDirection(event:{code?:string;key:string;location?:number;shiftKey:boolean;ctrlKey:boolean;metaKey:boolean;repeat:boolean}) {
  if(event.shiftKey||event.ctrlKey||event.metaKey||event.repeat)return 0;
  // Original modifier selection tracks Shift and Ctrl/Command, not Alt.
  if(['ArrowLeft','KeyA','Numpad4'].includes(event.code??''))return -1;
  if(['ArrowRight','KeyD','Numpad6'].includes(event.code??''))return 1;
  if(event.code&&event.code!=='Unidentified')return 0;
  if(event.key==='ArrowLeft'||event.key.toLowerCase()==='a'||(event.location===3&&event.key==='4'))return -1;
  if(event.key==='ArrowRight'||event.key.toLowerCase()==='d'||(event.location===3&&event.key==='6'))return 1;
  return 0;
}
