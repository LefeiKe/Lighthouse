const fs=require('fs'),vm=require('vm'),assert=require('assert');
function makeElement(){
    const element={textContent:'',open:false,style:{},children:[],className:'',hidden:false,attrs:{},
        showModal(){this.open=true},close(){this.open=false},
        replaceChildren(...children){this.children=children},appendChild(child){this.children.push(child)},
        cloneNode(){const clone=makeElement();clone.textContent=this.textContent;return clone},
        setAttribute(name,value){this.attrs[name]=value}
    };
    element.classList={add(name){element.className+=' '+name}};
    return element;
}
const elements={},el=id=>elements[id]??=makeElement();
let clock=0;
const ctx=vm.createContext({Math,document:{getElementById:el,createElement:makeElement,pointerLockElement:null},millis:()=>clock});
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
assert.equal(elements.storyPrompt.textContent,'Click to read the diary');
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


// Seven manually turned leaves: six dates and a blank page after the last line.
run('showWatchroomJournal()');
assert.equal(elements.diaryPage.children[0].textContent,'October 12');
assert(elements.watchroomJournalPrevious.disabled);
assert.equal(run('turnWatchroomDiaryPage(-1)'),false);
assert.equal(run('turnWatchroomDiaryPage(1)'),true);
assert.equal(elements.diaryFlip.children[0].textContent,'October 12');
assert.equal(elements.diaryPage.children[0].textContent,'October 13');
assert.equal(run('turnWatchroomDiaryPage(1)'),false); // rapid clicks cannot skip a leaf
assert(elements.diaryFlip.className.includes('turn-forward'));
run('completeWatchroomDiaryTurn()');
assert(elements.diaryFlip.hidden);
for(let i=2;i<=5;i++){
    assert(run('turnWatchroomDiaryPage(1)'));
    assert.equal(elements.diaryPage.children[0].textContent,'October '+(12+i));
    run('completeWatchroomDiaryTurn()');
}
assert(elements.diaryPage.className.includes('diary-interrupted'));
assert(elements.diaryPage.children.at(-1).textContent.endsWith('—'));
assert(run('turnWatchroomDiaryPage(1)'));
run('completeWatchroomDiaryTurn()');
assert.equal(elements.diaryPage.children.length,0);
assert.equal(elements.diaryPage.attrs['aria-label'],'Blank page');
assert(elements.watchroomJournalNext.disabled);
assert.equal(run('turnWatchroomDiaryPage(1)'),false);
assert(run('turnWatchroomDiaryPage(-1)'));
assert(elements.diaryFlip.className.includes('turn-back'));
run('completeWatchroomDiaryTurn()');
elements.watchroomJournal.close();run('closeWatchroomDiary()');
clock=36000;at(2.4,-6.2);
assert(elements.storyMessage.textContent.includes('never finished'));
assert(run('watchroomDiaryThoughtSeen && !watchroomDiaryThoughtPending'));
run('showWatchroomJournal()');
assert.equal(elements.diaryPage.children[0].textContent,'October 17');

// Both the 3D paper material and the reading interfaces use the same texture.
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('sewing.css','utf8');
assert(html.includes('id="keeperPaperTexture" src="images/keeper-paper.webp"'));
assert(html.includes("url('images/keeper-paper.webp')"));
assert(css.includes("url('images/keeper-paper.webp')"));
assert(fs.existsSync('images/keeper-paper.webp'));
for(const line of ['I have heard a clear murmuring in the night.','More than a wind storm shifting the ground.',"The sound grows close when the lantern's alight,", 'and I sense something creeping around.']){
    assert(html.includes(line));
}
console.log('PASS: animated forward/backwards diary, page bounds, interrupted entry, blank leaf, resume, one-time reaction, preserved original note and shared paper texture');

// Four source nodes, one floor each, with no floor-1 rug and no stairwell overlap.
assert(run('floorCarpets.length===4 && floorCarpets.map(r=>r.floor).join(",")==="8,16,24,32"'));
assert(run('floorCarpets.every((r,i)=>r.node==="SM_Carpet_0"+(i+1) && r.x-r.width/2>stairOffset+stairwellHalfWidth)'));
assert(run('furnitureModels.watchroom_desk==="models/old_desk_scene.glb" && furnitureModels.watchroom_chair==="models/rustic_chair.glb" && furnitureModels.watchroom_telescope==="models/telescope.glb"'));
assert(run('furnitureModels.carpet_bundle==="models/carpet.glb"'));
console.log('PASS: all four carpet components assigned to separate upper floors and new watchroom furniture paths');

// Desk lamp is directly under the modeled shade and the diary stays on the
// raised tabletop. Every goo patch is fully supported by the landing.
assert(run('watchroomDesk.height===1.45 && watchroomDeskSurface>1 && watchroomDeskLamp.y>watchroomDeskSurface && watchroomDeskLamp.y<watchroomDesk.height'));
assert(run('watchroomGooTrail.every(p=>p.z-.45>=stairStart && Math.hypot(p.x,p.z)+.45<towerFloorRadius(watchroomFloor))'));
assert(run('watchroomGooTrail.at(-1).x===stairLeft'));
assert(fs.readFileSync('interior.js','utf8').includes("position:watchroomDeskLamp,type:'point'"));
console.log('PASS: enlarged desk, aligned lamp and diary, and solid-floor goo trail leading to upstairs flight');
