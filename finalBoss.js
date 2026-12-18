// Lantern room confrontation and its two mutually exclusive outcomes.
const finalRoomY = 40.5;
let finalBossState = 'waiting';
let finalOrvilleReveal,finalOrvilleSprite,finalOrvilleTarget,finalOrvilleOpacity=0;
const finalWindowAngle=(lanternBrokenBay+.5)*Math.PI/4;
const finalWindowDirection={x:Math.cos(finalWindowAngle),z:Math.sin(finalWindowAngle)};
// Stand just inside the balcony's outer railing (radius 11.65).
const finalOrvilleAnchor={x:finalWindowDirection.x*11.0,z:finalWindowDirection.z*11.0};
let finalOrvilleSeen=false;
let finalOrvilleLook=null,finalOrvilleLookControl=null;
const finalCreatureAnchor={x:0,z:0};
// Expand across the lantern room, not through its roof. Keep the previous
// sleeping proportions and original tentacle geometry for the peaceful ending.
const finalMonsterScale=2.05,finalMonsterVerticalScale=1.55,finalMonsterHeight=4;
const finalSleepingScale=1.5,finalSleepingVerticalScale=.8;
const finalAwakeHeadPitch=32;
const finalSleepingPosition={x:4.6,y:finalRoomY+2.15,z:-2.1};
const finalTentacles=[];
// Shared anatomy, used by both the tower creature and its arena counterpart.
// Coordinates describe the unscaled model, independent of combat hitboxes.
const finalCreatureSkin='#365550';
const finalCreatureHeadParts=[
    [0,0,0,1.65,1.65,1.35,finalCreatureSkin],
    [0,-.7,.85,1.15,.57,.75,'#51726a']
];
const finalCreatureEyeParts=[-1,1].flatMap(side=>[
    [side*.58,.25,1.18,.37,.28,.21,'#d3d0a5'],
    [side*.58,.25,1.36,.10,.22,.06,'#142526']
]);
const finalTentacleAwakeRadius=.29,finalTentacleAwakeTip=.30;
function finalTentacleColor(i){return i%2?'#3d645d':'#45665c';}

