// Lantern room confrontation and its two mutually exclusive outcomes.
const finalRoomY = 40.5;
let finalBossState = 'waiting';
let finalOrvilleReveal;
const finalWindowAngle=(lanternBrokenBay+.5)*Math.PI/4;
const finalWindowDirection={x:Math.cos(finalWindowAngle),z:Math.sin(finalWindowAngle)};
const finalOrvilleAnchor={x:finalWindowDirection.x*6.85,z:finalWindowDirection.z*6.85};
let finalOrvilleLook=null,finalOrvilleLookControl=null;
const finalCreatureAnchor={x:0,z:.4};
let finalOrvilleDepartedAt=0,finalCreatureReadyAt=0;
const finalOrvilleFadeDuration=1250;
let finalMonster, finalOrville, finalEyes = [], finalMask, finalBlanket, finalTeddy;
let finalBeacon, finalBeam, finalGoo, finalFallStart;
let finalBeaconLit=false,finalFallCameraPosition=null;
let finalComic,finalComicArt,finalComicCaption,finalComicSequence=null;
let finalFallWatchdog=null,finalComicTimer=null;
const finalPushDuration=800,finalFallDuration=1550;
const finalComicDuration=3800;
const finalComicFrames={
    revenge:[
        [0,'The creature collapses. The light burns once more.','The defeated sea creature dissolves around the illuminated lighthouse beacon.'],
        [1,'But the sea has one last fury.','A surge throws the lantern maker through the broken window.'],
        [2,'Below the light, the same fate awaits.','The lantern maker falls from the glowing lighthouse towards the stormy sea.'],
        [3,'The waves close over you.','Underwater, the lighthouse beam fades into the distant surface.']
    ],
    mercy:[
        [4,'At last, the creature can sleep.','The sleeping sea creature holds the teddy bear, wrapped in the blanket and wearing the scarf sleep mask.'],
        [5,'As dawn approaches, the light guides the ships home again.','The restored lighthouse shines over the calm sea at dawn.']
    ]
};
let finalPanel, finalHeading, finalText, finalActions, finalOverlay;
let finalSequenceAt = 0, finalSequenceStep = 0;
const finalCombatOrigin = {x:finalWindowDirection.x*4.6,y:finalRoomY,z:finalWindowDirection.z*4.6};
const finalArenaOrigin = {x:0,y:1000,z:0};

function finalShape(parent, type, attrs) {
    return storyPart(parent, type, attrs);
}

function finalSoftShape(parent,x,y,z,sx,sy,sz,color) {
    return storyEllipsoid(parent,x,y,z,sx,sy,sz,color);
}

