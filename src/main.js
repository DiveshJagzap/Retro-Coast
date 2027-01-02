import './styles/main.css';
import { Aud } from './audio/audio.js';
import { Radio } from './audio/radio.js';
import { CamC } from './camera/camera.js';
import { person } from './characters/person.js';
import { ASSET_MANIFEST } from './config/assets.js';
import { assets } from './core/assets.js';
import { installErrorHandling, reportFatal } from './core/errors.js';
import { Loader } from './core/loader.js';
import { Save } from './core/save.js';
import { $ } from './core/util.js';
import { cam, rend, renderState, scene } from './engine/renderer.js';
import { Game } from './game/game.js';
import { Wanted } from './game/wanted.js';
import { Shops } from './game/shops.js';
import { Missions } from './missions/engine.js';
import './missions/m01_rent.js';
import './missions/m02_airdrop.js';
import './missions/m00_test.js';
import { NPC } from './npc/npc.js';
import { P } from './player/player.js';
import { Aim } from './player/aim.js';
import { Combat } from './player/combat.js';
import { Weapons } from './player/weapons.js';
import { bindUI } from './ui/bindings.js';
import { MM } from './ui/minimap.js';
import { autoQ } from './ui/ui.js';
import { Traffic } from './vehicles/traffic.js';
import { Veh } from './vehicles/vehicles.js';
import { COL, colChunks, land, walkable } from './world/geometry.js';
import { KEY_LENTO } from './data/key-lento/index.js';
import { Light } from './world/lighting.js';
import { Occlusion } from './world/occlusion.js';
import { buildWorld } from './world/world.js';

installErrorHandling();
let last=0,tm=0,tl=0,tsv=0,tc=0;

function frame(t){requestAnimationFrame(frame);
 if(document.hidden||renderState.contextLost){last=t;Aud.engine(false,0);return}
 const raw=(t-last)/1000||0,dt=Math.max(0,Math.min(raw,.05));last=t;if(raw>=0&&raw<.5)autoQ(raw);
 if(!Game.paused){if(Game.playing){Traffic.update(dt);P.update(dt);Combat.update(dt);Missions.update(dt);if(!Game.paused)Wanted.update(dt);Shops.update(dt);Occlusion.update(P.x,P.z,dt);Game.prompt();const pv=P.veh,pvs=pv&&pv.s?pv.s:{},ekind=pvs.plane?'plane':pvs.heli?'heli':(pv&&(pv.boat||pvs.boat))?'boat':pvs.bike?'bike':'car',esp=pv?Math.hypot(P.vx,P.vz,pv.vy||0)+(pvs.heli&&pv.airY>.2?10:0):0;Aud.engine(!!pv,esp,ekind);tsv+=dt;if(tsv>10){tsv=0;Game.save()}}else P.g.position.y=.12;
  NPC.update(dt);Light.h=(Light.h+dt*1.2/60)%24;tl+=dt;if(tl>.25){tl=0;Light.set(Light.h)}tc+=dt;
  if(tc>.5){tc=0;const h=Light.h|0,m=(Light.h%1*60)|0,ce=$('clk');ce.textContent=(h<10?'0':'')+h+':'+(m<10?'0':'')+m;ce.style.color=Light.isNight?'#ffd98a':''}
  tm+=dt;if(tm>.1&&Game.playing){tm=0;MM.draw()}Game.ocean.material.map.offset.x+=dt*.015;Game.ocean.material.map.offset.y+=dt*.008}
 else if(Missions.state==='passed'){Missions.update(dt);Aud.engine(false,0)}
 if(Game.paused)Aud.engine(false,0);CamC.update(dt);rend.render(scene,cam)}

async function boot(){
  const L=new Loader(document.getElementById('loading'),document.getElementById('lbar'),document.getElementById('ltxt'));
  await L.run([
    ['Loading assets',(p)=>assets.load(ASSET_MANIFEST,p)],
    ['Building Key Lento',()=>{
      buildWorld();
    }],
    ['Populating the town',()=>{
      NPC.build();
      Shops.build();
      Missions.build();
    }],
    ['Minimap and lighting',()=>{
      MM.build();
      Light.set(Light.h);
    }],
    ['Preparing the player',()=>{
      P.g=person({shirt:0xffffff,pants:0x2d5fa8,skin:0xe0a878,hair:0x2a1a14,line:true});
      Weapons.attachToPlayer(P.g);
      Weapons.syncFromSave();
      P.x=Save.d.x;
      P.z=Save.d.z;
    }],
    ['Binding controls',()=>{bindUI();Radio.initFromSave()}]
  ]);
  window.__rc=Object.assign(Game,{debug:{P,Aim,Combat,Weapons,Veh,Traffic,NPC,Wanted,Shops,Missions,Light,Aud,Radio,COL,colChunks,roadGraph:KEY_LENTO.roadGraph,pedGraph:KEY_LENTO.pedGraph,walkable,land,Save}});
  requestAnimationFrame(frame);
}
boot().catch(reportFatal);

