const fs=require('fs'),vm=require('vm'),assert=require('assert');
let started=0,stopped=0;
function param(){return {value:0,setTargetAtTime(v){this.value=v;}};}
function node(){return {gain:param(),frequency:param(),Q:param(),pan:param(),connect(){},disconnect(){},start(){started++;},stop(){stopped++;}};}
const audioContext={state:'running',currentTime:1,destination:{},createGain:node,createBufferSource:node,createBiquadFilter:node,createOscillator:node,createStereoPanner:node,
    createBuffer(c,len,rate){const a=new Float32Array(len);return {getChannelData:()=>a,duration:len/rate};}};
const ctx=vm.createContext({Math,Float32Array,document:{hidden:false,getElementById:()=>null},coastalAudio:{context:audioContext,buffer:{}},
    openingCinematicComplete:true,guardianTransitionActive:()=>false,combatActive:()=>false,finalBossCinematicActive:()=>false,
    playerEyeHeight:1.65,playerInside:true,finalRoomY:40.5,finalOrvilleAnchor:{x:0,z:11},friendlyEyeHeight:1.65,
    friendlyGhosts:[{token:'teddy',floor:8,x:4,z:0,stage:'idle'},{token:'blanket',floor:24,x:4,z:0,stage:'idle'}],
    guardian:null,doorUnlocked:true,guardianLevel:0,npcConversation:null,finalBossState:'waiting',
    teddyWorkshopActive:()=>false,woodWorkshopActive:()=>false,finalBossIsPeaceful:()=>false});
const run=s=>vm.runInContext(s,ctx);
run(fs.readFileSync('interiorAudio.js','utf8'));
assert.equal(run("interiorSpeakerKind('Old keeper')"),'hannah');
assert.equal(run("interiorSpeakerKind('Creature')"),null);
assert.equal(run('interiorPresence({x:0,y:0,z:0},{x:0,y:8,z:0})'),0);
assert(run('interiorPresence({x:0,y:0,z:0},{x:1,y:0,z:0})>interiorPresence({x:0,y:0,z:0},{x:8,y:0,z:0})'));
for(const kind of ['child','hannah','seal','guardian','orville']){
  const b=run(`makeInteriorCharacterClip(coastalAudio.context,'${kind}',false)`);
  assert(b.duration>1);assert(b.getChannelData(0).some(v=>Math.abs(v)>.05));assert(b.getChannelData(0).every(Number.isFinite));
}
run('updateInteriorAudio({x:2,y:9.65,z:0})');
assert.equal(run('interiorSound.level'),0);assert.equal(run('interiorApproachKey'),'child');
audioContext.currentTime=2;run('updateInteriorAudio({x:2,y:9.65,z:0})');assert(run('interiorApproachVoice!==null'));
run("npcConversation={lines:[['Child','','Hello'],['Child','','Again']],index:0,proximity:{anchor:{x:4,y:9.65,z:0},range:5}}");
run('updateInteriorAudio({x:3,y:9.65,z:0})');assert.equal(run('interiorApproachVoice'),null);assert(run('interiorSpeechVoice!==null'));
const before=started;run('updateInteriorAudio({x:3,y:9.65,z:0})');assert.equal(started,before);
run('npcConversation.index=1;updateInteriorAudio({x:3,y:9.65,z:0})');assert(started>before);
run("npcConversation=null;friendlyGhosts[1].stage='watch';updateInteriorAudio({x:3,y:25.65,z:0})");assert.equal(run('interiorApproachVoice'),null);assert.equal(run('interiorSpeechVoice'),null);
run('updateInteriorAudio({x:0,y:42.15,z:0})');assert(run('interiorSound.level>0'));
run('updateInteriorAudio({x:0,y:33.65,z:0})');assert.equal(run('interiorSound.level'),0);
run('playerInside=false;updateInteriorAudio({x:40,y:1.65,z:0})');assert.equal(run('interiorSound.level'),0);
run('playerInside=true;updateInteriorAudio({x:3,y:9.65,z:0});muteInteriorAudio()');assert.equal(run('interiorSound.level'),0);
assert(stopped>0);
console.log('Interior soundscape checks passed.');
