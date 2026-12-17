const fs=require('fs'),vm=require('vm'),assert=require('assert');
function setup(){
    const ids={};
    const element=id=>ids[id]??={hidden:true,textContent:'',open:false};
    const ctx=vm.createContext({document:{getElementById:element},corpseSite:{x:15,z:7},now:0,millis:()=>ctx.now});
    vm.runInContext(fs.readFileSync('opening.js','utf8'),ctx);
    return {ids,ctx,run:code=>vm.runInContext(code,ctx)};
}
const spawn='{x:0,z:37}';
let t=setup();
t.run('updateOpeningStory('+spawn+')');
assert.equal(t.ids.storyMessage.textContent,'It has been hours since the lighthouse went dark.');
assert(!t.ids.storyMessage.hidden);
t.ctx.now=3500;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.textContent.includes('from the sea'));
t.ctx.now=7900;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.textContent.includes('Orville'));
t.ctx.now=12700;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);
t.ctx.now=30000;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);

t=setup();
t.run('updateOpeningStory('+spawn+')');
t.ctx.now=3500;t.run('updateOpeningStory({x:15,z:7})');
assert.equal(t.ids.storyMessage.textContent,"No! Orville...it can't be. What happened to you?");
t.ctx.now=4100;t.run('updateOpeningStory({x:15,z:7})');
assert(!t.ids.storyMessage.hidden);
t.ctx.now=9000;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);

t=setup();
t.run('updateOpeningStory('+spawn+')');
t.ctx.now=100;t.run('updateOpeningStory({x:0,z:12})');
assert(t.ids.storyMessage.hidden);
assert.equal(t.ids.storyPrompt.textContent,'Click the door');
t.run('storyMessage("It\'s locked... I should explore the surroundings.")');
t.ctx.now=500;t.run('updateOpeningStory({x:0,z:12})');
assert(!t.ids.storyMessage.hidden);
assert(t.ids.storyMessage.textContent.startsWith("It's locked"));
t.ctx.now=7000;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);

t=setup();
t.run('updateOpeningStory('+spawn+')');
t.ctx.now=1000;t.run('storyMessage("The key fits. Click again to open the door.",8000)');
t.ctx.now=4000;t.run('updateOpeningStory('+spawn+')');
assert.equal(t.ids.storyMessage.textContent,'The key fits. Click again to open the door.');
t.ctx.now=9500;t.run('updateOpeningStory('+spawn+')');
assert(t.ids.storyMessage.hidden);
console.log('PASS: opening thoughts automatically advance, finish once, and yield to body discovery, door prompt and newer story messages.');
