// Development branch only. A fresh page per jump resets all puzzles and fights.
const developerStages=[
    ['boat','Boat (already docked)'],['shore','Island / dock'],['body','Keeper’s body'],
    ['ground','Ground floor'],['guard0','First staircase ghost'],
    ['teddy','Child / teddy bear'],['guard1','First harpoon encounter'],
    ['wood','Keeper / firewood'],['chop','Chopping block'],['fireplace','Light the fireplace'],['guard2','Three-ghost encounter'],
    ['blanket','Seal / blanket'],['guard3','Final guardian conversation'],
    ['upper','Upper floor'],['boss','Lantern room / final choice'],
    ['opening','Replay full opening']
];
function selectedDeveloperStage(search=window.location.search){
    const stage=new URLSearchParams(search).get('stage');
    return developerStages.some(([id])=>id===stage)?stage:'boat';
}
function setupDeveloperStages(){
    const menu=document.getElementById('developerStages');
    const select=document.getElementById('developerStageSelect');
    for(const [id,label] of developerStages){
        const option=document.createElement('option');
        option.value=id;option.textContent=label;select.appendChild(option);
    }
    select.value=selectedDeveloperStage();
    document.getElementById('developerStageGo').addEventListener('click',()=>{
        const url=new URL(window.location.href);
        url.searchParams.set('stage',select.value);
        // Test the selected encounter normally; Shift+G still toggles barriers.
        url.searchParams.delete('dev');
        // Choosing the current stage is also a useful reset.
        if(url.href===window.location.href)window.location.reload();
        else window.location.assign(url.href);
    });
    menu.addEventListener('click',e=>e.stopPropagation());
    menu.addEventListener('keydown',e=>{if(!(e.shiftKey&&e.code==='KeyJ'))e.stopPropagation();});
    window.addEventListener('keydown',e=>{
        if(e.code!=='KeyJ'||!e.shiftKey||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
        e.preventDefault();
        movementKeys.clear();
        if(document.pointerLockElement)document.exitPointerLock();
        menu.open=!menu.open;
        if(menu.open)select.focus();
    });
}

function prepareDeveloperArrival(stage=selectedDeveloperStage()){
    if(stage==='opening')return;
    // Keep the boat and gangway available for testing, but skip its approach and intro.
    boatDeck.z=boatArrival.finalZ;
    arrivalBoatEntity.setAttribute('position',{x:boatDeck.x,y:boatArrival.hullY,z:boatDeck.z});
    dockArrivalBoat();
    openingCinematicComplete=true;
    document.getElementById('arrivalCover').hidden=true;
    document.getElementById('arrivalText').hidden=true;
}
function developerStagePlan(stage){
    const floors={ground:0,teddy:1,wood:2,chop:2,fireplace:2,blanket:3,upper:4,boss:5};
    if(Object.hasOwn(floors,stage))return {level:floors[stage],guardian:false};
    if(/^guard[0-3]$/.test(stage))return {level:Number(stage.slice(-1)),guardian:true};
    return null;
}
function developerOpenEntrance(){
    hasKey=true;keeperNotePickedUp=true;keeperKeyRevealed=true;
    bodyDiscovered=true;glassDiscovered=true;
    keyInserted=true;keyInsertionComplete=true;keyTurnComplete=true;
    doorUnlocked=true;doorAngle=100;
    doorHinge.setAttribute('rotation',{x:0,y:doorAngle,z:0});
    keeperKeyEntity.setAttribute('visible',false);keeperKeyTarget.enabled=false;
    inventoryAcquire('key');inventoryMarkKeyUsed();
}
function applyDeveloperStage(stage=selectedDeveloperStage()){
    if(stage==='boat'||stage==='opening')return;
    if(stage==='shore'||stage==='body'){
        const x=stage==='body'?corpseSite.x+2:0;
        const z=stage==='body'?corpseSite.z+1.5:spawnZ;
        const y=groundHeight(x,z)+playerEyeHeight;
        resetTowerMotion();
        world.setGravity({strength:.005,maxFallSpeed:.15,floorY:y-playerEyeHeight,stepHeight:.5});
        world.setUserPosition(x,y,z);
        faceTeleportDirection(stage==='body'?{x:-2,y:-.75,z:-1.5}:{x:0,y:0,z:-1});
        return;
    }
    const plan=developerStagePlan(stage);
    if(!plan)return;
    developerOpenEntrance();
    // Complete only earlier rooms (and the current room when testing its guardian).
    for(const ghost of friendlyGhosts){
        if(ghost.level<plan.level || (plan.guardian && ghost.level===plan.level)){
            ghost.stage='done';ghost.introduced=true;
            grantToken(ghost.token,friendlyCheckpoint(ghost));
            if(ghost.hearth)lightKeeperHearth(ghost.hearth);
            if(ghost.token==='scarf' && ghost.scarfModel)removeKeeperScarf(ghost);
        }
    }
    guardianLevel=Math.min(plan.level,guardianFloorCount);
    if(guardian){
        guardian.finished=guardianLevel>=guardianFloorCount;
        guardian.root.object3D.visible=false;
        if(!guardian.finished){
            guardian.floor=guardianLandingHeight(guardianLevel);
            guardian.root.object3D.position.set(guardian.x,guardian.floor+playerEyeHeight,guardian.z);
        }
    }
    const ghost=friendlyGhosts.find(g=>g.level===plan.level);
    let position=plan.guardian?guardianApproachPosition(plan.level):
        ghost?friendlyCheckpoint(ghost):
        {x:stage==='boss'?2.8:0,y:(stage==='boss'?finalRoomY:plan.level*8)+playerEyeHeight,z:4.8};
    if(stage==='chop'&&ghost?.choppingBlock){
        ghost.introduced=true;ghost.stage='chop';ghost.count=3;
        ghost.choppingBlock.target.enabled=true;
        ghost.choppingBlock.workLog.setAttribute('visible',true);
        position={x:1.05,y:ghost.floor+playerEyeHeight,z:-2.8};
    }else if(stage==='fireplace'&&ghost?.hearth){
        ghost.introduced=true;ghost.stage='light';ghost.count=3;
        woodChops=woodChopGoal;
        ghost.hearth.target.enabled=true;
        setKeeperHearthLogs(ghost.hearth);
        position={x:.2,y:ghost.floor+playerEyeHeight,z:-7.55};
    }
    if(plan.level===0 && !plan.guardian)position.y=groundHeight(position.x,position.z)+playerEyeHeight;
    moveInsideLighthouse(position);
    faceTeleportDirection(ghost && !plan.guardian && !['chop','fireplace'].includes(stage)?
        {x:ghost.x-position.x,y:0,z:ghost.z-position.z}:{x:0,y:0,z:-1});
}
