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
        if(t.cameraPosition)syncTeleportCameraPosition(t.cameraPosition);
        if(t.lookDirection)faceTeleportDirection(t.lookDirection);
        refreshTeleportCamera();
        overlay.style.opacity=String(1-ease(Math.min(1,age/guardianFadeMs)));
        if(age>=guardianFadeMs){
            overlay.hidden=true;
            overlay.style.pointerEvents='none';
            guardianTransition=null;
            movementKeys.clear();
            if(t.onReveal)t.onReveal();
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

// Some A-Frame P5 teleports update the logical player before the render camera.
// Correct the actual optical camera in parent-local coordinates, even with no key input.
function syncTeleportCameraPosition(position,scene=document.getElementById('VRScene')){
    const camera=scene?.camera,entity=camera?.el,rig=entity?.object3D||camera;
    if(!camera?.getWorldPosition || !rig?.getWorldPosition || !rig.position?.copy)return;
    const T=AFRAME.THREE;
    refreshTeleportCamera(scene);
    const eye=camera.getWorldPosition(new T.Vector3());
    const target=new T.Vector3(position.x,position.y,position.z);
    if(eye.distanceTo(target)>.025){
        const destination=rig.getWorldPosition(new T.Vector3()).add(target.sub(eye));
        if(rig.parent?.worldToLocal)rig.parent.worldToLocal(destination);
        rig.position.copy(destination);
        entity?.setAttribute?.('position',{x:destination.x,y:destination.y,z:destination.z});
    }
    for(let node=camera;node&&node!==scene.object3D;node=node.parent)node.visible=true;
    refreshTeleportCamera(scene);
}

// Synchronize both the camera entity and A-Frame look-controls. Otherwise
// the next mouse event can restore the pre-teleport yaw/pitch.
function faceTeleportDirection(direction,scene=document.getElementById('VRScene')){
    const camera=scene?.camera;
    if(!camera || !direction)return;
    const T=AFRAME.THREE;
    const entity=camera.el;
    const object=entity?.object3D || camera;
    if(!object.rotation)return;
    const local=new T.Vector3(direction.x,direction.y,direction.z).normalize();
    if(object.parent?.getWorldQuaternion){
        const parentRotation=object.parent.getWorldQuaternion(new T.Quaternion());
        local.applyQuaternion(parentRotation.invert());
    }
    const yaw=Math.atan2(-local.x,-local.z);
    const pitch=Math.atan2(local.y,Math.hypot(local.x,local.z));
    const look=entity?.components?.['look-controls'];
    if(look?.yawObject)look.yawObject.rotation.y=yaw;
    if(look?.pitchObject)look.pitchObject.rotation.x=pitch;
    object.rotation.set(pitch,yaw,0,'YXZ');
    if(entity?.setAttribute)entity.setAttribute('rotation',{x:pitch*180/Math.PI,y:yaw*180/Math.PI,z:0});
    refreshTeleportCamera(scene);
}

function aimGuardianTransition(direction){
    if(guardianTransition)guardianTransition.lookDirection=direction;
    faceTeleportDirection(direction);
}

function afterGuardianReveal(callback){
    if(guardianTransition)guardianTransition.onReveal=callback;
    else callback();
}

function guardianApproachPosition(level){
    const z=guardianGateZ+.22;
    const rise=guardianLandingHeight(level)-level*8;
    const t=(stairStart-z)/(stairStart-stairEnd);
    return {x:stairLeft,y:level*8+rise*t+Math.min(rise/17,rise*(1-t))+playerEyeHeight,z};
}

function isNearGuardian(position,level){
    return Math.hypot(position.x-stairLeft,position.z-guardianLandingZ)<3.2 &&
        Math.abs(position.y-(guardianLandingHeight(level)+1.65))<2.5;
}

// Movement is owned by the existing desktop controller, including after a teleport.
function moveInsideLighthouse(position) {
    movementKeys.clear();
    // Set the destination floor before moving to avoid one stale gravity step.
    world.setGravity({strength:0.005,maxFallSpeed:0.15,floorY:position.y-playerEyeHeight,stepHeight:0.5});
    world.setUserPosition(position.x, position.y, position.z);
    playerInside = true;
    walkBlend=0;walkDistance=0;
    // Only remote-arena transitions require optical camera correction.
    // Ordinary floor teleports leave the library in control of its camera rig.
    if(guardianTransition){
        guardianTransition.cameraPosition={...position};
        syncTeleportCameraPosition(position);
    }
    refreshTeleportCamera();
}

function respawnAtCheckpoint(fallback) {
    moveInsideLighthouse(lighthouseCheckpoint || fallback || {x:0,y:playerEyeHeight,z:5});
    storyInstruction('The last friendly spirit draws you back to safety.', 4500);
}

// Only the guardian's physical landing gate restricts upward progress.
function guardianFloorObjective(){
    return 'The vengeful ghost blocks your way. There is more to explore here.';
}

function guardianDialogueProximity(level){
    return {
        id:'guardian-'+level,
        anchor:{x:stairLeft,y:guardianLandingHeight(level)+playerEyeHeight,z:guardianLandingZ},
        range:4.8,resumeRange:3.8,
        valid:()=>guardianLevel===level && guardian.departure===null && !guardianCombatPending
    };
}

function handleGuardianEncounter(position) {
    if (developerMode || guardianTransitionActive() || guardian.departure!==null || guardianCombatPending || combatActive() || npcDialogueActive() || teddyWorkshopActive() || woodWorkshopActive()) return;
    const level=guardianLevel;
    const proximity=guardianDialogueProximity(level);
    if(level>0 && !friendlyGhostsReady(level)){
        // The threat is heard before the puzzle too, but must finish before
        // the ghost is considered introduced.
        if(level<3 && !guardianIntroduced.has(level)){
            showNPCDialogue(guardianIntroductions[level],()=>guardianIntroduced.add(level),proximity);
        }
        return;
    }
    const encounterPosition={x:position.x,y:position.y,z:position.z};
    if(level===3){
        showNPCDialogue(guardianFinalConversation,()=>completeFloorMinigame(level),proximity);
        return;
    }
    if(!guardianIntroduced.has(level)){
        showNPCDialogue(guardianIntroductions[level],()=>{
            guardianIntroduced.add(level);
            if(level===0)completeFloorMinigame(0);
            else {
                const current=world.getUserPosition?.()||encounterPosition;
                if(isNearGuardian(current,level))beginGuardianCombat(level,current);
            }
        },proximity);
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
        aimGuardianTransition({x:0,y:0,z:-1});
        startCombat({
            level,boss:false,origin,arena:true,enemyCount:level===2?3:1,
            onWin:()=>{
                // Return to the center of the flight just in front of the ghost.
                // The spirit stays solid throughout the screen fade-in.
                const spot=guardianApproachPosition(level);
                moveInsideLighthouse(spot);
                const target={x:stairLeft,y:guardianLandingHeight(level)+1.65,z:guardianLandingZ};
                guardian.root.object3D.visible=true;
                guardian.root.object3D.position?.set(target.x,target.y,target.z);
                if(guardian.root.object3D.rotation)guardian.root.object3D.rotation.y=Math.atan2(spot.x-target.x,spot.z-target.z);
                guardian.material.opacity=.85;
                guardian.material.color?.copy(guardian.lightColor);
                aimGuardianTransition({x:target.x-spot.x,y:target.y-spot.y,z:target.z-spot.z});
                afterGuardianReveal(()=>{
                    guardianCombatPending=false;
                    completeFloorMinigame(level);
                });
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
