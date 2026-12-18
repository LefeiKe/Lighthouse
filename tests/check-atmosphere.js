const fs=require('fs'),vm=require('vm'),assert=require('assert');
class Fog{constructor(color,near,far){Object.assign(this,{color,near,far})}}
class Group{constructor(){this.children=[]}add(child){this.children.push(child)}}
class Sprite{constructor(material){this.material=material;this.scale={set(){}};this.position={set(){}}}}
const root=new Group();
const canvasContext={save(){},restore(){},translate(){},scale(){},createRadialGradient(){return {addColorStop(){}}},fillRect(){}};
const ctx=vm.createContext({AFRAME:{THREE:{Fog,Group,Sprite,SpriteMaterial:class{constructor(options){Object.assign(this,options)}},CanvasTexture:class{}}},document:{getElementById:()=>({object3D:root}),createElement:()=>({getContext:()=>canvasContext})},playerInside:false,groundHeight:()=>0,random:()=>.5,root});
vm.runInContext(fs.readFileSync('atmosphere.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('setupCoastalAtmosphere();setupCoastalAtmosphere()');
assert.strictEqual(root.children.length,1);
assert.strictEqual(root.children[0].children.length,8);
assert.strictEqual(root.fog.color,0x0c141e);
assert.strictEqual(run('stormLightning(0,5)'),0);
assert(Math.abs(run('stormLightning(5.9,5)')-1)<1e-9);
assert.strictEqual(run('stormLightning(7,5)'),0);
run('updateCoastalAtmosphere({x:0,y:1.65,z:37},0)');
assert(root.fog.far<100);
run('playerInside=true;for(let i=1;i<=30;i++)updateCoastalAtmosphere({x:0,y:1.65,z:8},i*.1)');
assert.strictEqual(root.fog,null);
assert.strictEqual(root.children[0].visible,false);
assert.strictEqual(run('coastalAtmosphere.lightning'),0);
run('playerInside=false;for(let i=31;i<=60;i++)updateCoastalAtmosphere({x:0,y:1.65,z:37},i*.1)');
assert(root.fog&&root.fog.far<100);
assert.strictEqual(root.children[0].visible,true);
assert(run('coastalLanternFlicker(0,0,()=>0)>.65'));
assert(Math.abs(run('coastalLanternFlicker(0,1,()=>.5)')-1)<1e-9);
console.log('PASS: dark fog, lightweight wisps, indoor fade, outdoor return, gentle lightning and lantern flicker');

// Dawn restores the original sky and stays clear even when walking outside.
const sky={material:{color:{set(value){this.value=value}}}};
ctx.document.getElementById=id=>id==='gameSky'?{getObject3D:()=>sky}:{object3D:root};
ctx.finalBossIsPeaceful=()=>true;
ctx.peacefulDawnAmount=()=>.5;
run('updateCoastalAtmosphere({x:0,y:1.65,z:37},6.5)');
assert.equal(run('coastalAtmosphere.strength'),.5);
assert(sky.material.color.value>0x131c28 && sky.material.color.value<0xffffff);
ctx.peacefulDawnAmount=()=>1;
run('updateCoastalAtmosphere({x:0,y:1.65,z:37},7)');
assert.equal(sky.material.color.value,0xffffff);
assert.equal(root.fog,null);assert.equal(root.children[0].visible,false);
assert.equal(run('coastalAtmosphere.lightning'),0);
run('updateCoastalAtmosphere({x:0,y:1.65,z:37},10)');
assert.equal(root.fog,null);
console.log('PASS: peaceful dawn untints original sky and permanently removes storm fog, wisps and lightning');
