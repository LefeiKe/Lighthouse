const fs=require('fs'),vm=require('vm'),assert=require('assert');
let clock=0,played=[];
const context=vm.createContext({
    Math,document:{hidden:false},playerEyeHeight:1.65,finalRoomY:40.5,
    millis:()=>clock,onBoatDeck:()=>false,onBoatBridge:()=>false,onDockDeck:()=>false
});
const run=source=>vm.runInContext(source,context);
run(fs.readFileSync('gameAudio.js','utf8'));
for(const name of run('gameAudioNames'))assert(fs.statSync('audio/'+name+'.mp3').size>100);
const mode=(state,y,inside=true,boss=false,blocked=false)=>run(`monsterAudioMode('${state}',{x:0,y:${y},z:0},${inside},${boss},${blocked})`);
assert.equal(mode('waiting',1.65),'none');
assert.equal(mode('waiting',11.65),'distant');
assert.equal(mode('creatureDialogue',42.15),'awake');
assert.equal(mode('fight',200,false,true),'awake');
assert.equal(mode('reason',42.15),'none');
assert.equal(mode('fall',42.15),'none');
assert.equal(mode('peacefulEnding',42.15),'none');
assert.equal(mode('waiting',11.65,true,false,true),'none');
context.played=played;
run("playGameVariant=(group,vol,rate)=>played.push([group,vol,rate])");
const step=(d,stairs=false,inside=true)=>run(`updateWalkingAudio(${d},{x:0,y:1.65,z:0},${stairs},${inside})`);
step(.1);assert.equal(played.length,1);assert.equal(played[0][0],'floor');assert(played[0][2]>1);
clock=200;step(.2);assert.equal(played.length,1);
clock=400;step(2.4);assert.equal(played.length,2);
clock=700;step(.2,true);assert.equal(played[2][0],'stairs');
clock=1000;step(.2,false,false);assert.equal(played[3][0],'sand');
clock=1200;step(0);assert.equal(played.length,4);
// A not-yet-loaded first footstep is not silently consumed.
clock=3000;run("playGameVariant=()=>null");step(.1);
assert.equal(played.length,4);
clock=3150;run("playGameVariant=(group,vol,rate)=>played.push([group,vol,rate])");step(.1);
assert.equal(played.length,5);
clock=3400;step(.1,true);assert.equal(played[5][0],'stairs');
clock=3900;step(1.8,true);assert.equal(played[6][0],'stairs');
console.log('Recorded audio integration checks passed.');
