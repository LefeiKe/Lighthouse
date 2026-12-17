const fs=require('fs'),vm=require('vm'),assert=require('assert');
function setup(search=''){
    const ids={};
    const element=id=>ids[id]??={hidden:false,setAttribute(){},style:{}};
    const ctx=vm.createContext({Math,URLSearchParams,window:{location:{search}},document:{getElementById:element},millis:()=>0});
    for(const file of ['architecture.js','opening.js','ghosts.js','progression.js','friendlyGhosts.js','finalBoss.js','developer.js','sketch.js'])
        vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
    const run=code=>vm.runInContext(code,ctx);
    run(`
        let position,look,granted=[];
        world={setGravity(){},setUserPosition(x,y,z){position={x,y,z}},getUserPosition(){return position}};
        faceTeleportDirection=d=>look=d;
        const entity={setAttribute(){}};
        doorHinge=keeperKeyEntity=arrivalBoatEntity=entity;keeperKeyTarget={enabled:true};
        let inventoryAcquire=item=>granted.push(item);let inventoryMarkKeyUsed=()=>{};
        let refreshed=0;refreshTeleportCamera=()=>refreshed++;
        guardian={x:stairLeft,z:guardianLandingZ,root:{object3D:{position:{set(){}}}},finished:false};
        friendlyGhosts.push(...['teddy','scarf','blanket'].map((token,i)=>({token,level:i+1,floor:(i+1)*8,x:4,z:-2,stage:'idle'})));
        boatDeck={x:0,z:60,y:-2.4};boatArrival={finalZ:42,hullY:-3,docked:false};
        dockArrivalBoat=()=>boatArrival.docked=true;
    `);
    return {run,ids};
}
let t=setup();
assert.equal(t.run('selectedDeveloperStage()'),'boat');
t.run('prepareDeveloperArrival()');
assert(t.run('openingCinematicComplete && boatArrival.docked'));
assert.equal(t.run('boatDeck.z'),42);
assert(t.ids.arrivalCover.hidden);
t=setup('?stage=opening');t.run('prepareDeveloperArrival()');
assert(!t.run('openingCinematicComplete || boatArrival.docked'));
for(const [stage,level,count,guard] of [
    ['ground',0,0,false],['guard0',0,0,true],['teddy',1,0,false],['guard1',1,1,true],
    ['wood',2,1,false],['guard2',2,2,true],['blanket',3,2,false],['guard3',3,3,true],
    ['upper',4,3,false],['boss',4,3,false]
]){
    t=setup('?stage='+stage);t.run('applyDeveloperStage()');
    assert(t.run('doorUnlocked && playerInside && hasKey && !developerMode'));
    assert.equal(t.run('guardianLevel'),level);
    assert.equal(t.run('lighthouseTokens.size'),count);
    assert.equal(t.run('friendlyGhosts.filter(g=>g.stage==="done").length'),count);
    assert.equal(t.run('guardian.finished'),level===4);
    assert(t.run('Number.isFinite(position.y)'));
    if(guard)assert(t.run('Math.abs(position.x-stairLeft)<.001'));
    if(stage==='boss')assert.equal(t.run('position.y'),42.15);
}
t=setup('?stage=invalid');assert.equal(t.run('selectedDeveloperStage()'),'boat');
console.log('PASS: development-only intro skip, replay, prerequisite tokens, active ghosts, stage locations and safe reset');
