const fs=require('fs'),vm=require('vm'),assert=require('assert');
const elements={},el=id=>elements[id]??={textContent:'',open:false,style:{},
    showModal(){this.open=true},close(){this.open=false}};
let clock=0;
const ctx=vm.createContext({Math,document:{getElementById:el,pointerLockElement:null},millis:()=>clock});
for(const f of ['architecture.js','opening.js','interior.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);

// The middle band has three real angular openings, not opaque wall props.
// All other elevations preserve the original continuous tapered wall.
assert.equal(run('towerWallSections().length'),6);
run(`function hasWall(theta,y){
    return towerWallSections().some(s=>y>s.bottom && y<s.top && theta>=s.start && theta<=s.start+s.span);
}`);
for(const [theta] of [[.26],[Math.PI/2],[Math.PI]]){
    assert(!run(`hasWall(${theta},34.2)`));
    assert(run(`hasWall(${theta},32.6) && hasWall(${theta},36.2)`));
    assert(run(`hasWall(${theta}+.17,34.2) && hasWall(${theta}-.17,34.2)`));
}
assert(run('watchroomWindowTop>watchroomFloor+playerEyeHeight && watchroomWindowBottom<watchroomFloor+playerEyeHeight'));
assert(run('watchroomWindowProximity({x:8.5,y:33.65,z:0})>.8'));
assert.equal(run('watchroomWindowProximity({x:8.5,y:25.65,z:0})'),0);

// The movement wall remains solid: an open window is not an escape route.
run(`doorUnlocked=false;doorAngle=0;
let boatBlocksMove=()=>false;`);
assert.equal(run('testTowerMove({x:9.2,y:33.65,z:0},9.8,0,true)'),null);

run(`let conversation=false,combat=false,transition=false,ending=false;
let npcDialogueActive=()=>conversation,combatActive=()=>combat,
    guardianTransitionActive=()=>transition,finalBossLocksMovement=()=>ending;
playerInside=true;`);
function at(x,z,y=33.65){
    run(`updateWatchroomThoughts({x:${x},y:${y},z:${z}})`);
}
at(0,4.8,25.65);assert.equal(run('watchroomMemorySeen.size'),0);
at(-4,0);assert.equal(run('watchroomMemorySeen.size'),0);
at(0,4.8);assert.equal(elements.storyMessage.textContent,"This must be Orville's watchroom.");
clock=100;at(2.4,-6.2);assert.equal(run('watchroomMemorySeen.size'),1);
assert.equal(elements.storyPrompt.textContent,'Click to read the logbook');
clock=6000;at(2.4,-6.2);assert(elements.storyMessage.textContent.includes('handwriting'));
clock=12000;at(2.4,-6.2);assert.equal(run('watchroomMemorySeen.size'),2);
run('conversation=true');at(1.7,6.1);assert.equal(run('watchroomMemorySeen.size'),2);
run('conversation=false;showWatchroomJournal()');assert(elements.watchroomJournal.open);
at(1.7,6.1);assert.equal(run('watchroomMemorySeen.size'),2);
elements.watchroomJournal.close();at(1.7,6.1);assert(elements.storyMessage.textContent.includes('ships'));
clock=18000;at(7.1,.7);assert(elements.storyMessage.textContent.includes('lantern'));
clock=24000;at(0,-8.2);assert(elements.storyMessage.textContent.includes('wish you were still here'));
clock=30000;at(0,4.8);assert.equal(run('watchroomMemorySeen.size'),5);
assert.equal(run('storyTargets.length'),0); // proximity itself never collects an item
console.log('PASS: three genuine window openings, preserved safety boundary, optional journal and five non-overlapping one-time memories');