let finalLensGoo=null;
let finalOrvilleDepartedAt=0,finalCreatureReadyAt=0;
const finalOrvilleFadeDuration=1250;
let finalMonster, finalMonsterHead, finalOrville, finalEyes = [], finalMask, finalBlanket, finalTeddy;
let finalBeacon, finalBeam, finalGoo, finalFallStart;
let finalDawnAt=null;
const finalDawnDuration=8000;
let finalBeaconLit=false,finalFallCameraPosition=null,finalFallCameraDirection=null;
let finalReunion=[],finalWakeAt=0,finalWakeTimer=null,finalFallTimer=null;
let finalComic,finalComicArt,finalComicCaption,finalComicSequence=null;
let finalFallWatchdog=null,finalComicTimer=null;
const finalCollapseDuration=2600,finalPushDuration=1050,finalDropDuration=1800;
const finalFallDuration=finalCollapseDuration+finalPushDuration+finalDropDuration;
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
    finalMonster = finalShape(scene,'a-entity',{
        position:{x:finalCreatureAnchor.x,y:finalRoomY+finalMonsterHeight,z:finalCreatureAnchor.z},
        scale:{x:finalMonsterScale,y:finalMonsterVerticalScale,z:finalMonsterScale},visible:false
    });
    const T = AFRAME.THREE;
    // Nod the face toward the floor-level player. The arms and the full
    // body's yaw remain in place rather than tilting through the floor.
    finalMonsterHead=finalShape(finalMonster,'a-entity',{rotation:{x:finalAwakeHeadPitch,y:0,z:0}});
    for(const part of finalCreatureHeadParts)finalSoftShape(finalMonsterHead,...part);
    for(const part of finalCreatureEyeParts)finalEyes.push(finalSoftShape(finalMonsterHead,...part));
    // Eight thicker arms curl outward almost to the lantern-room windows.
    // Morph back to the original tubes as the creature settles into sleep.
    for(let i=0;i<8;i++){
        const sleeping=finalTentaclePoints(i,false),awake=finalTentaclePoints(i,true),curled=finalTentacleCurlPoints(i);
        const curve=points=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p.x,p.y,p.z)));
        const tube=new T.TubeGeometry(curve(sleeping),20,.19,7,false);
        const expanded=new T.TubeGeometry(curve(awake),20,finalTentacleAwakeRadius,7,false);
        const moving=new T.TubeGeometry(curve(curled),20,finalTentacleAwakeRadius,7,false);
        tube.morphAttributes.position=[expanded.attributes.position,moving.attributes.position];
        tube.morphAttributes.normal=[expanded.attributes.normal,moving.attributes.normal];
        const holder=finalShape(finalMonster,'a-entity',{});
        const mesh=new T.Mesh(tube,new T.MeshStandardMaterial({color:finalTentacleColor(i),roughness:.65}));
        holder.setObject3D('mesh',mesh);
        const awakeTip=awake.at(-1),sleepingTip=sleeping.at(-1);
        const tip=finalSoftShape(finalMonster,awakeTip.x,awakeTip.y,awakeTip.z,finalTentacleAwakeTip,finalTentacleAwakeTip,finalTentacleAwakeTip,finalCreatureSkin);
        finalTentacles.push({mesh,tip,awakeTip,sleepingTip,curledTip:curled.at(-1),index:i});
        // Include the expanded geometry when evaluating visibility.
        mesh.frustumCulled=false;
    }
    setFinalTentacleExpansion(1);
    // A scarf becomes the monster's sleep mask; toys appear during the peaceful sequence.
    finalMask=storyBox(finalMonsterHead,0,0.25,1.32,1.8,0.53,0.32,'#9b4847');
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
    finalOrville=finalShape(scene,'a-entity',{position:{x:finalOrvilleAnchor.x,y:finalRoomY+.12,z:finalOrvilleAnchor.z},visible:false});
    const orvilleFallback=finalShape(finalOrville,'a-entity',{position:'0 1.13 0'});
    finalOrvilleReveal=createGhostReveal();
    finalOrville.object3D.visible=false;
    const ghostMaterial={shader:'flat',color:'#cad6d0',transparent:true,opacity:0.65,depthWrite:false};
    const head=finalSoftShape(orvilleFallback,0,0.78,0,0.33,0.36,0.3,'#cad6d0');
    head.setAttribute('material',ghostMaterial);
    const coat=finalShape(orvilleFallback,'a-cone',{position:'0 -0.05 0','radius-bottom':0.62,'radius-top':0.25,height:1.3,material:ghostMaterial});
    coat.setAttribute('material',ghostMaterial);
    for(let side of [-1,1])
        finalSoftShape(orvilleFallback,side*0.12,0.83,0.27,0.04,0.07,0.025,'#35484a');
    finalShape(orvilleFallback,'a-box',{position:'0 1.04 0',width:0.68,height:0.13,depth:0.65,color:'#536c72'});

    finalOrvilleSprite=attachGhostSprite(finalOrville,'orville',false,orvilleFallback);
    finalOrvilleTarget=addStoryTarget(finalOrville,()=>beginFinalOrvilleTalk(world.getUserPosition()),'Click to interact',3.8);
    finalOrvilleTarget.enabled=false;

    // Before the reveal, the bulb itself looks completely invaded by slime.
    // The irregular, wet lobes sit inside the lens rings rather than outside.
    finalLensGoo=buildFinalLensGoo(scene);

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
    finalGoo=finalShape(scene,'a-entity',{position:{x:finalWindowDirection.x*2,y:finalRoomY+0.04,z:finalWindowDirection.z*2},visible:false});
    for(let i=0;i<7;i++){
        const angle=i*Math.PI*2/7;
        finalSoftShape(finalGoo,Math.cos(angle)*0.7,0,Math.sin(angle)*0.7,0.8,0.10,0.65,'#42644a');
    }
    setupFinalPanel();
}

