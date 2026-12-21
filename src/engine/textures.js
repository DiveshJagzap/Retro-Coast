import * as THREE from 'three';
import { TD } from '../config/textures.js';

export const TM={tex:{},mat:{},
 t(k){if(this.tex[k])return this.tex[k];const [b,v,t]=TD[k],S=64,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.fillStyle=b;g.fillRect(0,0,S,S);
  for(let i=0;i<S*S/4;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${Math.random()*v/100})`:`rgba(255,255,255,${Math.random()*v/100})`;g.fillRect(Math.random()*S|0,Math.random()*S|0,1,1)}
  g.fillStyle='rgba(0,0,0,.3)';
  if(t=='b')for(let y=0;y<S;y+=8){g.fillRect(0,y,S,1);for(let x=(y/8%2)*8;x<S;x+=16)g.fillRect(x,y,1,8)}
  if(t=='m')for(let x=0;x<S;x+=4)g.fillRect(x,0,1,S);
  if(t=='w')for(let y=0;y<S;y+=10){g.fillRect(0,y,S,1);g.fillRect((y*7)%S,y,1,10)}
  if(t=='g'){g.fillStyle='#2f6f2a';for(let i=0;i<90;i++)g.fillRect(Math.random()*S|0,Math.random()*S|0,1,3)}
  if(t=='r'){g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<22;i++)g.fillRect(Math.random()*S|0,Math.random()*S|0,5,1)}
  const x=new THREE.CanvasTexture(c);x.wrapS=x.wrapT=THREE.RepeatWrapping;x.magFilter=THREE.NearestFilter;x.anisotropy=4;return this.tex[k]=x},
 m(k,col,ds){const id=k+col+(ds?'d':'');return this.mat[id]||(this.mat[id]=new THREE.MeshLambertMaterial({map:this.t(k),color:col,side:ds?THREE.DoubleSide:THREE.FrontSide}))}};
