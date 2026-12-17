const fs=require('fs'),vm=require('vm'),assert=require('assert');
const parts=[],colliders=[],painted=[];
function root(type,attrs){
    return {type,attrs,children:[],light:{intensity:0},addEventListener(name,fn){this[name]=fn},
        setObject3D(){},getObject3D(){return this.light},setAttribute(k,v,x){this.attrs[k]=x===undefined?v:x}};
}
const grad={addColorStop(){}};
const canvasContext={createRadialGradient:()=>grad,createLinearGradient:()=>grad,clearRect(){painted.push(1)},fillRect(){},
    beginPath(){},moveTo(){},bezierCurveTo(){},closePath(){},fill(){},arc(){}};
const ctx=vm.createContext({Math,millis:()=>100,furnitureColliders:colliders,
    AFRAME:{THREE:{CanvasTexture:class{},Group:class{add(){}},SpriteMaterial:class{},Sprite:class{
        constructor(){this.position={set(){}};this.scale={set(){}}}
    },AdditiveBlending:2,SRGBColorSpace:'srgb'}},
    document:{createElement:()=>({getContext:()=>canvasContext})},
    storyPart:(parent,type,attrs)=>{const p=root(type,attrs);parts.push(p);return p},
    friendlyRoot:(parent,x,y,z)=>root('root',{position:{x,y,z}}),applyArchitectureMaterial(){},
    parts,painted});
vm.runInContext(fs.readFileSync('hearth.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('let chopping=buildChoppingStation({},16),hearth=buildKeeperHearth({},16)');
assert(parts.some(p=>p.attrs['gltf-model']==='url(models/TreeStump024_lite.glb)'));
assert(parts.some(p=>p.attrs.material?.src==='#stoneWall'));
assert(!parts.some(p=>p.type==='a-cone'));
assert.equal(colliders.length,2);
assert.equal(run('hearth.flame.light.attrs.light'),0);
assert.equal(run('hearth.lit'),false);
run('lightKeeperHearth(hearth)');
assert(run('hearth.lit && hearth.logs.attrs.visible && hearth.flame.holder.attrs.visible'));
assert.equal(painted.length,1);
run('updateKeeperHearth(hearth,1000);updateKeeperHearth(hearth,1020)');
assert.equal(painted.length,2);
assert(run('hearth.flame.light.light.intensity>3'));
console.log('PASS: scanned stump, stone firebox, collision footprints, dormant light, animated embers and rate-limited flicker');
