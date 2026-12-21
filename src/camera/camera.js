import { cam, sun } from '../engine/renderer.js';
import { P } from '../player/player.js';
import { Light } from '../world/lighting.js';

export const CamC={x:6,z:-12.5,update(dt){const a=1-Math.exp(-6*dt);cam.zoom+=(1/(1+(P.veh?Math.hypot(P.vx,P.vz)*.012:0))-cam.zoom)*(1-Math.exp(-3*dt));cam.updateProjectionMatrix();this.x+=(P.x+P.vx*.35-this.x)*a;this.z+=(P.z+P.vz*.35-this.z)*a;
 cam.position.set(this.x+28,34,this.z+28);cam.lookAt(this.x,0,this.z);sun.target.position.set(this.x,0,this.z);Light.follow(this.x,this.z)}};