function buildFinalLensGoo(scene){
    const root=finalShape(scene,'a-entity',{position:{x:0,y:43.94,z:0}});
    function glob(x,y,z,sx,sy,sz,color){
        const part=finalSoftShape(root,x,y,z,sx,sy,sz,color);
        part.setAttribute('material',{color,roughness:.23,metalness:.08,
            emissive:'#163b22',emissiveIntensity:.13});
        return part;
    }
    glob(0,0,0,1.59,1.38,1.59,'#365e3d');
    for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        glob(Math.cos(a)*1.08,.12*Math.sin(i*2.1),Math.sin(a)*1.08,
            .48,.85+.14*Math.sin(i*1.8),.48,i%2?'#436a43':'#2c5338');
        // Surface bubbles give the lens a viscous, organic texture.
        glob(Math.cos(a+.23)*1.43,.47*Math.cos(i*2.2),Math.sin(a+.23)*1.43,
            .15,.21,.15,'#5a8050');
    }
    return root;
}
function clearFinalLensGoo(){
    if(finalLensGoo)finalLensGoo.setAttribute('visible',false);
}
function finalTentaclePoints(index,awake){
    const a=index*Math.PI/4,points=[];
    for(let j=0;j<8;j++){
        const t=j/7,curl=a+(awake?.90:.72)*Math.sin(t*Math.PI);
        // Attach under the head, below the eyes even when the face tilts down.
        // Taper the adjustment along the arm so its reach and tip height stay unchanged.
        const rootWeight=(1-t)*(1-t);
        const r=.93+(awake?2.35:2.15)*t-.18*rootWeight;
        const y=-.5-(awake?1.78:2.08)*Math.sin(t*Math.PI/2)-.68*rootWeight;
        points.push({x:Math.cos(curl)*r,y,z:Math.sin(curl)*r});
    }
    return points;
}
// Curl each arm a little from its fixed base, with a tiny lift at the tip.
// The radial reach is unchanged, so the arms stay inside the lantern room.
function finalTentacleCurlPoints(index){
    return finalTentaclePoints(index,true).map((p,j)=>{
        const t=j/7,angle=(index%2?1:-1)*.10*t*t;
        return {x:p.x*Math.cos(angle)-p.z*Math.sin(angle),
            y:p.y+.065*t*t,z:p.x*Math.sin(angle)+p.z*Math.cos(angle)};
    });
}
function finalTentacleMotion(now,index){
    const frequency=.00125+(index%3)*.00017;
    return .5+.5*Math.sin(now*frequency+index*1.83);
}
function setFinalTentacleExpansion(amount,now=null,motion=1){
    for(const {mesh,tip,awakeTip,sleepingTip,curledTip,index} of finalTentacles){
        const curl=now===null || !curledTip?0:motion*finalTentacleMotion(now,index);
        // Blend the two awake shapes while preserving the separate sleep morph.
        mesh.morphTargetInfluences[0]=amount*(1-curl);
        mesh.morphTargetInfluences[1]=amount*curl;
        const mix=(a,b)=>a+(b-a)*amount;
        const curlAxis=axis=>awakeTip[axis]+((curledTip||awakeTip)[axis]-awakeTip[axis])*curl;
        tip.setAttribute('position',{x:mix(sleepingTip.x,curlAxis('x')),y:mix(sleepingTip.y,curlAxis('y')),z:mix(sleepingTip.z,curlAxis('z'))});
        const radius=.2+.1*amount;
        tip.setAttribute('scale',{x:radius,y:radius,z:radius});
    }
}
function breatheFinalMonster(now,strength=1){
    if(!finalMonsterHead)return;
    // A roughly five-second asymmetric breath, small enough that the beacon
    // and floor-aligned arms never bob with the head.
    const wave=Math.sin(now*.0012),breath=(wave*.8+Math.sin(now*.0024-.4)*.2)*strength;
    finalMonsterHead.setAttribute('scale',{x:1+.026*breath,y:1+.018*breath,z:1+.033*breath});
}
function animateFinalMonsterIdle(now){
    breatheFinalMonster(now);
    setFinalTentacleExpansion(1,now);
}
function settleFinalMonster(progress){
    const t=Math.max(0,Math.min(1,progress)),e=t*t*(3-2*t);
    const mix=(a,b)=>a+(b-a)*e;
    finalMonster.setAttribute('scale',{x:mix(finalMonsterScale,finalSleepingScale),
        y:mix(finalMonsterVerticalScale,finalSleepingVerticalScale),z:mix(finalMonsterScale,finalSleepingScale)});
    finalMonster.setAttribute('position',{x:mix(finalCreatureAnchor.x,finalSleepingPosition.x),
        y:mix(finalRoomY+finalMonsterHeight,finalSleepingPosition.y),z:mix(finalCreatureAnchor.z,finalSleepingPosition.z)});
    setFinalTentacleExpansion(1-e,millis(),1-e);
    breatheFinalMonster(millis(),1-e);
    if(finalMonsterHead)finalMonsterHead.setAttribute('rotation',{x:finalAwakeHeadPitch*(1-e),y:0,z:0});
}
function resetFinalMonsterPose(){
    finalMonster.setAttribute('scale',{x:finalMonsterScale,y:finalMonsterVerticalScale,z:finalMonsterScale});
    setFinalTentacleExpansion(1);
    breatheFinalMonster(0,0);
    if(finalMonsterHead)finalMonsterHead.setAttribute('rotation',{x:finalAwakeHeadPitch,y:0,z:0});
    finalMonster.setAttribute('position',{x:finalCreatureAnchor.x,y:finalRoomY+finalMonsterHeight,z:finalCreatureAnchor.z});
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
    clearFinalLensGoo();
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
    finalPanel.classList.toggle('peaceful',finalBossIsPeaceful());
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
    if(!finalBossIsPeaceful() && document.pointerLockElement && document.exitPointerLock)document.exitPointerLock();
    if(typeof movementKeys!=='undefined')movementKeys.clear();
    document.getElementById('storyMessage').hidden=true;
}

