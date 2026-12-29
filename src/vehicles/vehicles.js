import { Aud } from '../audio/audio.js';
import { PI } from '../core/util.js';
import { Controls, Pad } from '../input/controls.js';
import { In } from '../input/input.js';
import { P } from '../player/player.js';
import { toast } from '../ui/ui.js';
import { drivable, queryCols, water } from '../world/geometry.js';
import { getNightMats } from '../world/nightLights.js';
import { Dust } from './dust.js';

export const Veh={list:[],
 near(){let b=null,d=3.6;for(const v of this.list){const e=Math.hypot(P.x-v.x,P.z-v.z)-v.s.L*.3;if(e<d){d=e;b=v}}return b},
 enter(v){P.veh=v;v.drv=true;P.g.visible=false;Controls.set('drive');Aud.init();if(Aud.c&&Aud.c.resume)Aud.c.resume();toast(v.name)},
 exit(){const v=P.veh;if(Math.hypot(v.vx,v.vz)>6){toast('SLOW DOWN TO EXIT');return}
  for(const o of[2.6,-2.6,4.2,-4.2]){const x=v.x-Math.cos(v.h)*o,z=v.z+Math.sin(v.h)*o;if(P.ok(x,z,v)){P.x=x;P.z=z;v.drv=false;P.veh=null;P.g.visible=true;P.vx=P.vz=0;P.g.position.set(x,.12,z);Controls.set('walk');return}}
  toast(v.boat?'MOVE NEXT TO A DOCK TO EXIT':'NO ROOM TO EXIT')},
 hit(v,s){if(s>3&&v.drv){v.hp=Math.max(0,v.hp-s*.9);Aud.bump(s)}},
 step(dt){const k=In.k,T=performance.now()/1000,nm=getNightMats();for(const v of this.list){const s=v.s,d=v.drv;if(!d&&v.vx*v.vx+v.vz*v.vz<.0025){v.vx=v.vz=0;if(v.lightState&&v.lightState!=='idle'){v.lightState='idle';v.tailMeshes&&v.tailMeshes.forEach(m=>m.material=nm.taillight);v.brakeMeshes&&v.brakeMeshes.forEach(m=>m.visible=false)}continue}
  let th=0,st=0;if(d){th=(k.KeyW||k.ArrowUp||In.jy>.35||Pad.y>.35||Pad.gas?1:0)-(k.KeyS||k.ArrowDown||In.jy<-.35||Pad.y<-.35||Pad.rev?1:0);st=Math.max(-1,Math.min(1,(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+In.jx+Pad.x))}
  let fx=Math.sin(v.h),fz=Math.cos(v.h),vf=v.vx*fx+v.vz*fz;const lx=Math.cos(v.h),lz=-Math.sin(v.h),vl=v.vx*lx+v.vz*lz;
  if(d&&v.hp>0){if(th>0)vf+=s.ac*dt*Math.max(0,1-Math.max(vf,0)/s.ms);else if(th<0){if(vf>.5)vf-=s.ac*1.6*dt;else vf=Math.max(vf-s.ac*.5*dt,-s.ms*.3)}}
  let dr=d?(th?.12:.6):2.5;const brk=!!(k.Space||Pad.brk);if(d&&brk)dr=1.5;vf*=Math.exp(-dr*dt*(v.boat?2:1));v.vx=fx*vf+lx*vl;v.vz=fz*vf+lz*vl;
  if(d&&v.tailMeshes&&v.tailMeshes.length){const nextState=th<0&&vf<-.3?'rev':(brk||(th<0&&vf>.2))?'brake':'idle';if(v.lightState!==nextState){v.lightState=nextState;const tm=nextState==='rev'?nm.reverse:nextState==='brake'?nm.brake:nm.taillight;v.tailMeshes.forEach(m=>m.material=tm);v.brakeMeshes&&v.brakeMeshes.forEach(m=>m.visible=nextState==='brake')}}
  if(d&&Math.abs(vf)>.3)v.h+=-st*s.st*dt*Math.min(1,Math.abs(vf)/6)/(1+Math.abs(vf)/40)*(vf<0?-1:1);
  fx=Math.sin(v.h);fz=Math.cos(v.h);const mx=Math.cos(v.h),mz=-Math.sin(v.h),f2=v.vx*fx+v.vz*fz;let l2=v.vx*mx+v.vz*mz;l2*=Math.exp(-s.gr*(d&&brk?.25:1)*dt);v.vx=fx*f2+mx*l2;v.vz=fz*f2+mz*l2;
  if(d)Dust.emitVehicle(v,th,brk,f2,l2,fx,fz,mx,mz);
  this.move(v,dt);
  if(d&&th&&Math.abs(f2)<.4){v.stuck+=dt;if(v.stuck>3){v.stuck=0;const bx=v.x-fx*2.5,bz=v.z-fz*2.5;if(v.boat?water(bx,bz):drivable(bx,bz)){v.x=bx;v.z=bz}v.hp=Math.max(v.hp,40);toast('RECOVERED')}}else v.stuck=0;
  v.g.position.x=v.x;v.g.position.z=v.z;v.g.rotation.y=v.h-PI/2;if(v.boat)v.g.position.y=-.25+Math.sin(T*2+v.x)*.05}Dust.update(dt)},
 move(v,dt){const nx=v.x+v.vx*dt,nz=v.z+v.vz*dt,fx=Math.sin(v.h),fz=Math.cos(v.h),a=v.s.L*.4,ok=(x,z)=>v.boat?water(x,z):drivable(x,z);
  if(ok(nx+fx*a,nz+fz*a)&&ok(nx-fx*a,nz-fz*a)&&ok(nx,nz)){v.x=nx;v.z=nz;v.sx=nx;v.sz=nz}else{this.hit(v,Math.hypot(v.vx,v.vz));if(!v.boat&&v.sx!==undefined&&ok(v.sx,v.sz)){v.x=v.sx;v.z=v.sz}else if(!v.boat){const dl=Math.hypot(v.x,v.z)||1;v.x-=v.x/dl*.6;v.z-=v.z/dl*.6}v.vx*=-.35;v.vz*=-.35}
  const r=v.s.W*.55;for(const q of[a*.7,-a*.7]){const cx=v.x+fx*q,cz=v.z+fz*q,cols=queryCols(cx,cz,r);for(const c of cols){if(cx<c.x0-r||cx>c.x1+r||cz<c.z0-r||cz>c.z1+r)continue;const px=Math.max(c.x0,Math.min(cx,c.x1)),pz=Math.max(c.z0,Math.min(cz,c.z1));let dx=cx-px,dz=cz-pz,dd=Math.hypot(dx,dz);if(dd>=r)continue;
   if(dd<1e-4){dx=cx-(c.x0+c.x1)/2;dz=cz-(c.z0+c.z1)/2;dd=Math.hypot(dx,dz)||1}const n1=dx/dd,n2=dz/dd;v.x+=n1*(r-dd);v.z+=n2*(r-dd);const vn=v.vx*n1+v.vz*n2;if(vn<0){v.vx-=1.35*vn*n1;v.vz-=1.35*vn*n2;this.hit(v,-vn)}}}
  for(const w of this.list){if(w===v)continue;const dx=w.x-v.x,dz=w.z-v.z,dd=Math.hypot(dx,dz),m=(v.s.L+w.s.L)*.38;if(dd<m&&dd>.01){const n1=dx/dd,n2=dz/dd,o=(m-dd)/2;v.x-=n1*o;v.z-=n2*o;w.x+=n1*o;w.z+=n2*o;const rv=(v.vx-w.vx)*n1+(v.vz-w.vz)*n2;if(rv>0){w.vx+=n1*rv*.6;w.vz+=n2*rv*.6;v.vx-=n1*rv*.6;v.vz-=n2*rv*.6;this.hit(v,rv)}}}}};