function setupFinalBoss() {
    const scene = document.getElementById('VRScene');
    finalMonster = finalShape(scene,'a-entity',{position:{x:0,y:finalRoomY+2.8,z:0.4},visible:false});
    const skin = '#365550';
    const T = AFRAME.THREE;
    finalSoftShape(finalMonster,0,0,0,1.65,1.65,1.35,skin);
    finalSoftShape(finalMonster,0,-0.7,0.85,1.15,0.57,0.75,'#51726a');

    for(let side of [-1,1]){
        const eye = finalSoftShape(finalMonster,side*0.58,0.25,1.18,0.37,0.28,0.21,'#d3d0a5');
        const pupil = finalSoftShape(finalMonster,side*0.58,0.25,1.36,0.10,0.22,0.06,'#142526');
        finalEyes.push(eye,pupil);
    }
    // Curved tentacles wrap down around the beacon's lens and into the room.
    for(let i=0;i<8;i++){
        const a = i * Math.PI / 4;
        const pts = [];
        for(let j=0;j<8;j++){
            const t=j/7, curl=a+0.72*Math.sin(t*Math.PI);
            const r=0.93+2.15*t;
            pts.push(new T.Vector3(Math.cos(curl)*r,-0.5-2.08*Math.sin(t*Math.PI/2),Math.sin(curl)*r));
        }
        const holder=finalShape(finalMonster,'a-entity',{});
        const tube=new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,0.19,7,false);
        holder.setObject3D('mesh',new T.Mesh(tube,new T.MeshStandardMaterial({color:i%2?0x3d645d:0x45665c,roughness:0.65})));
        const tip=pts[pts.length-1];
        finalSoftShape(finalMonster,tip.x,tip.y,tip.z,0.2,0.2,0.2,skin);
    }
    // A scarf becomes the monster's sleep mask; toys appear during the peaceful sequence.
    finalMask=storyBox(finalMonster,0,0.25,1.32,1.8,0.53,0.32,'#9b4847');
    finalMask.setAttribute('visible',false);
    finalBlanket=storyBox(finalMonster,0,-0.84,1.03,2.2,1.14,0.13,'#927c54');
    finalBlanket.setAttribute('visible',false);
    finalTeddy=finalShape(finalMonster,'a-entity',{position:{x:1.05,y:-0.85,z:1.17},visible:false});
    finalSoftShape(finalTeddy,0,0,0,0.23,0.29,0.22,'#795f45');
    finalSoftShape(finalTeddy,0,0.32,0,0.25,0.23,0.23,'#a18561');
    for(let side of [-1,1]){
        finalSoftShape(finalTeddy,side*0.19,0.49,0,0.10,0.10,0.09,'#795f45');
        finalSoftShape(finalTeddy,side*0.085,0.35,0.20,0.033,0.04,0.025,'#261f1b');
        finalSoftShape(finalTeddy,side*0.21,-0.06,0.02,0.12,0.12,0.14,'#a18561');
    }

    // Reuse primitive shapes so Orville is distinct and no external model is required.
    finalOrville=finalShape(scene,'a-entity',{position:{x:finalOrvilleAnchor.x,y:finalRoomY+1.25,z:finalOrvilleAnchor.z}});
    finalOrvilleReveal=createGhostReveal();
    finalOrville.object3D.visible=false;
    const ghostMaterial={shader:'flat',color:'#cad6d0',transparent:true,opacity:0.65,depthWrite:false};
    const head=finalSoftShape(finalOrville,0,0.78,0,0.33,0.36,0.3,'#cad6d0');
    head.setAttribute('material',ghostMaterial);
    const coat=finalShape(finalOrville,'a-cone',{position:'0 -0.05 0','radius-bottom':0.62,'radius-top':0.25,height:1.3,material:ghostMaterial});
    coat.setAttribute('material',ghostMaterial);
    for(let side of [-1,1])
        finalSoftShape(finalOrville,side*0.12,0.83,0.27,0.04,0.07,0.025,'#35484a');
    finalShape(finalOrville,'a-box',{position:'0 1.04 0',width:0.68,height:0.13,depth:0.65,color:'#536c72'});

    // Relight the existing beacon rather than changing the architecture.
    finalBeacon=finalShape(scene,'a-entity',{position:{x:0,y:44,z:0},visible:false,light:{type:'point',color:'#ffe2a6',intensity:0,distance:35,decay:1}});
    finalShape(finalBeacon,'a-sphere',{radius:0.68,material:{shader:'flat',color:'#ffe2a6'}});
    finalBeam=finalShape(finalBeacon,'a-entity',{});
    finalShape(finalBeam,'a-entity',{light:{type:'spot',color:'#ffe2a6',intensity:24,distance:95,angle:23,penumbra:0.4}});
    // The spotlight illuminates surfaces; a faint cone makes its sweeping
    // beam visible in the fog itself, including from outside the tower.
    finalShape(finalBeam,'a-cone',{
        position:{x:0,y:0,z:-37},rotation:'90 0 0',
        'radius-top':.18,'radius-bottom':15,height:74,'open-ended':true,
        'segments-radial':32,material:{shader:'flat',color:'#ffce7b',opacity:.075,
            transparent:true,side:'double',depthWrite:false,blending:'additive'}
    });

    // A spreading pool makes the monster's collapse visible before the fall.
    finalGoo=finalShape(scene,'a-entity',{position:{x:finalCombatOrigin.x,y:finalRoomY+0.04,z:finalCombatOrigin.z-3.3},visible:false});
    for(let i=0;i<7;i++){
        const angle=i*Math.PI*2/7;
        finalSoftShape(finalGoo,Math.cos(angle)*0.7,0,Math.sin(angle)*0.7,0.8,0.10,0.65,'#42644a');
    }
    setupFinalPanel();
}

