const fs=require('fs'),vm=require('vm'),assert=require('assert');
let clock=0;
const ctx=vm.createContext({Math,millis:()=>clock,playerEyeHeight:1.65,document:{getElementById:()=>({})}});
for(const f of ['npcDialogue.js','finalBoss.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run(`
    const element=visible=>({attrs:{visible},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},
        object3D:{traverse(fn){fn({isMesh:true,material:{opacity:1}})}}});
    finalMonster=element(false);finalOrville=element(true);finalOrvilleReveal={};
    let dialogue=null,conversations=[],thoughts=[];
    npcDialogueActive=()=>dialogue!==null;
    showNPCDialogue=(lines,onComplete,proximity)=>{dialogue={lines,onComplete,proximity};conversations.push(lines);return true};
    updateGhostReveal=()=>{};
    let hasToken=()=>true;
    let storyMessage=text=>thoughts.push(text);
    showFinalChoice=()=>{finalBossState='choice'};
    function finishConversation(){const done=dialogue.onComplete;dialogue=null;done()}
    let player={x:5,y:42.15,z:4};
    updateFinalBoss(player);
`);
assert(run('finalBossState==="orvilleDialogue" && !finalMonster.attrs.visible && !finalBossLocksMovement()'));
assert(run('conversations.length===1 && conversations[0].every(line=>line[0]==="Orville") && dialogue.proximity.id==="final-orville"'));
clock=1000;run('finishConversation();updateFinalBoss(player)');
assert(run('finalBossState==="orvilleDeparting" && !finalMonster.attrs.visible && !finalBossLocksMovement()'));
clock=2200;run('updateFinalBoss(player)');assert(run('!finalMonster.attrs.visible'));
clock=2250;run('updateFinalBoss(player)');
assert(run('finalBossState==="creatureWaiting" && finalMonster.attrs.visible && !finalOrville.attrs.visible && !finalBossLocksMovement()'));
assert(run('conversations.length===1 && thoughts.length===1'));
clock=5000;run('updateFinalBoss(player)');assert(run('conversations.length===1')); // too far from beacon
run('player={x:2,y:42.15,z:3};updateFinalBoss(player)');
assert(run('finalBossState==="creatureDialogue" && !finalBossLocksMovement() && !finalOrville.attrs.visible'));
assert(run('conversations.length===2 && conversations[1].every(line=>line[0]==="Creature") && dialogue.proximity.id==="final-creature"'));
assert(run('conversations.flat().length===finalIntroduction.length'));
run('finishConversation()');assert(run('finalBossState==="choice" && finalBossLocksMovement()'));
console.log('PASS: Orville speaks alone, fades out, then separate proximity-triggered creature conversation and final choice; original lines preserved');
