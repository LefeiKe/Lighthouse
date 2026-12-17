const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ids={};const classes=new Set();
function element(id){return ids[id]??=({hidden:true,textContent:'',setAttribute(){},classList:{add(){},remove(){}}});}
const ctx=vm.createContext({document:{getElementById:element,body:{classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}}},window:{addEventListener(){}},movementKeys:new Set(['KeyW']),navigationKeys:new Set(['KeyW']),completed:0,now:0,millis:()=>ctx.now});
vm.runInContext(fs.readFileSync('npcDialogue.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
assert.strictEqual(run('showNPCDialogue(friendlyIntroductions.teddy,()=>completed++)'),true);
assert.strictEqual(run('npcDialogueActive()'),true);
assert.strictEqual(ctx.movementKeys.size,1);
assert.strictEqual(ids.npcSpeaker.textContent,'Child');
assert.strictEqual(ids.npcEmotion,undefined);
assert.strictEqual(ids.npcLine.textContent,'');
ctx.now=334;run('updateNPCDialogue()');
assert.strictEqual(ids.npcLine.textContent,'Are you lo');
assert.strictEqual(run('showNPCDialogue(finalIntroduction)'),false);
// The fully typed line is held for at least one more second.
ctx.now=run('friendlyIntroductions.teddy[0][2].length*npcCharacterMs')+900;
run('updateNPCDialogue()');
assert.strictEqual(run('npcConversation.index'),0);
assert.strictEqual(ids.npcLine.textContent,run('friendlyIntroductions.teddy[0][2]'));
const lines=run('friendlyIntroductions.teddy.length');
for(let i=0;i<lines;i++){
    ctx.now+=15000;run('updateNPCDialogue()');
}
assert.strictEqual(run('npcDialogueActive()'),false);
assert.strictEqual(ctx.completed,1);
assert.strictEqual(ctx.movementKeys.has('KeyW'),true);
assert.strictEqual(ids.npcDialogue.hidden,true);
assert.strictEqual(classes.has('npc-speaking'),false);
run('updateNPCDialogue()');
assert.strictEqual(ctx.completed,1);
assert.strictEqual(run('[...Object.values(friendlyIntroductions).flat(),...Object.values(friendlyFarewells).flat(),...guardianIntroductions.flat(),...guardianFinalConversation,...finalIntroduction].some(line=>line[0]==="Wharfman")'),false);
assert.strictEqual(run('guardianIntroductions.every(lines=>lines.length===1)'),true);
assert.strictEqual(run('guardianDepartureLines.length'),3);
assert.strictEqual(run('[...Object.values(friendlyIntroductions).flat(),...Object.values(friendlyFarewells).flat(),...guardianIntroductions.flat(),...guardianDepartureLines,...guardianFinalConversation,...finalIntroduction].every(line=>line[2].length<=65)'),true);
console.log('PASS: timed typewriter, automatic advance, no overlapping conversations, silent player');

// Leaving the conversation range cancels without completing, then starts from line one.
run("showNPCDialogue(friendlyIntroductions.teddy,()=>completed++,{id:'child',anchor:{x:0,y:0,z:0},range:5,resumeRange:4})");
ctx.now+=15000;run("updateNPCDialogue(now,{x:0,y:0,z:0})");
assert.strictEqual(run('npcConversation.index'),1);
run("updateNPCDialogue(now,{x:6,y:0,z:0})");
assert.strictEqual(run('npcDialogueActive()'),false);
assert.strictEqual(ids.npcDialogue.hidden,true);
assert.strictEqual(ctx.completed,1);
assert.strictEqual(run('pausedNPCConversations.size'),1);
run("updateNPCDialogue(now,{x:4.5,y:0,z:0})");
assert.strictEqual(run('npcDialogueActive()'),false);
run("updateNPCDialogue(now,{x:3,y:0,z:0},false)");
assert.strictEqual(run('npcDialogueActive()'),false);
run("updateNPCDialogue(now,{x:3,y:0,z:0})");
assert.strictEqual(run('npcConversation.index'),0);
assert.strictEqual(ids.npcLine.textContent,'');
assert.strictEqual(run('pausedNPCConversations.size'),0);
for(let i=0;i<lines;i++){ctx.now+=15000;run("updateNPCDialogue(now,{x:0,y:0,z:0})");}
assert.strictEqual(ctx.completed,2);
assert.strictEqual(run('npcDialogueActive()'),false);
run("showNPCDialogue(friendlyFarewells.teddy)");
run("updateNPCDialogue(now,{x:100,y:100,z:100})");
assert.strictEqual(run('npcDialogueActive()'),true);
console.log('PASS: interrupted introductions restart at line one; completed challenge farewells do not restart');

// The keeper wears the scarf until the gift line is completed, even if the conversation is interrupted.
run('hideNPCDialogue()');
vm.runInContext(fs.readFileSync('friendlyGhosts.js','utf8'),ctx);
run(`
    let gifts=[];
    let keeper={token:'scarf',stage:'return',x:0,z:0,floor:16,root:{},scarfModel:{visible:true,setAttribute(k,v){this[k]=v}}};
    let inventoryWorldSource=()=>null;
    let grantToken=(token)=>gifts.push(token);
    friendlyTalk(keeper);
`);
assert(run('keeper.scarfModel.visible && keeper.stage==="return" && gifts.length===0'));
for(let i=0;i<2;i++){ctx.now+=15000;run('updateNPCDialogue(now,{x:0,y:17.65,z:0})');}
assert(run('npcConversation.index===2 && gifts.length===0 && keeper.scarfModel.visible'));
ctx.now+=200;run('updateNPCDialogue(now,{x:15,y:17.65,z:0})');
assert(run('!npcDialogueActive() && gifts.length===0 && keeper.scarfModel.visible'));
run('updateNPCDialogue(now,{x:0,y:17.65,z:0})');
assert(run('npcConversation.index===0 && keeper.stage==="return"'));
for(let i=0;i<3;i++){ctx.now+=15000;run('updateNPCDialogue(now,{x:0,y:17.65,z:0})');}
assert(run('keeper.stage==="done" && !keeper.scarfModel.visible && gifts.join(",")==="scarf"'));
run('friendlyTalk(keeper)');
assert(run('!npcConversation.lines[0][2].includes("Take my scarf") && gifts.length===1'));
console.log('PASS: gift waits for the keeper’s entire offer, interruption restarts, worn scarf disappears, reward is issued once');

// The seal cannot grant the blanket before the farewell offer, including when interrupted.
run('hideNPCDialogue(); let seal={token:"blanket",stage:"return",x:0,z:0,floor:24,root:{}};friendlyTalk(seal)');
assert(run('seal.stage==="return" && gifts.join(",")==="scarf"'));
ctx.now+=15000;run('updateNPCDialogue(now,{x:0,y:25.65,z:0})');
assert(run('npcConversation.index===1 && gifts.join(",")==="scarf"'));
ctx.now+=200;run('updateNPCDialogue(now,{x:12,y:25.65,z:0})');
assert(run('!npcDialogueActive() && seal.stage==="return"'));
run('updateNPCDialogue(now,{x:0,y:25.65,z:0})');
for(let i=0;i<3;i++){ctx.now+=15000;run('updateNPCDialogue(now,{x:0,y:25.65,z:0})');}
assert(run('seal.stage==="done" && gifts.join(",")==="scarf,blanket"'));
console.log('PASS: blanket reward is deferred until the seal finishes offering it');