function setupFinalPanel(){
    finalOverlay=document.createElement('div');
    finalOverlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:49;opacity:0;background:#172d28;transition:opacity .35s';
    document.body.appendChild(finalOverlay);
    finalPanel=document.createElement('section');
    finalPanel.setAttribute('role','region');
    finalPanel.setAttribute('aria-label','Final encounter');
    finalPanel.hidden=true;
    finalPanel.id='finalPanel';
    finalHeading=document.createElement('h2');
    finalHeading.id='finalHeading';
    finalText=document.createElement('p');
    finalText.id='finalText';
    finalActions=document.createElement('div');
    finalActions.id='finalActions';
    finalPanel.append(finalHeading,finalText,finalActions);
    document.body.appendChild(finalPanel);
    finalComic=document.createElement('section');
    finalComic.id='finalComic';
    finalComic.hidden=true;
    finalComic.setAttribute('aria-label','Ending cinematic');
    const page=document.createElement('div');
    page.className='final-comic-page';
    finalComicArt=document.createElement('div');
    finalComicArt.id='finalComicArt';
    finalComicArt.setAttribute('role','img');
    finalComicCaption=document.createElement('p');
    finalComicCaption.id='finalComicCaption';
    finalComicCaption.setAttribute('aria-live','polite');
    page.append(finalComicArt,finalComicCaption);
    finalComic.appendChild(page);
    document.body.appendChild(finalComic);
    // Load the single compressed storyboard before it is needed.
    const preload=new Image();
    preload.src='images/ending-comic.webp';
}

function relightFinalBeacon(){
    finalBeaconLit=true;
    if(finalBeacon){
        finalBeacon.setAttribute('visible',true);
        finalBeacon.setAttribute('light','intensity',20);
    }
}

function startFinalComic(route,onFinish){
    finalPanel.hidden=true;
    finalComic.hidden=false;
    finalComicSequence={frames:finalComicFrames[route],started:millis(),index:-1,onFinish};
    // The storyboard has its own clock as a fallback if a 3D frame stalls.
    if(typeof setInterval==='function'){
        if(finalComicTimer!==null)clearInterval(finalComicTimer);
        finalComicTimer=setInterval(()=>updateFinalComic(),50);
    }
    updateFinalComic();
}

function updateFinalComic(now=millis()){
    if(!finalComicSequence)return false;
    const sequence=finalComicSequence;
    const elapsed=Math.max(0,now-sequence.started);
    const index=Math.floor(elapsed/finalComicDuration);
    if(index>=sequence.frames.length){
        finalComicSequence=null;
        if(finalComicTimer!==null){clearInterval(finalComicTimer);finalComicTimer=null;}
        sequence.onFinish();
        finalComic.hidden=true;
        return true;
    }
    if(index!==sequence.index){
        sequence.index=index;
        const [panel,caption,description]=sequence.frames[index];
        finalComicArt.style.backgroundPosition=(panel%2*100)+'% '+(Math.floor(panel/2)*50)+'%';
        finalComicArt.setAttribute('aria-label',description);
        finalComicCaption.textContent=caption;
    }
    const local=elapsed%finalComicDuration;
    const alpha=Math.min(1,local/350,(finalComicDuration-local)/350);
    finalComicArt.style.opacity=String(alpha);
    finalComicCaption.style.opacity=String(alpha);
    return true;
}

function showFinalPanel(heading, message, options=[]){
    finalPanel.hidden=false;
    finalHeading.textContent=heading;
    finalText.textContent=message;
    finalActions.replaceChildren();
    finalActions.style.display=options.length?'flex':'none';
    for(const [label,action] of options){
        const btn=document.createElement('button');
        btn.type='button';
        btn.textContent=label;
        btn.className='final-action';
        btn.addEventListener('click',event=>{event.stopPropagation();action();});
        finalActions.appendChild(btn);
    }
    if(document.pointerLockElement && document.exitPointerLock)document.exitPointerLock();
    if(typeof movementKeys!=='undefined')movementKeys.clear();
    document.getElementById('storyMessage').hidden=true;
}

function showFinalChoice(){
    finalBossState='choice';
    finalMonster.setAttribute('visible',true);
    showFinalPanel('What will you do?',
        '',
        [['Offer the gifts',reasonWithFinalMonster],['Fight the creature',fightFinalMonster]]);
    finalText.style.whiteSpace='pre-line';
}

function reasonWithFinalMonster(){
    if(finalBossState!=='choice')return;
    finalBossState='reason';
    finalMonster.setAttribute('visible',true);
    finalSequenceAt=millis();
    finalSequenceStep=0;
    finalMask.setAttribute('visible',true);
    for(const eye of finalEyes)eye.setAttribute('visible',false);
    showFinalPanel('The scarf','You tie the scarf over the monster’s tired eyes, shutting out the painful light.');
}

