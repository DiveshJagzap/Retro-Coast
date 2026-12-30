import { swing } from '../characters/person.js';
import { PI } from '../core/util.js';
import { Pad } from '../input/controls.js';
import { In } from '../input/input.js';
import { Veh } from '../vehicles/vehicles.js';
import { elev, queryCols, walkable } from '../world/geometry.js';
import { Aim, snapAimAngle } from './aim.js';

export const P={x:6,z:-12.5,vx:0,vz:0,yaw:0,aimSector:0,hp:100,maxHp:100,invuln:0,g:null,
 hurt(dmg){if(dmg<=0||this.invuln>0||this.hp<=0)return 0;this.hp=Math.max(0,this.hp-dmg);return this.hp},
 ok(x,z,ig){if(!walkable(x,z))return false;for(const v of Veh.list){if(v===ig||v===this.veh)continue;const dx=x-v.x,dz=z-v.z,c=Math.cos(v.h),sn=Math.sin(v.h);if(Math.abs(dx*sn+dz*c)<v.s.L/2+.4&&Math.abs(dx*c-dz*sn)<v.s.W/2+.4)return false}const r=.45,cols=queryCols(x,z,r);for(const c of cols)if(x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r)return false;return true},
 update(dt){if(this.invuln>0)this.invuln=Math.max(0,this.invuln-dt);Pad.read();Veh.step(dt);if(this.veh){const v=this.veh;this.x=v.x;this.z=v.z;this.vx=v.vx;this.vz=v.vz;this.yaw=v.h;Aim.update(this.x,0,this.z,true,dt);return}const k=In.k;let x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+In.jx+Pad.x,y=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+In.jy+Pad.y;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
  const sp=(k.ShiftLeft||k.ShiftRight||Pad.run)?7.5:4.2,a=1-Math.exp(-12*dt);
  this.vx+=(.7071*(x-y)*sp-this.vx)*a;this.vz+=(-.7071*(x+y)*sp-this.vz)*a;
  const nx=this.x+this.vx*dt,nz=this.z+this.vz*dt;if(this.ok(nx,this.z))this.x=nx;else this.vx=0;if(this.ok(this.x,nz))this.z=nz;else this.vz=0;
  const gy=elev(this.x,this.z);
  Aim.update(this.x,gy,this.z,false,dt);
  const s=Math.hypot(this.vx,this.vz),g=this.g;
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


