const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ids={};
const el=id=>ids[id]??=({style:{},dataset:{},hidden:true,addEventListener(){}});
const ctx=vm.createContext({now:0,millis:()=>ctx.now,document:{getElementById:el,body:{classList:{add(){},remove(){}}}},window:{addEventListener(){}},movementKeys:new Set(),navigationKeys:new Set(),completed:0});
vm.runInContext(fs.readFileSync('woodWorkshop.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('drawWoodChoppingScene=()=>{};openWoodWorkshop(()=>completed++)');
assert(run('woodWorkshopActive()'));
assert(run('woodTargetWidths.every((w,i,a)=>i===0||w<a[i-1])'));
assert(run('woodLogSizes.every((w,i,a)=>i===0||w<a[i-1])'));
assert.strictEqual(run('woodMarkerAt(0)'),0);
assert(Math.abs(run('woodMarkerAt(2500)')-.5)<1e-9);
run('tryWoodChop()');
assert.strictEqual(run('woodChops'),0);
assert.strictEqual(run('woodWorkshop.result'),'miss');
ctx.now+=450;run('updateWoodWorkshop()');
for(let i=0;i<6;i++){
    ctx.now=run('woodWorkshop.started+woodWorkshop.target.center/.00060');
    run('tryWoodChop()');
    assert.strictEqual(run('woodChops'),i+1);
    run('tryWoodChop()');
    assert.strictEqual(run('woodChops'),i+1);
    ctx.now+=i===5?901:451;run('updateWoodWorkshop()');
    if(i===1){
        run('closeWoodWorkshop();openWoodWorkshop(()=>completed++)');
        assert.strictEqual(run('woodChops'),2);
    }
}
assert.strictEqual(run('woodWorkshopActive()'),false);
assert.strictEqual(ctx.completed,1);
assert.strictEqual(ids.woodOverlay.hidden,true);
run('updateWoodWorkshop()');
assert.strictEqual(ctx.completed,1);
// Test actual 3D collection -> chopping block -> hearth progression.
vm.runInContext(fs.readFileSync('friendlyGhosts.js','utf8'),ctx);
run(`
let keeper={floor:16,token:"scarf",stage:"collect",deadline:millis()+45000};
let makeRoot=()=>({setAttribute(){},object3D:{}});
friendlyRoot=()=>makeRoot();friendlyShape=()=>makeRoot();
let storyPart=()=>makeRoot();let storyInstruction=()=>{};
let makeFirewoodProp=()=>makeRoot();
let setKeeperHearthLogs=()=>{};
let buildChoppingStation=()=>({root:makeRoot(),workLog:makeRoot()});
let buildKeeperHearth=()=>({root:makeRoot(),logs:makeRoot(),flame:{holder:makeRoot()},lit:false});
let lightKeeperHearth=h=>{h.lit=true};
friendlyTarget=(root,action)=>({enabled:false,action});
let chopCallback;
openWoodWorkshop=cb=>{chopCallback=cb};
friendlyFirewood({},keeper);
for(const item of keeper.wood){friendlySetTarget(item,true);item.target.action()}
`);
assert.strictEqual(run('keeper.stage'),'chop');
assert.strictEqual(run('keeper.choppingBlock.target.enabled'),true);
assert.strictEqual(run('keeper.hearth.target.enabled'),false);
run('keeper.choppingBlock.target.action();chopCallback()');
assert.strictEqual(run('keeper.stage'),'light');
assert.strictEqual(run('keeper.choppingBlock.target.enabled'),false);
assert.strictEqual(run('keeper.hearth.target.enabled'),true);
run('keeper.hearth.target.action()');
assert.strictEqual(run('keeper.stage'),'return');
assert(run('keeper.hearth.lit'));
console.log('PASS: shrinking targets, marker timing, hit/miss, resume, single completion, collection-to-chop-to-hearth progression');
