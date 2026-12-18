const fs=require('fs'),vm=require('vm'),assert=require('assert');
let clock=0;
const prompt={textContent:''},look={data:{enabled:true}},cameraEntity={components:{'look-controls':look},setAttribute(k,p,v){look.data.enabled=v}};
const camera={el:cameraEntity,getWorldDirection(){return facing}};
let facing={x:0,z:-1};
const ctx=vm.createContext({Math,millis:()=>clock,playerEyeHeight:1.65,lanternBrokenBay:6,
    AFRAME:{THREE:{Vector3:class{}}},document:{getElementById:id=>id==='VRScene'?{camera}:prompt}});
for(const f of ['npcDialogue.js','finalBoss.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run(`
    const element=visible=>({attrs:{visible},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},
        object3D:{traverse(fn){fn({isMesh:true,material:{opacity:1}})}}});
    finalMonster=element(false);finalOrville=element(true);finalOrvilleReveal={};
    let dialogue=null,conversations=[],growls=0,lookDirection;
    const movementKeys=new Set(['KeyW']);
    let faceTeleportDirection=direction=>lookDirection=direction;
    let playFinalCreatureGrowl=()=>growls++;
    npcDialogueActive=()=>dialogue!==null;
    showNPCDialogue=(lines,onComplete,proximity)=>{dialogue={lines,onComplete,proximity};conversations.push(lines);return true};
    updateGhostReveal=()=>{};
    let hasToken=()=>true;
    showFinalChoice=()=>{finalBossState='choice'};
    function finishConversation(){const done=dialogue.onComplete;dialogue=null;done()}
    let player={x:finalWindowDirection.x*4.6,y:42.15,z:finalWindowDirection.z*4.6};
    finalOrvilleTarget={enabled:false};
    updateFinalBoss(player);
`);
assert(run('finalBossState==="waiting" && finalOrvilleTarget.enabled && conversations.length===0 && !finalBossLocksMovement()'));
assert(run('!beginFinalOrvilleTalk({x:0,y:42.15,z:0})'));
assert(run('beginFinalOrvilleTalk(player)'));
assert(run('finalBossState==="orvilleDialogue" && !finalMonster.attrs.visible && finalBossLocksMovement() && finalOrvilleLook!==null && movementKeys.size===0'));
assert(!look.data.enabled);
assert(run('conversations.length===1 && conversations[0].every(line=>line[0]==="Orville") && !dialogue.proximity'));
assert(run('!conversations[0].some(line=>/avenge|revenge/i.test(line[2]))'));
clock=1000;run('finishConversation();updateFinalBoss(player)');
assert(run('finalBossState==="orvilleDeparting" && !finalMonster.attrs.visible && finalBossLocksMovement()'));
clock=2200;run('updateFinalBoss(player)');assert(run('!finalMonster.attrs.visible'));
clock=2250;run('updateFinalBoss(player)');
assert(run('finalBossState==="creatureWaiting" && finalMonster.attrs.visible && !finalOrville.attrs.visible && finalBossLocksMovement() && finalOrvilleLook===null && growls===1'));
assert(look.data.enabled);
clock=5000;run('updateFinalBoss(player)');
assert(run('conversations.length===1'));assert.equal(prompt.textContent,'Turn around.');
facing={x:-.38,z:.92};run('updateFinalBoss(player)');
assert(run('finalBossState==="creatureDialogue" && !finalBossLocksMovement() && !finalOrville.attrs.visible'));
assert(run('conversations.length===2 && conversations[1].every(line=>line[0]==="Creature") && dialogue.proximity.id==="final-creature"'));
run('finishConversation()');assert(run('finalBossState==="choice" && finalBossLocksMovement()'));
console.log('PASS: locked camera and movement, solitary forgiving Orville, fade, growl, turn-to-reveal creature and choice');
