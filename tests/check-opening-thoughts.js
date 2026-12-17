const fs=require('fs'),vm=require('vm'),assert=require('assert');
function setup(){
    const ids={};
    const element=id=>ids[id]??={hidden:true,textContent:'',open:false};
    const ctx=vm.createContext({document:{getElementById:element},now:0,millis:()=>ctx.now});
    vm.runInContext(fs.readFileSync('sketch.js','utf8'),ctx);
    vm.runInContext(fs.readFileSync('opening.js','utf8'),ctx);
    return {ids,ctx,run:code=>vm.runInContext(code,ctx)};
}
const spawn='{x:0,z:37}';
let t=setup();
t.run('updateOpeningStory('+spawn+')');
assert.equal(t.ids.storyMessage.textContent,"It has been hours since the lighthouse went dark. Orville wouldn't just disappear without a trace.");
assert(!t.ids.storyMessage.hidden);
t.ctx.now=8000;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.textContent.includes('from the sea'));
t.ctx.now=12400;t.run('updateOpeningStory('+spawn+')');
assert.equal(t.ids.storyMessage.textContent,'I need to find him.');
t.ctx.now=14900;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);
t.ctx.now=30000;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);

t=setup();
t.run('updateOpeningStory('+spawn+')');
t.ctx.now=3500;t.run('updateOpeningStory(corpseSite)');
assert.equal(t.ids.storyMessage.textContent,"No! Orville...it can't be. What happened to you?");
t.ctx.now=4100;t.run('updateOpeningStory(corpseSite)');
assert(!t.ids.storyMessage.hidden);
t.ctx.now=9000;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);

t=setup();
t.run('updateOpeningStory('+spawn+')');
t.ctx.now=100;t.run('updateOpeningStory({x:0,z:12})');
assert(t.ids.storyMessage.hidden);
assert.equal(t.ids.storyPrompt.textContent,'Click to push the door');
t.run('storyMessage("It\'s locked...")');
t.ctx.now=500;t.run('updateOpeningStory({x:0,z:12})');
assert(!t.ids.storyMessage.hidden);
assert(t.ids.storyMessage.textContent.startsWith("It's locked"));
t.ctx.now=7000;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);

t=setup();
t.run('updateOpeningStory('+spawn+')');
t.ctx.now=1000;t.run('storyMessage("The key fits. Click again to push the door.",8000)');
t.ctx.now=4000;t.run('updateOpeningStory('+spawn+')');
assert.equal(t.ids.storyMessage.textContent,'The key fits. Click again to push the door.');
t.ctx.now=9500;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);
console.log('PASS: opening thoughts automatically advance, finish once, and yield to body discovery, door prompt and newer story messages.');

// The tower occludes the body from the initial player position.
t=setup();
assert(t.run('corpseSite.z<0'));
assert(t.run('Math.hypot(corpseSite.x,corpseSite.z)>14 && Math.hypot(corpseSite.x,corpseSite.z)<30'));
assert(t.run('Math.abs(corpseSite.x*spawnZ)/Math.hypot(corpseSite.x,corpseSite.z-spawnZ)<10'));
t.run('updateOpeningStory({x:15,z:7})');
assert(!t.run('bodyDiscovered'));
t.run('updateOpeningStory(corpseSite)');
assert(t.run('bodyDiscovered'));
t=setup();
t.run('hasKey=true;updateOpeningStory({x:0,z:12})');
assert.equal(t.ids.storyPrompt.textContent,'Click to insert the key');
t.run('keyInserted=true;keyInsertionComplete=true;updateOpeningStory({x:0,z:12})');
assert.equal(t.ids.storyPrompt.textContent,'Click to push the door');
console.log('PASS: hidden body location and updated push-door prompt');

// Glass is a one-time discovery before the body, not a persistent hint.
t=setup();
t.run('updateOpeningStory({x:0,z:37})');
assert(!t.run('glassDiscovered'));
t.ctx.now=500;t.run('updateOpeningStory({x:3,z:13.3})');
assert(t.run('glassDiscovered'));
assert.equal(t.ids.storyMessage.textContent,'Hold on, are those shards of glass around the side of the tower?');
t.ctx.now=6500;t.run('updateOpeningStory({x:6,z:13.8})');
assert(t.ids.storyMessage.hidden);
t.run('updateOpeningStory(corpseSite)');
assert(t.ids.storyMessage.textContent.includes('Orville'));
t=setup();t.run('updateOpeningStory(corpseSite)');
t.ctx.now=6000;t.run('updateOpeningStory({x:3,z:13.3})');
assert(!t.run('glassDiscovered'));
assert(t.ids.storyMessage.hidden);
console.log('PASS: one-time glass discovery only before body discovery');

// The brass key cannot be seen or collected before the note has been opened.
t=setup();
t.run('keeperKeyEntity={visible:false,setAttribute(k,v){this[k]=v}};keeperKeyTarget={enabled:false};updateOpeningStory(corpseSite)');
assert.equal(t.ids.storyPrompt.textContent,'Click to pick up the note');
t.run('revealKeeperKey()');
assert(!t.run('keeperKeyEntity.visible || keeperKeyTarget.enabled || keeperKeyRevealed'));
t.run('keeperNotePickedUp=true;revealKeeperKey();updateOpeningStory(corpseSite)');
assert(t.run('keeperKeyEntity.visible && keeperKeyTarget.enabled && keeperKeyRevealed'));
assert.equal(t.ids.storyPrompt.textContent,'Click to pick up the brass key');
t.run('hasKey=true;updateOpeningStory(corpseSite)');
assert.equal(t.ids.storyPrompt.textContent,'Click to read the note again');
console.log('PASS: note required before key reveal and pickup prompts');

// Margot's original text remains part of the game, with her glass thought
// split from the locked-door thought so it is triggered by actual discovery.
const opening=fs.readFileSync('opening.js','utf8'),index=fs.readFileSync('index.html','utf8');
for(const line of [
    "It has been hours since the lighthouse went dark. Orville wouldn't just disappear without a trace.",
    "It's locked...",
    "Hold on, are those shards of glass around the side of the tower?",
    "His beloved lighthouse key... I'll find out what happened, my love. I promise.",
    "No! Orville...it can't be. What happened to you?"
])assert(opening.includes(line));
for(const line of [
    "I have heard a clear murmuring in the night.",
    "More than a wind storm shifting the ground.",
    "The sound grows close when the lantern's alight,",
    "and I sense something creeping around."
])assert(index.includes(line));
console.log("PASS: Margot's original words remain in opening and note");