function showFinalChoice(){
    finalBossState='choice';
    clearFinalLensGoo();
    finalMonster.setAttribute('visible',true);
    showFinalPanel('What will you do?',
        '',
        [['Provide peace offerings',reasonWithFinalMonster],['Battle the creature',fightFinalMonster]]);
    finalText.style.whiteSpace='pre-line';
}

function reasonWithFinalMonster(){
    if(finalBossState!=='choice')return;
    clearFinalLensGoo();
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
                // Return facing the wounded monster, before the collapse, so
                // relighting and the spreading pool happen visibly on screen.
                finalMonster.setAttribute('visible',true);
                resetFinalMonsterPose();
                clearFinalLensGoo();
                faceFinalMonsterTowardOrville();
                finalGoo.setAttribute('visible',false);
                moveInsideLighthouse({x:finalCombatOrigin.x,y:finalRoomY+playerEyeHeight,z:finalCombatOrigin.z});
                aimGuardianTransition({x:-finalWindowDirection.x,y:.65,z:-finalWindowDirection.z});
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
    // The player remains inside, facing the wounded monster. Reveal the
    // beacon only after the room has faded in; the pool starts small.
    finalMonster.setAttribute('visible',true);
    resetFinalMonsterPose();
    clearFinalLensGoo();
    faceFinalMonsterTowardOrville();
    finalGoo.setAttribute('visible',false);
    finalGoo.setAttribute('scale',{x:.35,y:.6,z:.35});
    finalFallStart={x:finalCombatOrigin.x,y:finalRoomY+playerEyeHeight,z:finalCombatOrigin.z};
    finalFallCameraPosition={...finalFallStart};
    finalFallCameraDirection={x:-finalWindowDirection.x,y:.65,z:-finalWindowDirection.z};
    // Drive the push from an independent clock as well as the normal draw loop.
    // Camera ownership persists until the comic completely covers the scene.
    if(typeof setInterval==='function'){
        if(finalFallTimer!==null)clearInterval(finalFallTimer);
        finalFallTimer=setInterval(()=>{if(finalBossState==='fall')updateFinalFall(millis()-finalSequenceAt);},16);
    }
    if(typeof installWalkingRenderEffect==='function')installWalkingRenderEffect();
    finalPanel.hidden=true;
    movementKeys.clear();
    if(document.pointerLockElement)document.exitPointerLock();
    finalOverlay.style.background='#172d28';
    finalOverlay.style.opacity='0';
    moveFinalFallCamera(finalFallStart,finalFallCameraDirection,true);
}