function fightFinalMonster(){
    if(!['choice','retry'].includes(finalBossState)||guardianTransitionActive()||combatActive())return;
    finalBossState='fight';
    finalPanel.hidden=true;
    startGuardianTransition(()=>{
        finalMonster.setAttribute('visible',false);
        finalOrville.setAttribute('visible',false);
        moveInsideLighthouse({x:finalArenaOrigin.x,y:finalArenaOrigin.y+playerEyeHeight,z:finalArenaOrigin.z});
        aimGuardianTransition({x:0,y:0,z:-1});
        startCombat({
            level:3,boss:true,origin:finalArenaOrigin,arena:true,
            onWin:()=>{
                // The creature no longer obscures the lens: restore light before
                // revealing the lantern room and the consequences of the fight.
                relightFinalBeacon();
                moveInsideLighthouse({x:finalCombatOrigin.x,y:finalRoomY+playerEyeHeight,z:finalCombatOrigin.z});
                aimGuardianTransition({x:-finalCombatOrigin.x,y:0,z:-finalCombatOrigin.z});
                afterGuardianReveal(beginFinalFall);
            },
            onLose:retryFinalFight
        });
    });
}

function retryFinalFight(){
    if(finalBossState!=='fight')return;
    finalBossState='retry';
    finalMonster.setAttribute('visible',true);
    finalOrville.setAttribute('visible',false);
    moveInsideLighthouse({x:finalCombatOrigin.x,y:finalCombatOrigin.y+playerEyeHeight,z:finalCombatOrigin.z});
    aimGuardianTransition({x:-finalCombatOrigin.x,y:0,z:-finalCombatOrigin.z});
    showFinalPanel('The monster still stands','The sea creature overwhelms you. Catch your breath before trying again.',
        [['Fight again',fightFinalMonster],['Return to your choice',showFinalChoice]]);
}

function beginFinalFall(){
    if(finalBossState!=='fight')return;
    finalBossState='fall';
    finalSequenceAt=millis();
    finalSequenceStep=0;
    // Do not let a stalled 3D controller hold the player suspended in midair.
    if(typeof setTimeout==='function'){
        if(finalFallWatchdog!==null)clearTimeout(finalFallWatchdog);
        finalFallWatchdog=setTimeout(enterRevengeComic,finalFallDuration+120);
    }
    relightFinalBeacon();
    finalMonster.setAttribute('visible',false);
    finalGoo.setAttribute('visible',true);
    finalFallStart={x:finalCombatOrigin.x,y:finalRoomY+playerEyeHeight,z:finalCombatOrigin.z};
    finalFallCameraPosition={...finalFallStart};
    if(typeof installWalkingRenderEffect==='function')installWalkingRenderEffect();
    finalPanel.hidden=true;
    movementKeys.clear();
    if(document.pointerLockElement)document.exitPointerLock();
    finalOverlay.style.background='#172d28';
    finalOverlay.style.opacity='.12';
}

function moveFinalFallCamera(position,direction){
    finalFallCameraPosition=position;
    // The authored trajectory owns gravity until the comic covers the scene.
    world.setGravity({strength:.005,maxFallSpeed:.15,floorY:position.y-playerEyeHeight,stepHeight:.5});
    world.setUserPosition(position.x,position.y,position.z);
    syncTeleportCameraPosition(position);
    faceTeleportDirection(direction);
}

function enterRevengeComic(){
    if(finalBossState!=='fall')return;
    if(finalFallWatchdog!==null){clearTimeout(finalFallWatchdog);finalFallWatchdog=null;}
    finalBossState='fallComic';
    finalFallCameraPosition=null;
    finalOverlay.style.opacity='1';
    startFinalComic('revenge',finishGhostEnding);
}

function updateFinalFall(elapsed){
    if(elapsed>=finalFallDuration){enterRevengeComic();return;}
    const spread=1+Math.min(5,elapsed/170);
    finalGoo.setAttribute('scale',{x:spread,y:Math.min(4,1+elapsed/250),z:spread});
    // Rapid push through the open bay, then immediate downward acceleration.
    // There is no slow floating segment between the window and the comic.
    if(elapsed<finalPushDuration){
        const t=Math.max(0,Math.min(1,elapsed/finalPushDuration)),e=t*t;
        moveFinalFallCamera({
            x:finalFallStart.x+(finalWindowDirection.x*14.3-finalFallStart.x)*e,
            y:finalFallStart.y+.5*Math.sin(t*Math.PI),
            z:finalFallStart.z+(finalWindowDirection.z*14.3-finalFallStart.z)*e
        },{x:-finalWindowDirection.x,y:-.2*t,z:-finalWindowDirection.z});
    }else{
        const t=Math.min(1,(elapsed-finalPushDuration)/(finalFallDuration-finalPushDuration));
        moveFinalFallCamera({
            x:finalWindowDirection.x*(14.3+6*t),y:finalFallStart.y-10*t-36*t*t,z:finalWindowDirection.z*(14.3+6*t)
        },{x:-finalWindowDirection.x*.6,y:-.55-1.25*t,z:-finalWindowDirection.z*.6});
        finalOverlay.style.background='#081924';
        finalOverlay.style.opacity=String(Math.max(.12,Math.min(1,(t-.68)/.32)));
    }
}

