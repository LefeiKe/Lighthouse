// Lantern room confrontation and its two mutually exclusive outcomes.
const finalRoomY = 40.5;
let finalBossState = 'waiting';
let finalOrvilleReveal;
let finalMonster, finalOrville, finalEyes = [], finalMask, finalBlanket, finalTeddy;
let finalBeacon, finalBeam, finalGoo, finalFallStart;
let finalPanel, finalHeading, finalText, finalActions, finalOverlay;
let finalSequenceAt = 0, finalSequenceStep = 0;
let finalMissingHintAt = -5000;
const finalCombatOrigin = {x:3.1, y:finalRoomY, z:4.4};

function finalShape(parent, type, attrs) {
    return storyPart(parent, type, attrs);
}

function finalSoftShape(parent,x,y,z,sx,sy,sz,color) {
    return storyEllipsoid(parent,x,y,z,sx,sy,sz,color);
}

function setupFinalBoss() {
    const scene = document.getElementById('VRScene');
    finalMonster = finalShape(scene,'a-entity',{position:{x:0,y:finalRoomY+2.8,z:0.4}});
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
    finalOrville=finalShape(scene,'a-entity',{position:{x:2.8,y:finalRoomY+1.25,z:2.5}});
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
    finalShape(finalBeam,'a-entity',{rotation:'0 90 0',light:{type:'spot',color:'#ffe2a6',intensity:24,distance:95,angle:23,penumbra:0.4}});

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
    finalPanel.style.cssText='position:fixed;z-index:50;bottom:4%;left:50%;transform:translateX(-50%);width:min(680px,86vw);box-sizing:border-box;padding:19px 24px;background:rgba(11,17,20,.94);border:1px solid #857758;color:#f0e0c5;font:17px/1.5 Georgia,serif;text-align:center;box-shadow:0 10px 40px #0009';
    finalHeading=document.createElement('h2');
    finalHeading.style.cssText='margin:0 0 9px;font-size:23px;font-weight:normal;color:#e5ce9a';
    finalText=document.createElement('p');
    finalText.style.cssText='margin:0';
    finalActions=document.createElement('div');
    finalActions.style.cssText='display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:14px';
    finalPanel.append(finalHeading,finalText,finalActions);
    document.body.appendChild(finalPanel);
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
        btn.style.cssText='padding:9px 17px;border:1px solid #a58d62;background:#24322f;color:#f3deb0;font:16px Georgia,serif;cursor:pointer';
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
    showFinalPanel('The lantern room',
        'Choose how to resolve the encounter. Offer the three gifts to comfort the creature, or fight it with your harpoon.',
        [['Reason with the monster',reasonWithFinalMonster],['Fight the monster',fightFinalMonster]]);
    finalText.style.whiteSpace='pre-line';
}

function reasonWithFinalMonster(){
    if(finalBossState!=='choice')return;
    finalBossState='reason';
    finalSequenceAt=millis();
    finalSequenceStep=0;
    finalMask.setAttribute('visible',true);
    for(const eye of finalEyes)eye.setAttribute('visible',false);
    showFinalPanel('The scarf','You tie the scarf over the monster’s tired eyes, shutting out the painful light.');
}

function fightFinalMonster(){
    if(!['choice','retry'].includes(finalBossState))return;
    finalBossState='fight';
    finalPanel.hidden=true;
    finalMonster.setAttribute('visible',false);
    finalOrville.setAttribute('visible',false);
    world.setUserPosition(finalCombatOrigin.x,finalCombatOrigin.y+playerEyeHeight,finalCombatOrigin.z);
    if(typeof movementKeys!=='undefined')movementKeys.clear();
    startCombat({
        level:3,boss:true,origin:finalCombatOrigin,
        onWin:beginFinalFall,
        onLose:retryFinalFight
    });
}

function retryFinalFight(){
    if(finalBossState!=='fight')return;
    finalBossState='retry';
    finalMonster.setAttribute('visible',true);
    finalOrville.setAttribute('visible',true);
    world.setUserPosition(finalCombatOrigin.x,finalCombatOrigin.y+playerEyeHeight,finalCombatOrigin.z);
    showFinalPanel('The monster still stands','The sea creature overwhelms you. Catch your breath before trying again.',
        [['Fight again',fightFinalMonster],['Return to your choice',showFinalChoice]]);
}

function beginFinalFall(){
    if(finalBossState!=='fight')return;
    finalBossState='fall';
    finalSequenceAt=millis();
    finalSequenceStep=0;
    finalMonster.setAttribute('visible',false);
    finalGoo.setAttribute('visible',true);
    const from=world.getUserPosition();
    finalFallStart={x:from.x,y:from.y,z:from.z};
    finalOverlay.style.opacity='0.28';
    showFinalPanel('The sea rises','The monster collapses into sea goo. A sudden surge hurls you toward the broken window.');
}