function moveFinalFallCamera(position,direction,commitPlayer=false){
    finalFallCameraPosition=position;finalFallCameraDirection=direction;
    // The flight is an optical-camera animation, not repeated physics
    // teleports. Commit the real player only at the start and the reunion.
    if(commitPlayer){
        world.setGravity({strength:.005,maxFallSpeed:.15,floorY:position.y-playerEyeHeight,stepHeight:.5});
        world.setUserPosition(position.x,position.y,position.z);
    }
    syncTeleportCameraPosition(position);
    faceTeleportDirection(direction);
}

function enterRevengeComic(){
    if(finalBossState!=='fall')return;
    if(finalFallWatchdog!==null){clearTimeout(finalFallWatchdog);finalFallWatchdog=null;}
    if(finalFallTimer!==null){clearInterval(finalFallTimer);finalFallTimer=null;}
    finalBossState='fallComic';
    relightFinalBeacon();
    finalMonster.setAttribute('visible',false);
    finalOverlay.style.opacity='1';
    startFinalComic('revenge',finishGhostEnding);
}

function updateFinalFall(elapsed){
    if(elapsed>=finalFallDuration){
        // Complete the optical trajectory before the comic covers the view.
        moveFinalFallCamera({x:finalWindowDirection.x*25,y:1.65,z:finalWindowDirection.z*25},
            {x:-finalWindowDirection.x*.35,y:-1,z:-finalWindowDirection.z*.35});
        enterRevengeComic();return;
    }
    const inward={x:-finalWindowDirection.x,y:.12,z:-finalWindowDirection.z};
    // Let the last growl build tension 700 ms before the goo hits.
    // The render loop and cinematic timer share this one-shot guard.
    if(elapsed>=finalCollapseDuration-700 && finalSequenceStep===0){
        finalSequenceStep=1;
        if(typeof playFinalCreatureGrowl==='function')playFinalCreatureGrowl();
    }
    if(elapsed<finalCollapseDuration){
        // 0–2.6 s: show the beacon relighting and the sea monster visibly
        // sinking into an expanding, low-lying puddle. No player displacement.
        if(elapsed>=300 && !finalBeaconLit)relightFinalBeacon();
        const melt=Math.max(0,Math.min(1,(elapsed-250)/1250));
        const smooth=melt*melt*(3-2*melt);
        finalMonster.setAttribute('scale',{x:finalMonsterScale*(1+.35*smooth),y:finalMonsterVerticalScale*(1-.94*smooth),z:finalMonsterScale*(1+.35*smooth)});
        finalMonster.setAttribute('position',{x:finalCreatureAnchor.x,y:finalRoomY+.26+(finalMonsterHeight-.26)*(1-smooth),z:finalCreatureAnchor.z});
        finalMonster.setAttribute('visible',melt<1);
        const pooled=elapsed>=480;
        finalGoo.setAttribute('visible',pooled);
        const spread=Math.max(.35,Math.min(3.45,.35+(elapsed-480)/1800*3.1));
        finalGoo.setAttribute('scale',{x:spread,y:.74,z:spread});
        // As the goo nears the player, glance down to show it on the floor.
        moveFinalFallCamera(finalFallStart,{x:inward.x,y:.65-.99*smooth,z:inward.z});
        return;
    }
    // 2.6–3.65 s: thrown backwards through the opening and over the balcony.
    // Keep the collapsing monster and receding light in view.
    const flight=elapsed-finalCollapseDuration;
    finalMonster.setAttribute('visible',false);
    finalGoo.setAttribute('visible',true);
    if(flight<finalPushDuration){
        const t=Math.max(0,Math.min(1,flight/finalPushDuration)),e=t*t;
        finalGoo.setAttribute('scale',{x:3.45+t*3,y:.74+.5*Math.sin(t*Math.PI),z:3.45+t*3});
        moveFinalFallCamera({
            x:finalFallStart.x+(finalWindowDirection.x*14.3-finalFallStart.x)*e,
            y:finalFallStart.y+.5*Math.sin(t*Math.PI),
            z:finalFallStart.z+(finalWindowDirection.z*14.3-finalFallStart.z)*e
        },{x:inward.x,y:-.34+.48*t,z:inward.z});
        finalOverlay.style.background='#172d28';
        finalOverlay.style.opacity=String(.16*Math.sin(t*Math.PI));
        return;
    }
    // 3.65–5.45 s: continue straight into accelerated downward flight.
    // No ordinary movement, collision, or floor gravity can stop this pose.
    const t=Math.min(1,(flight-finalPushDuration)/finalDropDuration);
    moveFinalFallCamera({
        x:finalWindowDirection.x*(14.3+10.7*t),
        y:finalFallStart.y-(finalFallStart.y-1.65)*(.12*t+.88*t*t),
        z:finalWindowDirection.z*(14.3+10.7*t)
    },{x:inward.x*(1-.65*t),y:.14-1.45*t,z:inward.z*(1-.65*t)});
    finalOverlay.style.background='#081924';
    finalOverlay.style.opacity=String(Math.max(0,Math.min(1,(t-.80)/.20)));
}

