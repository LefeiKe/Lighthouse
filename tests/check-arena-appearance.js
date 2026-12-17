const fs=require('fs'),vm=require('vm'),assert=require('assert');
class Color{
    constructor(value=0){this.value=value;}
    clone(){return new Color(this.value);}
}
let matrixUpdates=0,worldUpdates=0,inverseUpdates=0;
const sky={visible:true},tower={visible:true},hidden={visible:false},group={visible:true};
const rig={visible:true},camera={parent:rig,updateWorldMatrix(){matrixUpdates++},matrixWorld:{},matrixWorldInverse:{copy(){return this},invert(){inverseUpdates++}}};
const background=new Color(0x080c12);
const fog={near:12,far:88};
const root={background,fog,children:[sky,tower,hidden,rig,group],updateMatrixWorld(){worldUpdates++}};
rig.parent=root;
let clearColor=new Color(0x080c12),alpha=.5;
const renderer={getClearColor(target){target.value=clearColor.value;return target},getClearAlpha(){return alpha},setClearColor(color,a){clearColor=color instanceof Color?color:new Color(color);alpha=a}};
const scene={object3D:root,camera,renderer};
const classes=new Set();
const ctx=vm.createContext({AFRAME:{THREE:{Color}},document:{body:{classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}},getElementById:()=>scene},scene,group});
for(const script of ['progression.js','combat.js'])vm.runInContext(fs.readFileSync(script,'utf8'),ctx,{filename:script});
const run=code=>vm.runInContext(code,ctx);
run('let battle={scene,group};enterDarkArena(battle)');
assert.strictEqual(root.background.value,0);
assert.strictEqual(root.fog,null);
assert.strictEqual(clearColor.value,0);
assert.strictEqual(alpha,1);
assert.strictEqual(sky.visible,false);
assert.strictEqual(tower.visible,false);
assert.strictEqual(rig.visible,true);
assert.strictEqual(group.visible,true);
assert.strictEqual(classes.has('combat-arena'),true);
assert(matrixUpdates>0 && worldUpdates>0 && inverseUpdates>0);
run('leaveDarkArena(battle)');
assert.strictEqual(root.background,background);
assert.strictEqual(root.fog,fog);
assert.strictEqual(clearColor.value,0x080c12);
assert.strictEqual(alpha,.5);
assert.strictEqual(sky.visible,true);
assert.strictEqual(tower.visible,true);
assert.strictEqual(hidden.visible,false);
assert.strictEqual(classes.has('combat-arena'),false);
console.log('PASS: opaque black arena without pointer input, camera matrix refresh, preserved camera and combat group, full scene restoration');
