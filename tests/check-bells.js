const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ids={}, parts=[],colliders=[];
function root(type,attrs){return{type,attrs,object3D:{rotation:{z:0}},setAttribute(k,v,x){this.attrs[k]=x===undefined?v:x},setObject3D(k,v){this[k]=v}}}
const ctx=vm.createContext({Math,console,now:0,millis:()=>ctx.now,document:{getElementById:id=>ids[id]??={textContent:'',complete:true,naturalWidth:64}},
    AFRAME:{THREE:{Texture:class{},LatheGeometry:class{constructor(points,segments){this.points=points;this.segments=segments}},Vector2:class{},MeshStandardMaterial:class{constructor(attrs){Object.assign(this,attrs)}},Mesh:class{constructor(geo,mat){this.geometry=geo;this.material=mat}}}},
    storyPart:(parent,type,attrs)=>{const p=root(type,attrs);parts.push(p);return p},applyArchitectureMaterial(){},
    furnitureColliders:colliders,addStoryTarget:(entity,action)=>({entity,action,enabled:true}),storyInstruction(){}
});
vm.runInContext(fs.readFileSync('friendlyGhosts.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('friendlyPrepareAudio=()=>{};let ringing=[];friendlyRing=i=>ringing.push(i); let seal={floor:24,x:4.3,z:-1.3,token:"blanket",target:{enabled:true}};friendlyBells({},seal);friendlyGhosts.push(seal)');
assert.equal(run('seal.bells.length'),5);
assert(run('seal.bellCenter.x===-.70 && seal.bells.every(b=>b.root.attrs.rotation==="0 90 0")'));
assert(colliders.every(c=>c.angle===Math.PI/2 && c.x===-.70));
assert.equal(run('new Set(friendlyBellNotes).size'),5);
assert(run('seal.bells.every(b=>b.shell.mesh.geometry.points.length>12 && b.metal.normalMap && b.metal.roughnessMap)'));
assert(run('seal.bells[0].label.attrs.value==="1" && seal.bells[4].label.attrs.value==="5"'));
run('Math.random=()=>.99;friendlyStartBellRound(seal)');
assert(run('seal.sequence.includes(4) && seal.sequence.length===3'));
assert(run('seal.sequence.every((n,i,a)=>i===0||n!==a[i-1])'));
ctx.now=2200;run('updateFriendlyGhosts({x:2.2,y:25.65,z:-3})');
assert(run('seal.bells[4].glowing && seal.bells[4].metal.emissiveIntensity>0'));
ctx.now=2400;run('updateBellMotion(seal,now)');
assert.notEqual(run('seal.bells[4].pivot.object3D.rotation.z'),0);
ctx.now=2600;run('updateFriendlyGhosts({x:2.2,y:33.65,z:-3})');
assert(run('seal.watchStep===-1 && seal.bells.every(b=>!b.glowing)'));
ctx.now=run('seal.sequenceStart+seal.sequence.length*900');
run('updateFriendlyGhosts({x:2.2,y:25.65,z:-3})');
assert(run('seal.stage==="answer" && seal.bells.every(b=>b.target.enabled)'));
const seq=run('seal.sequence.join(",")');
run('friendlyBellAnswer(seal,1)');
assert(run('seal.stage==="retry" && ringing.at(-1)===1 && seal.bells[1].glowing && seal.round===0'));
ctx.now+=851;run('updateFriendlyGhosts({x:2.2,y:25.65,z:-3})');
assert(run('seal.stage==="watch" && !seal.bells[1].glowing'));
assert.equal(run('seal.sequence.join(",")'),seq);
for(let round=0;round<3;round++){
    ctx.now=run('seal.sequenceStart+seal.sequence.length*900');
    run('updateFriendlyGhosts({x:2.2,y:25.65,z:-3});for(const n of seal.sequence)friendlyBellAnswer(seal,n)');
    assert(run('seal.stage==="between"&&seal.bells.every(b=>!b.target.enabled)'));
    ctx.now+=851;run('updateFriendlyGhosts({x:2.2,y:25.65,z:-3})');
    assert.equal(run('seal.stage'),round===2?'return':'watch');
}
console.log('PASS: five textured bells, unique pitches, fifth bell in sequence, swing, range restart, retry and three-round completion');
