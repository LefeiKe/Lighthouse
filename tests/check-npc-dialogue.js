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
