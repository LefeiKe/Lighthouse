// Story progression shared by the guardians, friendly ghosts and final encounter.
const lighthouseTokens = new Set();
const tokenNames = {teddy: 'Teddy bear', scarf: 'Scarf', blanket: 'Blanket'};
let lighthouseCheckpoint = null;
const guardianIntroduced = new Set();
let guardianCombatPending = false;

// Fade fully to black before swapping scenes, then reveal the destination.
let guardianTransition=null;
const guardianFadeMs=700;
const guardianBlackHoldMs=160;
function guardianTransitionActive(){return guardianTransition!==null;}

function startGuardianTransition(atBlack){
    if(guardianTransitionActive())return false;
    const overlay=document.getElementById('guardianFade');
    overlay.hidden=false;
    overlay.style.opacity='0';
    overlay.style.pointerEvents='auto';
    movementKeys.clear();
    guardianTransition={phase:'out',started:millis(),atBlack};
    return true;
}

function updateGuardianTransition(now=millis()){
    if(!guardianTransition)return false;
    const overlay=document.getElementById('guardianFade');
    const t=guardianTransition;
    const age=Math.max(0,now-t.started);
    const ease=v=>v*v*(3-2*v);
    if(t.phase==='out'){
        overlay.style.opacity=String(ease(Math.min(1,age/guardianFadeMs)));
        if(age>=guardianFadeMs){
            // Hold a fully opaque frame before the actual teleport.
            t.phase='black';t.started=now;
        }
    }else if(t.phase==='black' && age>=guardianBlackHoldMs){
        t.atBlack();
        t.phase='in';t.started=now;
        overlay.style.opacity='1';
    }else if(t.phase==='in'){
        refreshTeleportCamera();
        overlay.style.opacity=String(1-ease(Math.min(1,age/guardianFadeMs)));
        if(age>=guardianFadeMs){
            overlay.hidden=true;
            overlay.style.pointerEvents='none';
            guardianTransition=null;
            movementKeys.clear();
        }
    }
    return true;
}


function hasToken(token) {
    return lighthouseTokens.has(token);
}

function grantToken(token, checkpoint, source=null) {
    if (!Object.hasOwn(tokenNames, token) || hasToken(token)) return false;
    lighthouseTokens.add(token);
    if (checkpoint && Number.isFinite(checkpoint.x) && Number.isFinite(checkpoint.y) && Number.isFinite(checkpoint.z)) {
        lighthouseCheckpoint = {...checkpoint};
    }
    inventoryAcquire(token,source);
    return true;
}

// Update the camera and its parents immediately instead of waiting for the
// next look-controls input event to refresh their transforms.
function refreshTeleportCamera(scene=document.getElementById('VRScene')){
    if(!scene)return;
    const camera=scene.camera;
    scene.object3D?.updateMatrixWorld?.(true);
    camera?.updateWorldMatrix?.(true,false);
    if(camera?.matrixWorldInverse && camera.matrixWorld){
        camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    }
}

// Movement is owned by the existing desktop controller, including after a teleport.
function moveInsideLighthouse(position) {
    movementKeys.clear();
    // Set the destination floor before moving to avoid one stale gravity step.
    world.setGravity({strength:0.005,maxFallSpeed:0.15,floorY:position.y-playerEyeHeight,stepHeight:0.5});
    world.setUserPosition(position.x, position.y, position.z);
    playerInside = true;
    walkBlend=0;walkDistance=0;
    refreshTeleportCamera();
}

function respawnAtCheckpoint(fallback) {
    moveInsideLighthouse(lighthouseCheckpoint || fallback || {x:0,y:playerEyeHeight,z:5});
    storyMessage('The last friendly spirit draws you back to safety.', 4500);
}

function friendlyProgressBlocksMove(from,x,z,support,inside) {
    if (developerMode || !inside || combatActive()) return false;
    let feet=from.y-playerEyeHeight;
    for (let level=1;level<=3;level++) {
        const base=level*8;
        if (friendlyGhostsReady(level)) continue;
        // Allow the player to return to the room; stop upward motion on the first flight.
        if (feet>=base-0.1 && feet<base+4.1 &&
            Math.abs(x-stairLeft)<stairWidth/2+0.12 &&
            z<=stairStart+0.04 && z>=stairEnd-0.05 && support>base+0.24 &&
            support>feet+0.02) {
            document.getElementById('storyPrompt').textContent='A friendly spirit is waiting on this floor.';
            return true;
        }
    }
    return false;
}

function handleGuardianEncounter(position) {
    if (developerMode || guardianTransitionActive() || guardian.departure!==null || guardianCombatPending || combatActive() || npcDialogueActive() || teddyWorkshopActive() || woodWorkshopActive()) return;
    const level=guardianLevel;
    if (level>0 && !friendlyGhostsReady(level)) return;
    const encounterPosition={x:position.x,y:position.y,z:position.z};
    // The fourth encounter is the first real conversation with the vengeful spirit.
    if(level===3){
        showNPCDialogue(guardianFinalConversation,()=>completeFloorMinigame(level));
        return;
    }
    if(!guardianIntroduced.has(level)){
        guardianIntroduced.add(level);
        showNPCDialogue(guardianIntroductions[level],()=>{
            if(level===0)completeFloorMinigame(0);
            else beginGuardianCombat(level,encounterPosition);
        });
        return;
    }
    if(level===0)completeFloorMinigame(0);
    else beginGuardianCombat(level,encounterPosition);
}

function beginGuardianCombat(level,returnPosition){
    if(guardianLevel!==level || guardianCombatPending || combatActive())return;
    // A remote, enclosed arena has no physical connection to the staircase.
    const origin={x:0,y:1000,z:0};
    guardianCombatPending=true;
    startGuardianTransition(()=>{
        guardian.root.object3D.visible=false;
        moveInsideLighthouse({x:origin.x,y:origin.y+playerEyeHeight,z:origin.z});
        startCombat({
            level,boss:false,origin,arena:true,enemyCount:level===2?3:1,
            onWin:()=>{
                guardianCombatPending=false;
                moveInsideLighthouse(returnPosition);
                completeFloorMinigame(level);
            },
            onLose:()=>{
                guardianCombatPending=false;
                respawnAtCheckpoint(returnPosition);
            }
        });
    });
}

// Clues appear before the first ghost and on the upper landings.
function setupProgression() {
    const scene=document.getElementById('VRScene');
    for (const [floor,clue] of [
        [0,'A trail of sticky sea goo. Something from the ocean climbed these stairs.'],
        [8,'The same slime is smeared across the stone. It leads upward.'],
        [16,'Deep scratches curve like the marks of long tentacles.'],
        [24,'An old note: The light has never gone dark, not even on the stormiest nights.']
    ]) {
        const radius=towerFloorRadius(floor)-0.32;
        const wall=storyPart(scene,'a-entity',{position:{x:radius,y:floor+1.7,z:0}});
        for (let i=0;i<5;i++) {
            const glob=storyPart(wall,'a-sphere',{radius:0.21+(i%3)*0.09,
                position:{x:-0.1,y:0.35-i*0.19,z:Math.sin(i*1.8)*0.43},
                scale:{x:0.18,y:1.6,z:1},color:'#365b40'});
            glob.setAttribute('material',{color:'#365b40',roughness:0.15,metalness:0.15});
        }
        addStoryTarget(wall,()=>storyMessage(clue,5500),'Examine the strange marks',3.5);
    }
}
