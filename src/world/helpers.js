import * as THREE from 'three';
import { XS } from '../config/map.js';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { COL, NOGO } from './geometry.js';

export const EM=new THREE.LineBasicMaterial({color:0x1b1024}),UB=new THREE.BoxGeometry(1,1,1),EG=new THREE.EdgesGeometry(UB);

export const rep=(g,u,v)=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*u,a.getY(i)*v);return g};

export function box(w,h,d,col,x,y,z,o){o=o||{};const g=new THREE.BoxGeometry(w,h,d);if(o.u)rep(g,o.u[0],o.u[1]);
 const m=new THREE.Mesh(g,TM.m(o.t||'plain',col));m.position.set(x,y+h/2,z);m.castShadow=o.s!==0;m.receiveShadow=true;(o.p||scene).add(m);
 if(o.e!==0)m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g),EM));
 if(o.c)COL.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});return m}

export function plane(w,d,k,col,x,y,z){const g=rep(new THREE.PlaneGeometry(w,d),w/8,d/8);g.rotateX(-PI/2);const m=new THREE.Mesh(g,TM.m(k,col));m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m}

export function sign(txt,fg,bg,w,h,x,y,z,ry){const c=document.createElement('canvas');c.width=128;c.height=Math.round(128*h/w);const g=c.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle='#1b1024';g.lineWidth=4;g.strokeRect(2,2,c.width-4,c.height-4);
 g.fillStyle=fg;g.font='bold '+(c.height*.55|0)+'px "Courier New",monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,c.width/2,c.height/2+2,c.width-12);
 const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=ry||0;scene.add(m);return m}

export function wins(n,gap,w,h,x,y,z,col){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),TM.m('plain',col||0x4fa6b8));m.position.set(x+(i-(n-1)/2)*gap,y,z);scene.add(m)}}

export function door(x,y,z,col){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.2,2.2),TM.m('plain',col||0x5a3a22));m.position.set(x,y||1.1,z);scene.add(m)}

export const HG=new THREE.ConeGeometry(1,1,4);

HG.rotateY(PI/4);

export function hip(w,d,h,col,x,y,z){const m=new THREE.Mesh(HG,TM.m('plain',col));m.scale.set(w/1.414,h,d/1.414);m.position.set(x,y+h/2,z);m.castShadow=true;scene.add(m)}

export function lot(cx,cz,w,d,n){plane(w,d,'concrete',0xffffff,cx,.07,cz);NOGO.push({x0:cx-w/2,x1:cx+w/2,z0:cz-d/2,z1:cz+d/2});
 for(let i=0;i<n;i++)plane(.15,3,'plain',0xffffff,cx-w/2+1.5+i*(w-3)/Math.max(1,n-1),.09,cz-d/2+2)}

export function inst(geo,col,list,shadow){const m=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:col}),list.length),d=new THREE.Object3D();
 list.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.scale.set(p[3],p[4],p[3]);d.rotation.y=p[5]||0;d.updateMatrix();m.setMatrixAt(i,d.matrix)});m.castShadow=shadow!==0;m.receiveShadow=true;scene.add(m);return m}

export function spans(a,b,gap){let cur=a;const o=[];for(const c of XS){if(c-gap>cur)o.push([cur,c-gap]);cur=Math.max(cur,c+gap)}o.push([cur,b]);return o}
