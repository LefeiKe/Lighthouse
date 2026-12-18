const fs=require('fs'),vm=require('vm'),assert=require('assert');
let targets=[],resumes=0,sources=[],events={},disconnections=0,autoplayAllowed=false;
function param(){return {
    value:0,cancelScheduledValues(){},
    setTargetAtTime(value,time,constant){targets.push([value,time,constant])},
    setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}
}}
function node(){return {
    connect(){},disconnect(){disconnections++},gain:param(),frequency:param(),Q:param(),
    start(...args){this.started=args},stop(time){this.stopped=time}
}}
class Audio {
    constructor(){this.state=autoplayAllowed?'running':'suspended';this.currentTime=2;this.sampleRate=100;this.destination={}}
    createGain(){return node()} createBiquadFilter(){return node()} createOscillator(){return node()}
    createBuffer(channels,length){return {numberOfChannels:channels,getChannelData:()=>new Float32Array(length)}}
    createBufferSource(){const n=node();sources.push(n);return n}
    resume(){resumes++;if(autoplayAllowed)this.state='running';return Promise.resolve()}
}
const ctx=vm.createContext({
    window:{AudioContext:Audio,addEventListener:(name,cb)=>events[name]=cb},
    document:{hidden:false,addEventListener:(name,cb)=>events[name]=cb},
    playerInside:false,dock:{x:-3,start:40,end:50,width:3}
});
vm.runInContext(fs.readFileSync('coastalAudio.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('setupCoastalAudio();updateCoastalAudio({x:-3,y:1.65,z:45})');
// Initialization attempts autoplay even without any user input.
assert(run('coastalAudio'));
assert.equal(run('coastalAudio.context.state'),'suspended');
assert.equal(sources.length,3);
assert.equal(resumes,1);
autoplayAllowed=true;
events.keydown();
assert.strictEqual(sources.length,3);
assert.ok(sources.every(source=>source.loop));
assert.strictEqual(resumes,2);
assert.strictEqual(targets.at(-1)[0],.72*.7);
assert.strictEqual(targets.at(-1)[2],.65);
events.pointerdown();
assert.strictEqual(sources.length,3);
const prev=targets.length;
run('updateCoastalAudio({x:-3,y:1.65,z:45});updateCoastalAudio({x:-3,y:1.65,z:45})');
assert.strictEqual(targets.length,prev);
assert.strictEqual(run('coastalDockPresence({x:-3,z:45},dock)'),1);
assert.strictEqual(run('coastalDockPresence({x:30,z:0},dock)'),0);
assert.ok(run('coastalAudio.nextCreak>coastalAudio.context.currentTime'));

// Force the scheduled time due; a single non-looping creak should play near the dock.
run('coastalAudio.context.currentTime=coastalAudio.nextCreak;updateCoastalAudio({x:-3,y:1.65,z:45})');
assert.strictEqual(sources.length,4);
assert.ok(!sources[3].loop);
assert.ok(sources[3].stopped>sources[3].started[0]);
sources[3].onended();
assert.strictEqual(disconnections,4);
run('updateCoastalAudio({x:-3,y:1.65,z:45})');
assert.strictEqual(sources.length,4);
assert.ok(run('coastalAudio.nextCreak-coastalAudio.context.currentTime>=13'));

// Far from the dock no creaks are scheduled.
run('updateCoastalAudio({x:30,y:1.65,z:0})');
assert.strictEqual(run('coastalAudio.nextCreak'),null);
run('coastalAudio.context.currentTime+=100;updateCoastalAudio({x:30,y:1.65,z:0})');
assert.strictEqual(sources.length,4);

run('updateCoastalAudio({x:-3,y:1.65,z:45});playerInside=true;updateCoastalAudio({x:-3,y:1.65,z:45})');
assert.strictEqual(targets.at(-1)[0],0);
assert.strictEqual(run('coastalAudio.nextCreak'),null);
run('playerInside=false;updateCoastalAudio({x:-3,y:1.65,z:45})');
assert.strictEqual(targets.at(-1)[0],.72*.7);
ctx.document.hidden=true;events.visibilitychange();
assert.strictEqual(targets.at(-1)[0],0);
assert.strictEqual(run('coastalAudio.nextCreak'),null);
ctx.document.hidden=false;
run('updateCoastalAudio({x:-3,y:1.65,z:45},0)');
assert.equal(run('coastalAudio.target'),0);
run('updateCoastalAudio({x:-3,y:1.65,z:45},.5)');
assert.equal(run('coastalAudio.target'),.36);
assert.equal(run('coastalAudio.nextCreak'),null);
run('updateCoastalAudio({x:-3,y:1.65,z:45},1)');
assert.equal(run('coastalAudio.target'),.72);
// An autoplay-permitted browser starts without any key or mouse event.
run('coastalAudio=null;coastalAudioReady=false;coastalAudioTarget=0;setupCoastalAudio()');
assert.equal(run('coastalAudio.context.state'),'running');
assert.equal(run('coastalAudio.target'),0);
run('updateCoastalAudio({x:-3,y:1.65,z:45},.5)');
assert.equal(run('coastalAudio.target'),.36);
console.log('PASS: automatic startup, gesture fallback, reusable rain/surf/wind loops, rare attenuated dock creaks, cleanup, smooth indoor fade, outdoor return, no repeated scheduling, hidden-tab quiet');

// Stove sound does not play before ignition, uses a separate gain,
// fades by distance and floor, and is muted during combat or a hidden tab.
run('let playerEyeHeight=1.65;let friendlyGhosts=[{hearth:{lit:false,audioPosition:{x:.2,y:16,z:-9.8}}}];playerInside=true');
const beforeStove=sources.length;
run('updateStoveAudio({x:.2,y:17.65,z:-8.4})');
assert.equal(sources.length,beforeStove);
run('friendlyGhosts[0].hearth.lit=true;updateStoveAudio({x:.2,y:17.65,z:-8.4})');
assert.equal(sources.length,beforeStove+1);
assert(sources.at(-1).loop);
const nearGain=run('stoveAudio.target');
assert(nearGain>0);
run('updateStoveAudio({x:.2,y:17.65,z:-5.8})');
const midGain=run('stoveAudio.target');
assert(midGain>0 && midGain<nearGain);
run('updateStoveAudio({x:.2,y:17.65,z:1})');
assert.equal(run('stoveAudio.target'),0);
run('updateStoveAudio({x:.2,y:17.65,z:-8.4})');
assert.equal(run('stoveAudio.target'),nearGain);
assert.equal(sources.length,beforeStove+1);
run('updateStoveAudio({x:.2,y:25.65,z:-8.4})');
assert.equal(run('stoveAudio.target'),0);
run('updateStoveAudio({x:.2,y:17.65,z:-8.4},true)');
assert.equal(run('stoveAudio.target'),0);
run('updateStoveAudio({x:.2,y:17.65,z:-8.4})');
ctx.document.hidden=true;events.visibilitychange();
assert.equal(run('stoveAudio.target'),0);
assert.equal(targets.at(-1)[2],.42);
console.log('PASS: fire starts only after lighting, smooth proximity and height attenuation, no duplicate audio loops, hidden tab and combat mute');

ctx.finalBossIsPeaceful=()=>true;
ctx.peacefulDawnAmount=()=>.5;
ctx.document.hidden=false;
run('playerInside=false;updateCoastalAudio({x:-3,y:1.65,z:45})');
assert(run('coastalAudio.calm'));
assert.equal(run('coastalAudio.target'),.72);
assert.equal(targets.at(-1)[0],.5);
ctx.peacefulDawnAmount=()=>1;
run('updateCoastalAudio({x:-3,y:1.65,z:45})');
assert.equal(targets.at(-1)[0],0);
assert(run('coastalAudio.nextGull!==null'));
run('coastalAudio.context.currentTime=coastalAudio.nextGull;updateCoastalAudio({x:-3,y:1.65,z:45})');
assert(run('coastalAudio.nextGull>coastalAudio.context.currentTime'));
console.log('PASS: dawn fades rain and wind without muting the ocean');