function finishPeacefulEnding(){
    finalBossState='peacefulEnding';
    finalBeacon.setAttribute('visible',true);
    finalBeacon.setAttribute('light','intensity',20);
    finalMonster.setAttribute('position',{x:4.6,y:finalRoomY+2.1,z:-2.1});
    showFinalPanel('The new keeper','With its eyes shielded and its body wrapped in the blanket, the creature sleeps, holding the teddy bear. You relight the lighthouse and take Orville’s place. The sea is calm at last.',
        [['Play again',()=>window.location.reload()]]);
}

function finishGhostEnding(){
    finalBossState='ghostEnding';
    finalOverlay.style.opacity='0.13';
    finalOverlay.style.background='#20445a';
    finalOrville.setAttribute('visible',true);
    finalGoo.setAttribute('visible',false);
    // Return to the lantern room as a spirit, rather than resetting to the shore.
    world.setUserPosition(2.8,finalRoomY+playerEyeHeight,5.1);
    showFinalPanel('A keeper’s ghost','You fall through the darkness and drown as Orville did. When you open your eyes, your friend is waiting. The lighthouse has claimed another ghost, and you will remain here with the others forever.',
        [['Play again',()=>window.location.reload()]]);
}

function finalBossLocksMovement(){
    return !['waiting','introduction','fight'].includes(finalBossState);
}
function finalBossHasEnded(){
    return finalBossState==='peacefulEnding'||finalBossState==='ghostEnding';
}

function updateFinalBoss(position){
    if(!finalMonster)return;
    const now=millis();
    if(finalOrville && finalOrvilleReveal){
        const visible=!['fight','fall'].includes(finalBossState) &&
            finalOrville.getAttribute('visible')!==false &&
            Math.abs(position.y-playerEyeHeight-finalRoomY)<1.5 &&
            Math.hypot(position.x-2.8,position.z-2.5)<15;
        updateGhostReveal(finalOrville,finalOrvilleReveal,document.getElementById('VRScene'),now/1000,visible,.5);
    }
    if(finalBossState==='waiting'){
        if(position.y<finalRoomY+playerEyeHeight-0.2 || Math.hypot(position.x,position.z)>9)return;
        if(!['teddy','scarf','blanket'].every(hasToken)){
            if(now-finalMissingHintAt>6500){
                storyMessage('There is more to explore.');
                finalMissingHintAt=now;
            }
            return;
        }
        if(Math.hypot(position.x-2.8,position.z-2.5)>5.5 || npcDialogueActive())return;
        finalBossState='introduction';
        showNPCDialogue(finalIntroduction,showFinalChoice,{
            id:'final-introduction',
            anchor:{x:2.8,y:finalRoomY+playerEyeHeight,z:2.5},
            range:7,resumeRange:5.5,valid:()=>finalBossState==='introduction'
        });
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
    }else if(finalBossState==='fall'){
        const elapsed=now-finalSequenceAt;
        const spread=1+Math.min(3,elapsed/450);
        finalGoo.setAttribute('scale',{x:spread,y:1,z:spread});
        // The broken window is the eastern bay around azimuth 22.5 degrees.
        // Animate out through it, then plunge as the screen fades.
        if(elapsed<900){
            const t=Math.min(1,elapsed/900),e=t*t;
            world.setUserPosition(
                finalFallStart.x+(8.7-finalFallStart.x)*e,
                finalFallStart.y+(43.2-finalFallStart.y)*e,
                finalFallStart.z+(3.6-finalFallStart.z)*e);
        }else if(elapsed<2600){
            const t=Math.min(1,(elapsed-900)/1700);
            world.setUserPosition(8.7+10.4*t,43.2-46*t*t,3.6+4.2*t);
        }
        if(elapsed>=800 && finalSequenceStep===0){
            finalSequenceStep=1;
            finalOverlay.style.background='#081924';
            finalOverlay.style.opacity='1';
            showFinalPanel('Beyond the window','You plunge into the cold water beneath the rocks, just as Orville did.');
        }
        if(elapsed>=3100)finishGhostEnding();
    }
    if(finalBossState==='peacefulEnding')finalBeam.setAttribute('rotation',{x:0,y:now*0.035,z:0});
    if(finalBossState==='choice'||finalBossState==='waiting'||finalBossState==='retry')
        finalOrville.setAttribute('position',{x:2.8,y:finalRoomY+1.25+Math.sin(now/950)*0.1,z:2.5});
}