function finishPeacefulEnding(){
    finalBossState='peaceComic';
    finalMonster.setAttribute('position',{x:4.6,y:finalRoomY+2.1,z:-2.1});
    relightFinalBeacon();
    startFinalComic('mercy',()=>{
        finalBossState='peacefulEnding';
        showFinalPanel('The new keeper','With its eyes shielded and its body wrapped in the blanket, the creature sleeps, holding the teddy bear. You relight the lighthouse and take Orville’s place. The sea is calm at last.',
            [['Play again',()=>window.location.reload()]]);
    });
}

function finishGhostEnding(){
    finalBossState='ghostEnding';
    finalOverlay.style.opacity='0.13';
    finalOverlay.style.background='#20445a';
    finalOrville.setAttribute('position',{x:2.8,y:finalRoomY+1.25,z:2.5});
    finalOrville.setAttribute('visible',true);
    finalGoo.setAttribute('visible',false);
    // Return as a spirit, facing Orville in the now illuminated lantern room.
    const position={x:2.8,y:finalRoomY+playerEyeHeight,z:5.1};
    moveInsideLighthouse(position);
    syncTeleportCameraPosition(position);
    faceTeleportDirection({x:0,y:0,z:-1});
    showFinalPanel('A keeper’s ghost','You fall through the darkness and drown as Orville did. When you open your eyes, your friend is waiting. The lighthouse has claimed another ghost, and you will remain here with the others forever. The light shines again, but you will never leave.',
        [['Play again',()=>window.location.reload()]]);
}

function finalBossCinematicActive(){
    return ['fall','fallComic','peaceComic'].includes(finalBossState);
}

function finalBossLocksMovement(){
    return !['waiting','creatureDialogue','fight'].includes(finalBossState);
}
function finalBossHasEnded(){
    return finalBossState==='peacefulEnding'||finalBossState==='ghostEnding';
}

