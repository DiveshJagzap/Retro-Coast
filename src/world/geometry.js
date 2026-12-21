import { RX, RZ, shore } from '../config/map.js';
import { PI } from '../core/util.js';

export const COL=[],NOGO=[],LM=[],WALK=[];

export const land=(x,z)=>Math.hypot(x/RX,z/RZ)<shore(Math.atan2(z/RZ,x/RX));

export const outline=(k,pad)=>{const p=[];for(let i=0;i<120;i++){const a=i/120*2*PI,s=shore(a)*k(a)+pad;p.push([RX*s*Math.cos(a),RZ*s*Math.sin(a)])}return p};

export const walk=(cx,cz,hw,hd,r,h)=>WALK.push({cx,cz,hw,hd,c:Math.cos(r),s:Math.sin(r),h});

export function elev(x,z){let e=.12;for(const w of WALK){const dx=x-w.cx,dz=z-w.cz,lx=dx*w.c-dz*w.s,lz=dx*w.s+dz*w.c;if(Math.abs(lx)<w.hw&&Math.abs(lz)<w.hd)e=Math.max(e,w.h)}return e}

export function inWalk(x,z,mh){for(const w of WALK){if(w.h>=mh)continue;const dx=x-w.cx,dz=z-w.cz,lx=dx*w.c-dz*w.s,lz=dx*w.s+dz*w.c;if(Math.abs(lx)<w.hw&&Math.abs(lz)<w.hd)return true}return false}

export const drivable=(x,z)=>land(x,z)||inWalk(x,z,.2),water=(x,z)=>!land(x,z)&&Math.abs(x)<280&&Math.abs(z)<200&&!inWalk(x,z,9);

export function walkable(x,z){if(land(x,z))return true;for(const w of WALK){const dx=x-w.cx,dz=z-w.cz,lx=dx*w.c-dz*w.s,lz=dx*w.s+dz*w.c;if(Math.abs(lx)<w.hw&&Math.abs(lz)<w.hd)return true}return false}
