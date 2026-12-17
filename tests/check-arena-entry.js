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
