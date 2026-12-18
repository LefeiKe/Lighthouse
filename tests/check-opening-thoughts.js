const fs=require('fs'),vm=require('vm'),assert=require('assert');
function setup(){
    const ids={};
    const element=id=>ids[id]??={hidden:true,textContent:'',open:false,style:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k];if(k==='hidden')this.hidden=false}};
    element('VRScene').canvas={style:{}};
    const ctx=vm.createContext({document:{getElementById:element},now:0,millis:()=>ctx.now});
    vm.runInContext(fs.readFileSync('sketch.js','utf8'),ctx);
    vm.runInContext(fs.readFileSync('opening.js','utf8'),ctx);
    vm.runInContext('boatArrival={docked:false,started:null};let faceTeleportDirection=()=>{}',ctx);
    return {ids,ctx,run:code=>vm.runInContext(code,ctx)};
}
const spawn='{x:0,z:37}';
let t=setup();
t.ids.arrivalCover={hidden:false,style:{}};
assert(t.run('updateOpeningCinematic()'));
assert.equal(t.ids.arrivalText.textContent,"It has been hours since the lighthouse went dark.");
assert(!t.ids.arrivalText.hidden);
assert.equal(t.ids.arrivalCover.style.opacity,'1');
assert.equal(t.ids.arrivalText.style.opacity,'0');
assert.equal(t.run('openingSoundAmount()'),0);
t.ctx.now=200;t.run('updateOpeningCinematic()');
assert.equal(t.ids.arrivalText.style.opacity,'0.5');
t.ctx.now=400;t.run('updateOpeningCinematic()');
assert.equal(t.ids.arrivalText.style.opacity,'1');
t.ctx.now=3200;t.run('updateOpeningCinematic()');
assert.equal(t.ids.arrivalText.style.opacity,'0.5');
t.ctx.now=3400;t.run('updateOpeningCinematic()');
assert.equal(t.ids.arrivalText.textContent,"Orville wouldn't just disappear without a trace.");
assert.equal(t.ids.arrivalText.style.opacity,'0');
t.ctx.now=6800;t.run('updateOpeningCinematic()');
assert(t.ids.arrivalText.textContent.includes('from the sea'));
t.ctx.now=10700;t.run('updateOpeningCinematic()');
assert.equal(t.ids.arrivalText.textContent,'...I need to find him.');
assert.equal(t.run('boatArrival.started'),null);
assert(t.run('boatArrivalDuration<6500'));
t.ctx.now=12900;t.run('updateOpeningCinematic()');
assert(!t.ids.arrivalWake.hidden);
assert(t.run('openingFadeAt===null && boatArrival.started===null && openingSoundAmount()===0'));
assert.equal(t.ids.arrivalCover.style.cursor,'pointer');
t.run('handleOpeningWakeInput({type:"pointerdown",button:2,preventDefault(){},stopPropagation(){}})');
assert(!t.run('openingWakeRequested'));
t.run('handleOpeningWakeInput({type:"pointerdown",button:0,target:{id:"arrivalCover"},preventDefault(){},stopPropagation(){}})');
assert(t.run('openingWakeRequested'));
assert(!t.run('requestOpeningWake()'));
t.run('updateOpeningCinematic()');
assert(t.ids.arrivalWake.hidden);
assert.equal(t.ids.arrivalCover.style.cursor,'');
assert(t.ids.arrivalText.hidden);
assert.equal(t.ids.arrivalCover.style.opacity,'1');
assert(t.run('!openingCinematicComplete'));
assert.equal(t.run('boatArrival.started'),12900);
assert.equal(t.run('openingSoundAmount()'),0);
assert(!t.run('boatArrival.docked'));
assert(!t.ids.arrivalEyeMask.hidden);
const focus=()=>parseFloat(t.ids.VRScene.canvas.style.filter.slice(5));
assert.equal(focus(),18);
assert.equal(t.ids.arrivalCover.style.zIndex,'19');
assert(!t.ids.inventoryHUD?.style.filter);
assert(!t.ids.arrivalEyePath.attrs.d.includes(' C '));
assert.equal(t.ids.arrivalCover.style.background,'transparent');
t.ctx.now=13750;t.run('updateOpeningCinematic()'); // tentative opening
assert(t.ids.arrivalEyePath.attrs.d.includes(' C '));
assert(Math.abs(t.run('openingEyeAmount(850)')-.42)<1e-9);
const earlyBlur=focus();assert(earlyBlur>14 && earlyBlur<18);
assert(t.run('openingSoundAmount()')>0 && t.run('openingSoundAmount()')<.2);
t.ctx.now=14900;t.run('updateOpeningCinematic()'); // first partial blink
assert(Math.abs(t.run('openingEyeAmount(2000)')-.18)<1e-9);
assert(focus()<earlyBlur);
t.ctx.now=15950;t.run('updateOpeningCinematic()');
assert(Math.abs(t.run('openingEyeAmount(3050)')-.89)<1e-9);
t.ctx.now=16350;t.run('updateOpeningCinematic()'); // full second blink
assert(!t.ids.arrivalEyePath.attrs.d.includes(' C '));
t.ctx.now=16880;t.run('updateOpeningCinematic()');
assert(t.ids.arrivalEyePath.attrs.d.includes(' C '));
assert(focus()>0 && focus()<2);
t.ctx.now=17550;assert.equal(t.run('updateOpeningCinematic()'),false);
assert(t.ids.arrivalCover.hidden);
assert.equal(t.ids.VRScene.canvas.style.filter,'');
assert.equal(t.ids.arrivalCover.style.zIndex,'');
assert(t.run('openingCinematicComplete'));
assert.equal(t.run('openingSoundAmount()'),1);
assert(t.run('openingSoundAmount(14000)')===1);
assert(!t.run('boatArrival.docked'));
t.ctx.now=30000;assert.equal(t.run('updateOpeningCinematic()'),false);
assert(t.ids.arrivalText.hidden);
t.run('updateOpeningStory(corpseSite)');
assert.equal(t.ids.storyMessage.textContent,"No! Orville...it can't be. What happened to you?");
t.ctx.now=36000;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);
t=setup();
t.run('updateOpeningStory({x:0,z:12})');
assert.equal(t.ids.storyPrompt.textContent,'Push the door');
t.run('storyMessage("The key fits.",8000)');
t.ctx.now=4000;t.run('updateOpeningStory('+spawn+')');
assert.equal(t.ids.storyMessage.textContent,'The key fits.');
t.ctx.now=9500;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);
console.log('PASS: four centered opening lines with individual fades, start boat approach during curved and irregular waking blinks and independent gameplay thoughts.');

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
assert.equal(t.ids.storyPrompt.textContent,'Insert the key');
t.run('keyInserted=true;keyInsertionComplete=true;updateOpeningStory({x:0,z:12})');
assert.equal(t.ids.storyPrompt.textContent,'Push the door');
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
assert.equal(t.ids.storyPrompt.textContent,'Pick up the note');
t.run('revealKeeperKey()');
assert(!t.run('keeperKeyEntity.visible || keeperKeyTarget.enabled || keeperKeyRevealed'));
t.run('keeperNotePickedUp=true;revealKeeperKey();updateOpeningStory(corpseSite)');
assert(t.run('keeperKeyEntity.visible && keeperKeyTarget.enabled && keeperKeyRevealed'));
assert.equal(t.ids.storyPrompt.textContent,'Pick up the brass key');
t.run('hasKey=true;updateOpeningStory(corpseSite)');
assert.equal(t.ids.storyPrompt.textContent,'Read the note again');
console.log('PASS: note required before key reveal and pickup prompts');

// Margot's original text remains part of the game, with her glass thought
// split from the locked-door thought so it is triggered by actual discovery.
const opening=fs.readFileSync('opening.js','utf8'),index=fs.readFileSync('index.html','utf8');
for(const line of [
    "It has been hours since the lighthouse went dark.",
    "Orville wouldn't just disappear without a trace.",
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

// A timed instruction never occupies the self-thought panel and expires independently.
t=setup();t.run('storyInstruction("Gather logs.",3000);updateOpeningStory({x:0,z:37});renderStoryInstruction()');
assert.equal(t.ids.storyPrompt.textContent,'Gather logs.');
assert.notEqual(t.ids.storyMessage?.textContent,'Gather logs.');
t.ctx.now=4000;t.run('updateOpeningStory({x:0,z:37});renderStoryInstruction()');assert.equal(t.ids.storyPrompt.textContent,'');
t.run('storyInstruction("Gather logs.",3000);document.getElementById("storyPrompt").textContent="The vengeful ghost blocks your way. There is more to explore here.";renderStoryInstruction()');
assert(t.ids.storyPrompt.textContent.startsWith('The vengeful ghost'));
console.log('PASS: bottom-only timed instructions and guardian prompt priority');
