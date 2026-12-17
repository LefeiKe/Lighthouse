const fs=require('fs'),vm=require('vm'),assert=require('assert');
let targets=[],resumes=0,sources=[],events={},disconnections=0;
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
    constructor(){this.state='suspended';this.currentTime=2;this.sampleRate=100;this.destination={}}
    createGain(){return node()} createBiquadFilter(){return node()} createOscillator(){return node()}
    createBuffer(channels,length){return {numberOfChannels:channels,getChannelData:()=>new Float32Array(length)}}
    createBufferSource(){const n=node();sources.push(n);return n}
    resume(){resumes++;this.state='running';return Promise.resolve()}
}
const ctx=vm.createContext({
    window:{AudioContext:Audio,addEventListener:(name,cb)=>events[name]=cb},
    document:{hidden:false,addEventListener:(name,cb)=>events[name]=cb},
    playerInside:false,dock:{x:-3,start:40,end:50,width:3}
});
vm.runInContext(fs.readFileSync('coastalAudio.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('setupCoastalAudio();updateCoastalAudio({x:-3,y:1.65,z:45})');
assert.strictEqual(run('coastalAudio'),null);
events.keydown();
assert.strictEqual(sources.length,3);
assert.ok(sources.every(source=>source.loop));
assert.strictEqual(resumes,1);
assert.strictEqual(targets.at(-1)[0],.72);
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
assert.strictEqual(targets.at(-1)[0],.72);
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
console.log('PASS: gesture unlock, reusable rain/surf/wind loops, rare attenuated dock creaks, cleanup, smooth indoor fade, outdoor return, no repeated scheduling, hidden-tab quiet');