// Lock both WASD and mouse-look while Orville recounts his death. Aim the
// player outward toward him before the monster is revealed behind them.
function lockFinalOrvilleLook(position){
    const entity=document.getElementById('VRScene').camera?.el;
    const look=entity?.components?.['look-controls'];
    finalOrvilleLookControl=look?{entity,enabled:look.data.enabled}:null;
    if(look)entity.setAttribute('look-controls','enabled',false);
    finalOrvilleLook={x:finalOrvilleAnchor.x-position.x,y:.25,z:finalOrvilleAnchor.z-position.z};
    movementKeys.clear();
    faceTeleportDirection(finalOrvilleLook);
}
function releaseFinalOrvilleLook(){
    if(finalOrvilleLookControl){
        const {entity,enabled}=finalOrvilleLookControl;
        entity.setAttribute('look-controls','enabled',enabled);
    }
    finalOrvilleLookControl=null;finalOrvilleLook=null;
    movementKeys.clear();
}
function finalPlayerFacingCreature(position){
    const camera=document.getElementById('VRScene').camera;
    if(!camera)return false;
    const forward=camera.getWorldDirection(new AFRAME.THREE.Vector3());
    const dx=finalCreatureAnchor.x-position.x,dz=finalCreatureAnchor.z-position.z;
    return (forward.x*dx+forward.z*dz)/Math.max(.001,Math.hypot(dx,dz))>.72;
}
function faceFinalMonsterTowardOrville(){
    finalMonster.setAttribute('rotation',{x:0,y:Math.atan2(finalOrvilleAnchor.x-finalCreatureAnchor.x,
        finalOrvilleAnchor.z-finalCreatureAnchor.z)*180/Math.PI,z:0});
}
function updateFinalBoss(position){
    if(!finalMonster)return;
    const now=millis();
    if(finalOrvilleLook)faceTeleportDirection(finalOrvilleLook);
    if(finalBeaconLit && finalBeam)finalBeam.setAttribute('rotation',{x:0,y:now*.035,z:0});
    if(updateFinalComic(now))return;
    if(finalBossState==='fall'){
        updateFinalFall(now-finalSequenceAt);
        return;
    }
    // Orville and the creature occupy different phases; they never speak over
    // each other or coexist in the introduction.
    if(finalOrville && finalOrvilleReveal){
        const showOrville=['waiting','orvilleDialogue','orvilleDeparting','ghostEnding'].includes(finalBossState);
        const visible=showOrville && finalOrville.getAttribute('visible')!==false &&
            Math.abs(position.y-playerEyeHeight-finalRoomY)<1.5;
        if(showOrville && finalBossState!=='ghostEnding'){
            finalOrville.setAttribute('position',{x:finalOrvilleAnchor.x,
                y:finalRoomY+1.25+Math.sin(now/950)*.1,z:finalOrvilleAnchor.z});
        }
        updateGhostReveal(finalOrville,finalOrvilleReveal,document.getElementById('VRScene'),now/1000,visible,.5);
        if(visible && finalBossState==='orvilleDeparting'){
            const fade=Math.max(0,1-(now-finalOrvilleDepartedAt)/finalOrvilleFadeDuration);
            finalOrville.object3D.traverse(mesh=>{
                if(!mesh.isMesh || !mesh.material)return;
                for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material]))material.opacity*=fade;
            });
        }
    }
    const onLanternFloor=Math.abs(position.y-playerEyeHeight-finalRoomY)<1.3 && Math.hypot(position.x,position.z)<11;
    if(finalBossState==='waiting'){
        if(!onLanternFloor || !['teddy','scarf','blanket'].every(hasToken))return;
        const radial=position.x*finalWindowDirection.x+position.z*finalWindowDirection.z;
        if(radial<2.5 || radial>6.35 || Math.hypot(position.x-finalOrvilleAnchor.x,position.z-finalOrvilleAnchor.z)>3.4 || npcDialogueActive())return;
        if(showNPCDialogue(finalIntroduction.filter(line=>line[0]==='Orville'),()=>{
            finalBossState='orvilleDeparting';
            finalOrvilleDepartedAt=millis();
        })){
            finalBossState='orvilleDialogue';
            lockFinalOrvilleLook(position);
            finalOrville.setAttribute('rotation',{x:0,y:Math.atan2(position.x-finalOrvilleAnchor.x,position.z-finalOrvilleAnchor.z)*180/Math.PI,z:0});
        }
    }else if(finalBossState==='orvilleDeparting'){
        if(now-finalOrvilleDepartedAt>=finalOrvilleFadeDuration){
            finalOrville.setAttribute('visible',false);
            faceFinalMonsterTowardOrville();
            finalMonster.setAttribute('visible',true);
            finalBossState='creatureWaiting';
            finalCreatureReadyAt=now+500;
            if(typeof playFinalCreatureGrowl==='function')playFinalCreatureGrowl();
            releaseFinalOrvilleLook();
        }
    }else if(finalBossState==='creatureWaiting'){
        if(!onLanternFloor)return;
        if(now<finalCreatureReadyAt || npcDialogueActive() || !finalPlayerFacingCreature(position)){
            document.getElementById('storyPrompt').textContent='Turn around.';
            return;
        }
        document.getElementById('storyPrompt').textContent='';
        if(showNPCDialogue(finalIntroduction.filter(line=>line[0]==='Creature'),showFinalChoice,{
            id:'final-creature',
            anchor:{x:finalCreatureAnchor.x,y:finalRoomY+playerEyeHeight,z:finalCreatureAnchor.z},
            range:8,resumeRange:7,valid:()=>finalBossState==='creatureDialogue'
        }))finalBossState='creatureDialogue';
    }else if(finalBossState==='reason'){
        const elapsed=now-finalSequenceAt;
        if(elapsed>=2300 && finalSequenceStep===0){
            finalSequenceStep=1;
            finalBlanket.setAttribute('visible',true);
            showFinalPanel('The blanket','You wrap the shivering creature in the blanket.');
        }
        if(elapsed>=4800 && finalSequenceStep===1){
            finalSequenceStep=2;
            finalTeddy.setAttribute('visible',true);
            showFinalPanel('The teddy bear','You give the creature the teddy bear. Its tentacles relax and the lantern is uncovered.');
        }
        if(elapsed>=7300 && finalSequenceStep===2)finishPeacefulEnding();
    }
}
