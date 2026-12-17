const fs=require('fs'),vm=require('vm'),assert=require('assert');
let targets=[],resumes=0,sources=0,events={};
function param(){return {value:0,cancelScheduledValues(){},setTargetAtTime(value,time,constant){targets.push([value,time,constant])}}}
function node(){return {connect(){},gain:param(),frequency:param(),Q:param(),start(){}}}
class Audio {
    constructor(){this.state='suspended';this.currentTime=2;this.sampleRate=100;this.destination={}}
    createGain(){return node()} createBiquadFilter(){return node()} createOscillator(){return node()}
    createBuffer(channels,length){return {numberOfChannels:channels,getChannelData:()=>new Float32Array(length)}}
    createBufferSource(){sources++;return node()}
    resume(){resumes++;this.state='running';return Promise.resolve()}
}
const ctx=vm.createContext({window:{AudioContext:Audio,addEventListener:(name,cb)=>events[name]=cb},document:{hidden:false,addEventListener:(name,cb)=>events[name]=cb},playerInside:false});
vm.runInContext(fs.readFileSync('coastalAudio.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('setupCoastalAudio();updateCoastalAudio({y:1.65})');
assert.strictEqual(run('coastalAudio'),null);
events.keydown();
assert.strictEqual(sources,2);
assert.strictEqual(resumes,1);
assert.strictEqual(targets.at(-1)[0],.72);
assert.strictEqual(targets.at(-1)[2],.65);
events.pointerdown();
assert.strictEqual(sources,2);
const prev=targets.length;
run('updateCoastalAudio({y:1.65});updateCoastalAudio({y:1.65})');
assert.strictEqual(targets.length,prev);
run('playerInside=true;updateCoastalAudio({y:1.65})');
assert.strictEqual(targets.at(-1)[0],0);
run('playerInside=false;updateCoastalAudio({y:1.65})');
assert.strictEqual(targets.at(-1)[0],.72);
ctx.document.hidden=true;events.visibilitychange();
assert.strictEqual(targets.at(-1)[0],0);
console.log('PASS: gesture unlock, reusable rain/surf loops, smooth indoor fade, outdoor return, no repeated scheduling, hidden-tab quiet');
