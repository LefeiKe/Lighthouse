const fs=require('fs'),vm=require('vm'),assert=require('assert');
class Vector {
    constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}
    normalize(){const n=Math.hypot(this.x,this.y,this.z)||1;this.x/=n;this.y/=n;this.z/=n;return this}
}
const yaw={rotation:{y:1}},pitch={rotation:{x:.8}};
let angles;
const object={rotation:{set(...args){angles=args}}};
const entity={object3D:object,components:{'look-controls':{yawObject:yaw,pitchObject:pitch}},setAttribute(){}};
const camera={el:entity,updateWorldMatrix(){}};
const scene={camera,object3D:{updateMatrixWorld(){}}};
const ctx=vm.createContext({AFRAME:{THREE:{Vector3:Vector}},document:{getElementById:()=>scene},Math});
vm.runInContext(fs.readFileSync('progression.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('faceTeleportDirection({x:0,y:0,z:-1})');
assert(Math.abs(yaw.rotation.y)<1e-9);
assert(Math.abs(pitch.rotation.x)<1e-9);
assert(Math.abs(angles[0])<1e-9 && Math.abs(angles[1])<1e-9);
run('faceTeleportDirection({x:1,y:0,z:0})');
assert(Math.abs(yaw.rotation.y+Math.PI/2)<1e-9);
run('faceTeleportDirection({x:0,y:1,z:-1})');
assert(Math.abs(pitch.rotation.x-Math.PI/4)<1e-9);
console.log('PASS: teleport explicitly updates camera rotation and look-controls yaw and pitch');

Vector.prototype.copy=function(v){Object.assign(this,v);return this};
Vector.prototype.add=function(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this};
Vector.prototype.sub=function(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this};
Vector.prototype.distanceTo=function(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)};
const position=new Vector(3,42,4);
object.position=position;
object.getWorldPosition=out=>out.copy(position);
camera.getWorldPosition=out=>out.copy(position);
run('syncTeleportCameraPosition({x:0,y:1001.65,z:0})');
assert.equal(position.x,0);assert.equal(position.y,1001.65);assert.equal(position.z,0);
run('syncTeleportCameraPosition({x:3,y:42.15,z:4})');
assert(Math.abs(position.y-42.15)<1e-8);
console.log('PASS: actual camera moves immediately into and out of the arena without directional input');