function finishPeacefulEnding(){
    finalBossState='peaceComic';
    settleFinalMonster(1);
    relightFinalBeacon();
    startFinalComic('mercy',()=>{
        finalBossState='peacefulEnding';
        finalDawnAt=millis();
        finalFallCameraPosition=null;finalFallCameraDirection=null;
        finalOverlay.style.opacity='0';
        document.getElementById('arrivalCover').hidden=true;
        document.getElementById('storyPrompt').textContent='';
        document.getElementById('storyMessage').hidden=true;
        document.getElementById('inventoryHUD').hidden=true;
        // Restore the scene immediately before the comic is dismissed.
        if(typeof updateLighting==='function')updateLighting(world.getUserPosition());
        showFinalPanel('The new keeper','With its eyes shielded and its body wrapped in the blanket, the creature sleeps, holding the teddy bear. You relight the lighthouse and take Orville’s place. The sea is calm at last.',
            [['Play again',()=>window.location.reload()]]);
    });
}

// A silent reunion on the rocks beside the keeper's body. These four sprites
// are independent of the upstairs NPCs and never start a second puzzle.
function buildFinalReunion(scene,position){
    if(finalReunion.length)return;
    const characters=[
        {kind:'child',x:position.x-2.65,z:position.z+4.65},
        {kind:'hannah',x:position.x-.95,z:position.z+4.9},
        {kind:'orville',x:position.x+.9,z:position.z+4.85},
        {kind:'seal',x:position.x+2.65,z:position.z+4.45}
    ];
    for(const c of characters){
        const y=groundHeight(c.x,c.z);
        const root=finalShape(scene,'a-entity',{position:{x:c.x,y:y+.08,z:c.z},
            rotation:{x:0,y:Math.atan2(position.x-c.x,position.z-c.z)*180/Math.PI,z:0}});
        // No scarf for Hannah once she has gifted it.
        const sprite=attachGhostSprite(root,c.kind,false);
        finalReunion.push({...c,y,root,sprite});
    }
}
function updateFinalReunion(now){
    for(const ghost of finalReunion){
        ghost.root.setAttribute('position',{x:ghost.x,y:ghost.y+.12+Math.sin(now*.0018+ghost.x)*.055,z:ghost.z});
        updateGhostSprite(ghost.sprite,now);
    }
}
function finishGhostEnding(){
    finalBossState='ghostWake';
    finalPanel.hidden=true;
    finalOverlay.style.opacity='0';
    finalOrville.setAttribute('visible',false);
    finalGoo.setAttribute('visible',false);
    finalMonster.setAttribute('visible',false);
    // Cover the teleport before the comic is dismissed.
    const cover=document.getElementById('arrivalCover');
    cover.hidden=false;cover.style.background='transparent';cover.style.opacity='1';
    document.getElementById('arrivalText').hidden=true;
    document.getElementById('arrivalEyeMask').removeAttribute('hidden');
    document.getElementById('arrivalEyePath').setAttribute('d',openingEyePath(0));
    updateWakingFocus(0);
    const x=corpseSite.x,z=corpseSite.z-6.4;
    const position={x,y:groundHeight(x,z)+playerEyeHeight,z};
    playerInside=false;
    buildFinalReunion(document.getElementById('VRScene'),position);
    moveFinalFallCamera(position,{x:0,y:.06,z:1},true);
    if(typeof lantern!=='undefined' && lantern)lantern.setAttribute('visible',false);
    if(typeof updateLighting==='function')updateLighting(position);
    finalWakeAt=millis();
    if(typeof setInterval==='function'){
        if(finalWakeTimer!==null)clearInterval(finalWakeTimer);
        finalWakeTimer=setInterval(()=>updateFinalGhostWake(millis()),33);
    }
}
function updateFinalGhostWake(now){
    if(finalBossState!=='ghostWake')return;
    const elapsed=Math.max(0,now-finalWakeAt);
    updateFinalReunion(now);
    document.getElementById('arrivalEyePath').setAttribute('d',openingEyePath(openingEyeAmount(elapsed)));
    updateWakingFocus(elapsed);
    if(elapsed<openingFadeMs)return;
    if(finalWakeTimer!==null){clearInterval(finalWakeTimer);finalWakeTimer=null;}
    document.getElementById('arrivalCover').hidden=true;
    finalBossState='ghostEnding';
    finalOverlay.style.background='#20445a';
    finalOverlay.style.opacity='.08';
    showFinalPanel('A keeper’s ghost','When you open your eyes, the island is silent. Orville, Hannah, the child and the seal are waiting for you. The light shines again, but you will never leave.',
        [['Play again',()=>window.location.reload()]]);
}
function finalBossCinematicActive(){
    return ['fall','fallComic','ghostWake','ghostEnding','peaceComic'].includes(finalBossState);
}

