import { Aud } from '../audio/audio.js';
import { swing } from '../characters/person.js';
import { PI } from '../core/util.js';
import { Pad } from '../input/controls.js';
import { In } from '../input/input.js';
import { Veh } from '../vehicles/vehicles.js';
import { elev, queryCols, surfaceAt, walkable } from '../world/geometry.js';
import { Aim, snapAimAngle } from './aim.js';

export const P={x:6,z:-12.5,vx:0,vz:0,yaw:0,aimSector:0,hp:180,maxHp:180,armor:0,maxArmor:100,invuln:0,hitFlashT:0,_stepD:0,g:null,
 hurt(dmg,iframes=.55,kx=0,kz=0){
  if(dmg<=0||this.invuln>0||this.hp<=0)return 0;
  let rem=dmg;
  if(this.armor>0){const absorb=Math.min(this.armor,rem);this.armor=Math.max(0,this.armor-absorb);rem-=absorb;}
  if(rem>0)this.hp=Math.max(0,this.hp-rem);
  this.invuln=Math.max(this.invuln,iframes);
  this.hitFlashT=.26;
  const el=typeof document!=='undefined'?document.getElementById('hitflash'):null;
  if(el){el.classList.remove('on');void el.offsetWidth;el.classList.add('on');}
  if(!this.veh&&(kx||kz)){const nx=this.x+kx,nz=this.z+kz;if(this.ok(nx,nz)){this.x=nx;this.z=nz;}}
  return this.hp;
 },
 ok(x,z,ig){if(!walkable(x,z))return false;for(const v of Veh.list){if(v===ig||v===this.veh)continue;const dx=x-v.x,dz=z-v.z,c=Math.cos(v.h),sn=Math.sin(v.h);if(Math.abs(dx*sn+dz*c)<v.s.L/2+.4&&Math.abs(dx*c-dz*sn)<v.s.W/2+.4)return false}const r=.45,cols=queryCols(x,z,r);for(const c of cols)if(x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r)return false;return true},
 update(dt){if(!Number.isFinite(this.x)||!Number.isFinite(this.z)){this.x=6;this.z=-12.5;this.vx=0;this.vz=0}if(!Number.isFinite(this.vx))this.vx=0;if(!Number.isFinite(this.vz))this.vz=0;if(!Number.isFinite(this.yaw))this.yaw=0;if(this.hitFlashT>0){this.hitFlashT=Math.max(0,this.hitFlashT-dt);if(this.hitFlashT===0){const el=typeof document!=='undefined'?document.getElementById('hitflash'):null;if(el)el.classList.remove('on');}}if(this.invuln>0){this.invuln=Math.max(0,this.invuln-dt);if(this.g&&!this.veh)this.g.visible=this.invuln<=0||Math.floor(this.invuln*14)%2===0}else if(this.g&&!this.veh)this.g.visible=true;Pad.read();Veh.step(dt);if(this.veh){const v=this.veh;this.x=v.x;this.z=v.z;this.vx=v.vx;this.vz=v.vz;this.yaw=v.h;this._stepD=0;Aim.update(this.x,0,this.z,true,dt);return}const k=In.k;let x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+In.jx+Pad.x,y=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+In.jy+Pad.y;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
  const sprint=(k.ShiftLeft||k.ShiftRight||k.ControlLeft||k.ControlRight||Pad.run);
  const sp=sprint?8.2:4.4,a=1-Math.exp(-12*dt);
  this.vx+=(.7071*(x-y)*sp-this.vx)*a;this.vz+=(-.7071*(x+y)*sp-this.vz)*a;
  const nx=this.x+this.vx*dt,nz=this.z+this.vz*dt;if(this.ok(nx,this.z))this.x=nx;else this.vx=0;if(this.ok(this.x,nz))this.z=nz;else this.vz=0;
  const gy=elev(this.x,this.z);
  Aim.update(this.x,gy,this.z,false,dt);
  const s=Math.hypot(this.vx,this.vz),g=this.g;
  if(s>.8){
    this._stepD=(this._stepD||0)+s*dt;
    const stride=sp>5.5?2.35:1.95;
    if(this._stepD>=stride){
      this._stepD%=stride;
      Aud.footstep(surfaceAt(this.x,this.z),sp>5.5);
    }
  }else{
    this._stepD=0;
  }
  if(Aim.active){
    this.yaw=Aim.yaw;
    this.aimSector=Aim.sector;
  }else if(s>.3){
    const t=Math.atan2(this.vx,this.vz),d=((t-this.yaw+PI)%(2*PI)+2*PI)%(2*PI)-PI;
    this.yaw+=d*(1-Math.exp(-14*dt));
    this.aimSector=snapAimAngle(this.yaw).sector;
  }
  g.userData.ph+=dt*s*1.9;swing(g,s>.3?g.userData.ph:0,s>.3?Math.min(.9,s/6):0,this.yaw,Aim.active);
  g.position.x=this.x;g.position.z=this.z;g.position.y+=(gy-g.position.y)*(1-Math.exp(-12*dt));if(!g.userData.billboard)g.rotation.y=this.yaw}};


