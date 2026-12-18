const fs=require('fs'),vm=require('vm'),assert=require('assert');
const parts=[],colliders=[];
const pieces=Object.fromEntries(['StoveLogs','StoveGlass','StoveEmbers','StoveFlameOuter','StoveFlameInner'].map(name=>[name,{visible:true,scale:{y:1},position:{y:0},traverse(){}}]));
function root(type,attrs){
    return {type,attrs,children:[],light:{intensity:0},addEventListener(name,fn){this[name]=fn},
        setObject3D(){},getObject3D(name){return name==='light'?this.light:{getObjectByName:n=>pieces[n]}},
        setAttribute(k,v,x){this.attrs[k]=x===undefined?v:x}};
}
const ctx=vm.createContext({Math,console,millis:()=>100,furnitureColliders:colliders,
    storyPart:(parent,type,attrs)=>{const p=root(type,attrs);parts.push(p);return p},
    friendlyRoot:(parent,x,y,z)=>root('root',{position:{x,y,z}}),applyArchitectureMaterial(){},parts,pieces});
vm.runInContext(fs.readFileSync('hearth.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('let chopping=buildChoppingStation({},16),hearth=buildKeeperHearth({},16)');
assert(parts.some(p=>p.attrs['gltf-model']==='url(models/TreeStump024_lite.glb)'));
assert(parts.some(p=>p.attrs['gltf-model']==='url(models/firewood_individual.glb)'));
assert(parts.some(p=>p.attrs['gltf-model']==='url(models/cast-iron-wood-stove-separated.glb)'));
assert.equal(colliders.length,2);
run('hearth.model["model-loaded"]()');
assert(!pieces.StoveLogs.visible&&!pieces.StoveEmbers.visible&&!pieces.StoveFlameOuter.visible&&!pieces.StoveFlameInner.visible);
assert(pieces.StoveGlass.visible);
assert.equal(run('hearth.flame.light.attrs.intensity'),0);
run('setKeeperHearthLogs(hearth)');
assert(pieces.StoveLogs.visible&&!pieces.StoveEmbers.visible&&!pieces.StoveFlameOuter.visible);
run('lightKeeperHearth(hearth)');
assert(run('hearth.lit'));
assert(pieces.StoveEmbers.visible&&pieces.StoveFlameOuter.visible&&pieces.StoveFlameInner.visible);
run('updateKeeperHearth(hearth,1000)');
const scale=pieces.StoveFlameOuter.scale.y;
assert.notEqual(scale,1);
assert(Math.abs(pieces.StoveFlameOuter.position.y+.4*(scale-1))<1e-9);
run('updateKeeperHearth(hearth,1020)');
assert.equal(pieces.StoveFlameOuter.scale.y,scale);
assert(run('hearth.flame.light.light.intensity>2'));
run('let delayed=buildKeeperHearth({},16); lightKeeperHearth(delayed); delayed.model["model-loaded"]()');
assert(pieces.StoveLogs.visible&&pieces.StoveFlameOuter.visible&&pieces.StoveEmbers.visible);
console.log('PASS: shared logs, stove model, cold/loading/burning states, delayed loading, animated flames and light');
