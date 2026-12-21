import * as THREE from 'three';
import { VT } from '../config/vehicles.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Traffic } from './traffic.js';
import { Veh } from './vehicles.js';
import { box, sign } from '../world/helpers.js';

export const WG=new THREE.CylinderGeometry(.4,.4,.3,10).rotateX(PI/2),HB=new THREE.CylinderGeometry(.22,.22,.32,8).rotateX(PI/2),CONE=new THREE.ConeGeometry(.5,1.1,8),SC=new THREE.SphereGeometry(.45,8,6),TIRE=new THREE.MeshLambertMaterial({color:0x15101c}),HUB=new THREE.MeshLambertMaterial({color:0xcfd2da});

export function veh(t,x,z,h,col){const s=VT[t],g=new THREE.Group(),b=s.boat,bh=s.bh||.8,c=col||s.col,y0=b?.05:.4,L=s.L,W=s.W,GL=0x6ec6ff,GR=0x8d909c;
 g.position.set(x,b?-.25:0,z);g.rotation.y=h-PI/2;scene.add(g);const bx=(w,hh,d,cc,px,py,pz,e)=>box(w,hh,d,cc,px,py,pz,{p:g,e:e?1:0});
 if(b){bx(L*.78,bh,W,c,-L*.11,y0,0,1);bx(W/1.414,bh,W/1.414,c,L*.28,y0,0,1).rotation.y=PI/4;bx(L*.78+.02,.16,W+.02,0xd62828,-L*.11,y0+bh*.55,0);
  const w=bx(.1,.9,W*.8,GL,.4,y0+bh,0);w.rotation.z=.5;bx(.9,.5,.9,0x2a2a33,-.2,y0+bh,0);bx(.7,.3,W*.7,0xf4efe6,-1.5,y0+bh,0);bx(.5,.9,.4,0x2a2a33,-L/2-.1,y0,0)}
 else{bx(L,bh,W,c,0,y0,0,1);[1,-1].forEach(f=>bx(.3,.3,W+.08,GR,f*L/2,y0,0));bx(.06,.28,W*.55,0x1b1024,L/2+.01,y0+bh*.45,0);bx(.05,.18,.7,0xf4efe6,-L/2-.02,y0+bh*.5,0);
  [-1,1].forEach(k=>{bx(.1,.24,.5,0xfff2a0,L/2,y0+bh*.6,k*W*.32);bx(.1,.24,.5,0xd62828,-L/2,y0+bh*.6,k*W*.32);bx(.25,.14,.16,GR,s.cx+s.cl/2-.2,y0+bh+.12,k*(W/2+.1))});
  [-1,1].forEach(f=>[-1,1].forEach(k=>{const m=new THREE.Mesh(WG,TIRE),hb=new THREE.Mesh(HB,HUB);m.position.set(f*L*.33,.4,k*(W/2-.08));hb.position.set(f*L*.33,.4,k*(W/2-.02));m.castShadow=true;g.add(m,hb)}));
  if(s.van){bx(s.cl,s.ch,W*.94,s.pol?0xf4f4f4:0xf4efe6,s.cx,y0+bh,0,1);const w=bx(.1,s.ch*.9,W*.86,GL,s.cx+s.cl/2+.08,y0+bh+.1,0);w.rotation.z=.25;
   const cn=new THREE.Mesh(CONE,TM.m('plain',0xf9d29a)),sc=new THREE.Mesh(SC,TM.m('plain',0xff8fb1));cn.rotation.z=PI;cn.position.set(s.cx+.9,y0+bh+s.ch+.8,0);sc.position.set(s.cx+.9,y0+bh+s.ch+1.5,0);g.add(cn,sc);
   [[1,0],[-1,PI]].forEach(q=>{const sg=sign('ICE CREAM','#d62828','#f4efe6',2.4,.7,s.cx-.4,y0+bh+s.ch*.6,q[0]*(W/2+.03),q[1]);g.add(sg);bx(.9,.55,.04,0x1b1024,s.cx+.9,y0+bh+.5,q[0]*(W/2+.04))})}
  else{bx(s.cl,s.ch,W*.9,GL,s.cx,y0+bh,0,1);bx(s.cl*.85,.1,W*.93,s.pol?0xf4f4f4:c,s.cx,y0+bh+s.ch,0,1);[1,-1].forEach(f=>{const w=bx(.1,s.ch*1.15,W*.86,GL,s.cx+f*(s.cl/2+.1),y0+bh-.05,0);w.rotation.z=f*.5});
   if(s.bed){bx(1.6,.5,W*.95,0x6b4a2a,-1.6,y0+bh,0);[-1,1].forEach(k=>bx(1.6,.25,.08,GR,-1.6,y0+bh+.5,k*W*.46))}
   if(s.pol){bx(L*.42,bh*.7,W+.02,0xf4f4f4,0,y0+.05,0);bx(.4,.18,.7,0xd62828,s.cx,y0+bh+s.ch+.1,.4,1);bx(.4,.18,.7,0x2a6fdb,s.cx,y0+bh+s.ch+.1,-.4,1);bx(.2,.5,W*.8,GR,L/2+.3,y0,0)}}}
 const v={g,x,z,h,vx:0,vz:0,s,hp:100,r:s.L/2,drv:false,stuck:0,boat:!!b,name:s.n};Veh.list.push(v);return v}

export function car(x,z,col,ry,pol){veh(pol?'police':'sedan',x,z,ry+PI/2,pol?undefined:col)}

export function spawn(cfg = KEY_LENTO.spawns){
 cfg.vehicles.forEach(s=>veh(s.type,s.x,s.z,s.h,s.color));
 Traffic.populate(cfg.traffic);
}
