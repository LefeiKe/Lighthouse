const fs=require('fs'),vm=require('vm'),assert=require('assert');
class Geometry{setAttribute(name,attribute){this[name]=attribute}}
class Attribute{constructor(array,size){this.array=array;this.size=size}setUsage(){}}
class Lines{constructor(geometry,material){this.geometry=geometry;this.material=material;this.position={set:(...args)=>this.coords=args};}}
const children=[];
const ctx=vm.createContext({AFRAME:{THREE:{BufferGeometry:Geometry,BufferAttribute:Attribute,LineBasicMaterial:class{},LineSegments:Lines,DynamicDrawUsage:1}},document:{getElementById:()=>({object3D:{add:mesh=>children.push(mesh)}})},playerInside:false,playerEyeHeight:1.65,deltaTime:16});
vm.runInContext(fs.readFileSync('rain.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('setupRain();setupRain()');
assert.strictEqual(children.length,1);
assert.strictEqual(run('coastalRain.drops.length'),720);
assert.strictEqual(children[0].geometry.position.array.length,4320);
run('updateRain({x:0,y:1.65,z:37})');
assert.strictEqual(children[0].visible,true);
assert.strictEqual(children[0].geometry.position.needsUpdate,true);
run('updateRain({x:2,y:1.65,z:38})');
assert.deepStrictEqual(children[0].coords,[2,-.1,38]);
run('playerInside=true;updateRain({x:0,y:1.65,z:5})');
assert.strictEqual(children[0].visible,false);
run('playerInside=false;updateRain({x:0,y:1.65,z:37})');
assert.strictEqual(children[0].visible,true);
run('updateRain({x:0,y:1001.65,z:0})');
assert.strictEqual(children[0].visible,false);
assert.strictEqual(run('rainWrap(-8,-7,7)'),6);
assert(run('let drop={x:0,y:.01,z:0,speed:10,length:.4};rainStepDrop(drop,.1,0,0,0,()=>.5);drop.y>=0&&drop.y<8'));
console.log('PASS: single batched rain mesh, local movement, wrapping, indoor and arena visibility');

ctx.finalBossIsPeaceful=()=>true;
ctx.peacefulDawnAmount=()=>.5;
run('playerInside=false;updateRain({x:0,y:1.65,z:37})');
assert(children[0].visible && children[0].material.opacity===.24);
ctx.peacefulDawnAmount=()=>1;
run('playerInside=false;updateRain({x:0,y:1.65,z:37})');
assert.strictEqual(children[0].visible,false);
console.log('PASS: rain stays off in peaceful free exploration');
