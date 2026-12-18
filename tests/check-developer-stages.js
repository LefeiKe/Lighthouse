const fs=require('fs'),vm=require('vm'),assert=require('assert');
function setup(search=''){
    const ids={};
    const element=id=>ids[id]??={hidden:false,setAttribute(){},style:{}};
    const ctx=vm.createContext({Math,map:(n,a,b,c,d)=>c+(n-a)*(d-c)/(b-a),URLSearchParams,window:{location:{search}},document:{getElementById:element,querySelector:()=>({hasLoaded:true})},millis:()=>0});
    for(const file of ['architecture.js','opening.js','ghosts.js','progression.js','friendlyGhosts.js','finalBoss.js','hearth.js','woodWorkshop.js','developer.js','sketch.js'])
        vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
    const run=code=>vm.runInContext(code,ctx);
    run(`
        let position,look,granted=[],gravity,teleports=[];
        world={setGravity(options){gravity=options},setUserPosition(x,y,z){position={x,y,z};teleports.push(position)},getUserPosition(){return position}};
        faceTeleportDirection=d=>look=d;
        const entity={setAttribute(){}};
        doorHinge=keeperKeyEntity=arrivalBoatEntity=entity;keeperKeyTarget={enabled:true};
        let inventoryAcquire=item=>granted.push(item);let inventoryMarkKeyUsed=()=>{};
        let refreshed=0,forcedCamera=0;refreshTeleportCamera=()=>refreshed++;syncTeleportCameraPosition=()=>forcedCamera++;
        setupTowerMovement=()=>{};updateLighting=()=>{};
        for(let level=0;level<5;level++){
            let base=level*8,half=level===4?4.25:4;
            stairFlights.push({x:stairLeft,z0:stairStart,z1:stairEnd,y0:base,y1:base+half});
            stairFlights.push({x:stairRight,z0:stairEnd,z1:stairStart,y0:base+half,y1:base+half*2});
        }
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
    ['wood',2,1,false],['chop',2,1,false],['fireplace',2,1,false],['guard2',2,2,true],['blanket',3,2,false],['guard3',3,3,true],
    ['upper',4,3,false],['boss',4,3,false],['battle',4,3,false],['endingMercy',4,3,false],['endingRevenge',4,3,false]
]){
    t=setup('?stage='+stage);
    if(stage==='chop'||stage==='fireplace')t.run(`
        friendlyGhosts[1].choppingBlock={target:{enabled:false},workLog:entity};
        friendlyGhosts[1].hearth={target:{enabled:false}};
        setKeeperHearthLogs=()=>{};
    `);
    t.run('applyDeveloperStage()');
    assert(t.run('doorUnlocked && playerInside && hasKey && !developerMode'));
    assert.equal(t.run('guardianLevel'),level);
    assert.equal(t.run('lighthouseTokens.size'),count);
    assert.equal(t.run('friendlyGhosts.filter(g=>g.stage==="done").length'),count);
    assert.equal(t.run('guardian.finished'),level===4);
    assert(t.run('Number.isFinite(position.y)'));
    if(guard)assert(t.run('Math.abs(position.x-stairLeft)<.001'));
    if(stage==='boss')assert.equal(t.run('position.y'),42.15);
    assert(t.run('Math.abs(towerWalkingSurface(position,walkingSurface(position.x,position.z))-(position.y-playerEyeHeight))<.001'));
    assert.equal(t.run('forcedCamera'),0);
}
t=setup('?stage=invalid');assert.equal(t.run('selectedDeveloperStage()'),'boat');
console.log('PASS: development-only intro skip, replay, prerequisite tokens, active ghosts, stage locations and safe reset');

// Simulate startup into every destination: no transient boat spawn and no
// normal story/movement/floor updates before the engine confirms the teleport.
for(const [stage,level] of [['shore',null],['body',null],['teddy',1],['guard2',2],['boss',4]]){
    t=setup('?stage='+stage);
    t.run('position={x:0,y:-.75,z:42};draw()');
    assert(t.run('spawnInitialized && developerSpawnPending!==null'));
    assert.equal(t.run('teleports.length'),1);
    assert.equal(t.ids.arrivalCover.hidden,false);
    assert(t.run('Math.abs(gravity.floorY-(developerSpawnPending.position.y-playerEyeHeight))<.001'));
    // The library temporarily reports the previous boat position.
    t.run('position={x:0,y:-.75,z:42};draw()');
    assert.equal(t.run('developerSpawnPending.stableFrames'),0);
    assert.equal(t.run('teleports.length'),2);
    // It settles at the new floor. Preserve that floor throughout confirmation.
    t.run('draw();draw()');
    assert(t.run('developerSpawnPending!==null'));
    t.run('draw()');
    assert(t.run('developerSpawnPending===null'));
    assert.equal(t.ids.arrivalCover.hidden,true);
    assert.equal(t.run('forcedCamera'),0);
    if(level!==null)assert.equal(t.run('guardianLevel'),level);
}
console.log('PASS: stage jumps bypass the boat, hold destination gravity during stale position updates, and release after stable spawn');

for(const [stage,expected] of [['endingMercy','mercy'],['endingRevenge','revenge'],['battle','battle']]){
    t=setup('?stage='+stage);
    t.run(`let endingPreview,previewAction,musicUnlocked=false;let updateBackgroundMusic=retry=>musicUnlocked=retry;showFinalPanel=(h,m,options)=>previewAction=options[0][1];finalOrville=entity;clearFinalLensGoo=()=>{};resetFinalMonsterPose=()=>{};faceFinalMonsterTowardOrville=()=>{};showFinalChoice=()=>endingPreview='battle';reasonWithFinalMonster=()=>endingPreview='mercy';beginFinalFall=()=>endingPreview='revenge';position={x:0,y:-.75,z:42};draw()`);
    assert.equal(t.run('endingPreview'),undefined);
    t.run('draw();draw();draw()');
    if(stage!=='battle'){
        assert.equal(t.run('endingPreview'),undefined);
        assert(t.run('typeof previewAction==="function"'));
        t.run('previewAction()');
        assert(t.run('musicUnlocked'));
    }
    assert.equal(t.run('endingPreview'),expected);
}
console.log('PASS: both ending previews launch only after their lantern-room spawn is stable');
