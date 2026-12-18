const fs=require('fs'),vm=require('vm'),assert=require('assert');
class Vector {
    constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
    copy(v){Object.assign(this,v);return this;}
    sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this;}
    normalize(){const n=Math.hypot(this.x,this.y,this.z)||1;this.x/=n;this.y/=n;this.z/=n;return this;}
    dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}
    distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z);}
}
class Color {
    constructor(n=0xffffff){this.r=(n>>16&255)/255;this.g=(n>>8&255)/255;this.b=(n&255)/255;}
    copy(c){Object.assign(this,c);return this;}
    clone(){return new Color().copy(this);}
    lerp(c,t){this.r+=(c.r-this.r)*t;this.g+=(c.g-this.g)*t;this.b+=(c.b-this.b)*t;return this;}
    multiply(c){this.r*=c.r;this.g*=c.g;this.b*=c.b;return this;}
}
const original={color:new Color(),opacity:.8,clone(){return {...this,color:this.color.clone()};}};
const mesh={isMesh:true,material:original};
const point=new Vector(0,0,-2);
const root={object3D:{visible:true,getWorldPosition:v=>v.copy(point),traverse:fn=>fn(mesh)}};
const view=new Vector(0,0,-1);
const scene={camera:{getWorldPosition:v=>v.copy(new Vector()),getWorldDirection:v=>v.copy(view)}};
const ctx=vm.createContext({AFRAME:{THREE:{Vector3:Vector,Color}},window:{location:{search:''}},URLSearchParams,stairEnd:-4,landingDepth:2,lanternRange:10,lanternIntensity:12,lanternGlow:{object3D:{getWorldPosition:v=>v.copy(new Vector())},getAttribute:()=>({distance:10,intensity:12})},root,scene,mesh});
vm.runInContext(fs.readFileSync('ghosts.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('let state=createGhostReveal();updateGhostReveal(root,state,scene,0,true)');
assert.strictEqual(mesh.material.opacity,0);
assert.notStrictEqual(mesh.material,original);
for(let i=1;i<=30;i++)run('updateGhostReveal(root,state,scene,'+(i/10)+',true)');
const near=mesh.material.opacity;
assert(near>.5);
point.z=-15;
for(let i=31;i<=60;i++)run('updateGhostReveal(root,state,scene,'+(i/10)+',true)');
assert(mesh.material.opacity<.05);
point.z=-2;
view.z=1;
assert.strictEqual(run('ghostLanternExposure(scene,root,state)'),0);
run('updateGhostReveal(root,state,scene,7,false)');
assert.strictEqual(root.object3D.visible,false);
assert.strictEqual(run('state.reveal'),0);
assert.strictEqual(original.opacity,.8);
// Orville uses the same reveal as other ghosts: off-lantern silhouettes
// remain faint, not artificially bright.
run('updateGhostReveal(root,state,scene,8,true,1.2)');
run('updateGhostReveal(root,state,scene,9.3,true,1.2)');
assert(mesh.material.opacity<.05);
run('updateGhostReveal(root,state,scene,10,false,1.2)');
assert(!root.object3D.visible);
console.log('PASS: shared lantern falloff, view cone, smooth reveal and fade, material isolation, off-floor hiding');
// Actual configured character coordinates remain away from stairs and walls.
ctx.document={getElementById:()=>scene};
vm.runInContext(fs.readFileSync('friendlyGhosts.js','utf8'),ctx);
run('let placements=[];friendlyCharacter=(scene,level,floor,name,token,x,z)=>{let ghost={level,floor,name,token,x,z};placements.push(ghost);return ghost};friendlyFirewood=()=>{};friendlyBells=()=>{};setupFriendlyGhosts()');
assert.strictEqual(run('placements.length'),3);
assert(run('placements.every(g=>g.x>2 && Math.hypot(g.x,g.z)<8)'));
assert(run('placements.every(g=>friendlyCheckpoint(g).x>0 && friendlyCheckpoint(g).y===g.floor+1.65)'));
console.log('PASS: friendly spirits and checkpoints placed inside rooms away from stairs');