function finalBossLocksMovement(){
    return !['waiting','creatureDialogue','fight','peacefulEnding'].includes(finalBossState);
}
function finalBossIsPeaceful(){return finalBossState==='peacefulEnding';}
function peacefulDawnAmount(now=millis()){
    if(!finalBossIsPeaceful())return 0;
    if(finalDawnAt===null)return 1;
    const t=Math.max(0,Math.min(1,(now-finalDawnAt)/finalDawnDuration));
    return t*t*(3-2*t);
}
function finalBossGhostReunion(){return ['ghostWake','ghostEnding'].includes(finalBossState);}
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
function finalPlayerLookingAt(position,anchor,threshold=.72){
    const camera=document.getElementById('VRScene').camera;
    if(!camera)return false;
    const forward=camera.getWorldDirection(new AFRAME.THREE.Vector3());
    const dx=anchor.x-position.x,dz=anchor.z-position.z;
    return (forward.x*dx+forward.z*dz)/Math.max(.001,Math.hypot(dx,dz))>threshold;
}
function finalPlayerFacingCreature(position){
    return finalPlayerLookingAt(position,finalCreatureAnchor);
}
function spotFinalOrville(position){
    if(finalOrvilleSeen || finalOrvilleOpacity<.12 || finalBossState!=='waiting' ||
        Math.abs(position.y-playerEyeHeight-finalRoomY)>1.3 || npcDialogueActive())return false;
    const dx=finalOrvilleAnchor.x-position.x,dz=finalOrvilleAnchor.z-position.z;
    const distance=Math.hypot(dx,dz);
    if(distance>11 || !finalPlayerLookingAt(position,finalOrvilleAnchor,.77))return false;
    // Don't discover the spirit through the central opaque beacon pedestal.
    const t=Math.max(0,Math.min(1,-(position.x*dx+position.z*dz)/Math.max(.001,distance*distance)));
    if(Math.hypot(position.x+dx*t,position.z+dz*t)<1.85)return false;
    finalOrvilleSeen=true;
    storyMessage('Orville! Is that you?!',4000);
    return true;
}
function faceFinalMonsterTowardOrville(){
    finalMonster.setAttribute('rotation',{x:0,y:Math.atan2(finalOrvilleAnchor.x-finalCreatureAnchor.x,
        finalOrvilleAnchor.z-finalCreatureAnchor.z)*180/Math.PI,z:0});
}
function canTalkToFinalOrville(position){
    if(finalBossState!=='waiting' || finalOrvilleOpacity<.085 || npcDialogueActive() || !['teddy','scarf','blanket'].every(hasToken))return false;
    const radial=position.x*finalWindowDirection.x+position.z*finalWindowDirection.z;
    return Math.abs(position.y-playerEyeHeight-finalRoomY)<1.3 && radial>=7.55 && radial<=10.8 &&
        Math.hypot(position.x-finalOrvilleAnchor.x,position.z-finalOrvilleAnchor.z)<3.4;
}
function beginFinalOrvilleTalk(position){
    if(!canTalkToFinalOrville(position))return false;
    if(!showNPCDialogue(finalIntroduction.filter(line=>line[0]==='Orville'),()=>{
        finalBossState='orvilleDeparting';finalOrvilleDepartedAt=millis();
    }))return false;
    finalBossState='orvilleDialogue';
    if(finalOrvilleTarget)finalOrvilleTarget.enabled=false;
    document.getElementById('storyPrompt').textContent='';
    lockFinalOrvilleLook(position);
    return true;
}
function updateFinalBoss(position){
    if(!finalMonster)return;
    const now=millis();
    if(finalOrvilleLook)faceTeleportDirection(finalOrvilleLook);
    if(finalBeaconLit && finalBeam)finalBeam.setAttribute('rotation',{x:0,y:now*.035,z:0});
    if(updateFinalComic(now))return;
    if(finalBossState==='ghostWake'){updateFinalGhostWake(now);return;}
    if(finalBossState==='ghostEnding'){updateFinalReunion(now);return;}
    if(finalBossState==='fall'){
        updateFinalFall(now-finalSequenceAt);
        return;
    }
    // Orville and the creature occupy different phases; they never speak over
    // each other or coexist in the introduction.
    if(finalOrville && finalOrvilleReveal){
        const showOrville=['waiting','orvilleDialogue','orvilleDeparting'].includes(finalBossState);
        // Do not use the previous frame's visibility as a condition for
        // visibility now: the off-floor hidden state must not latch forever.
        const visible=showOrville && Math.abs(position.y-playerEyeHeight-finalRoomY)<1.5;
        if(finalOrville.getAttribute('visible')!==visible)finalOrville.setAttribute('visible',visible);
        if(showOrville && finalBossState!=='ghostEnding'){
            finalOrville.setAttribute('position',{x:finalOrvilleAnchor.x,
                y:finalRoomY+.12+Math.sin(now/950)*.07,z:finalOrvilleAnchor.z});
            finalOrville.setAttribute('rotation',{x:0,y:Math.atan2(position.x-finalOrvilleAnchor.x,position.z-finalOrvilleAnchor.z)*180/Math.PI,z:0});
            if(typeof updateGhostSprite==='function')updateGhostSprite(finalOrvilleSprite,now);
        }
        finalOrvilleOpacity=updateGhostReveal(finalOrville,finalOrvilleReveal,document.getElementById('VRScene'),now/1000,visible,1.2);
        if(visible && finalBossState==='orvilleDeparting'){
            const fade=Math.max(0,1-(now-finalOrvilleDepartedAt)/finalOrvilleFadeDuration);
            finalOrville.object3D.traverse(mesh=>{
                if(!mesh.isMesh || !mesh.material)return;
                for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material]))material.opacity*=fade;
            });
        }
    }
    const onLanternFloor=Math.abs(position.y-playerEyeHeight-finalRoomY)<1.3 && Math.hypot(position.x,position.z)<11;
    if(onLanternFloor && ['creatureWaiting','creatureDialogue','choice','retry'].includes(finalBossState)){
        animateFinalMonsterIdle(now);
    }
    if(finalBossState==='waiting'){
        if(finalLensGoo){
            const swell=1+Math.sin(now*.0015)*.018;
            finalLensGoo.setAttribute('scale',{x:swell,y:1/swell,z:swell});
        }
        spotFinalOrville(position);
        const nearby=canTalkToFinalOrville(position);
        if(finalOrvilleTarget)finalOrvilleTarget.enabled=nearby;
        if(nearby)document.getElementById('storyPrompt').textContent='Click to interact';
    }else if(finalBossState==='orvilleDeparting'){
        if(now-finalOrvilleDepartedAt>=finalOrvilleFadeDuration){
            finalOrville.setAttribute('visible',false);
            clearFinalLensGoo();
            resetFinalMonsterPose();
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
            range:14,resumeRange:12,valid:()=>finalBossState==='creatureDialogue'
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
        if(finalSequenceStep===2)settleFinalMonster((elapsed-4800)/2500);
        else animateFinalMonsterIdle(now);
        if(elapsed>=7300 && finalSequenceStep===2)finishPeacefulEnding();
    }
}
