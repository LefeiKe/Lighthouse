// Interior props. Keep the central walking area and the western stairwell clear.
const furnitureModels={
    "keeper_coffee_table":"models/keeper-coffee-table.glb",
    "keeper_armchair":"models/keeper-armchair.glb",
    "binder_notebook_1k": "models/binder_notebook_1k/binder_notebook_1k.gltf",
    "dining_table_2k": "models/dining_table_2k/dining_table_2k.gltf",
    "folding_wooden_stool_2k": "models/folding_wooden_stool_2k/folding_wooden_stool_2k.gltf",
    "metal_jerrycan_1k": "models/metal_jerrycan_1k/metal_jerrycan_1k.gltf",
    "metal_stool_02_1k": "models/metal_stool_02_1k/metal_stool_02_1k.gltf",
    "old_bed": "models/old_bed.glb",
    "steel_frame_shelves_03_1k": "models/steel_frame_shelves_03_1k/steel_frame_shelves_03_1k.gltf",
    "treasure_chest_2k": "models/treasure_chest_2k/treasure_chest_2k.gltf",
    "wine_barrel_01_2k": "models/wine_barrel_01_2k/wine_barrel_01_2k.gltf"
};
const furnitureColliders=[];
const furnitureTemplates=new Map();

function furnitureProp(name,x,y,z,height,angle=0,solid=true){
    const T=AFRAME.THREE;
    const scene=document.getElementById('VRScene');
    const root=storyPart(scene,'a-entity',{position:{x,y,z},rotation:{x:0,y:angle,z:0}});
    if(!furnitureModels[name])return root;
    // Share model loading and textures between repeated props.
    if(!furnitureTemplates.has(name)){
        furnitureTemplates.set(name,new Promise((resolve,reject)=>{
            const source=storyPart(scene,'a-entity',{visible:false});
            source.addEventListener('model-loaded',()=>resolve(source.getObject3D('mesh')),{once:true});
            source.addEventListener('model-error',reject,{once:true});
            source.setAttribute('gltf-model','url('+furnitureModels[name]+')');
        }));
    }
    furnitureTemplates.get(name).then(template=>{
        const mesh=template.clone(true);
        const box=new T.Box3().setFromObject(mesh);
        const size=box.getSize(new T.Vector3());
        if(size.y<=0)return;
        const center=box.getCenter(new T.Vector3());
        const scale=height/size.y;
        const holder=new T.Group();
        holder.add(mesh);
        mesh.position.x-=center.x;
        mesh.position.z-=center.z;
        mesh.position.y-=box.min.y;
        holder.scale.setScalar(scale);
        root.setObject3D('mesh',holder);
        if(solid)furnitureColliders.push({x,y,z,angle:angle*Math.PI/180,w:size.x*scale/2,d:size.z*scale/2,h:height});
    }).catch(()=>console.warn('Could not load furniture:',name));
    return root;
}

function furnitureBlocksMove(from,x,z){
    const feet=from.y-playerEyeHeight;
    for(const p of furnitureColliders){
        if(feet>=p.y+p.h || feet+playerEyeHeight<=p.y)continue;
        const cos=Math.cos(p.angle),sin=Math.sin(p.angle);
        function penetration(px,pz){
            const dx=px-p.x,dz=pz-p.z;
            const lx=dx*cos-dz*sin,lz=dx*sin+dz*cos;
            return Math.min(p.w+0.23-Math.abs(lx),p.d+0.23-Math.abs(lz));
        }
        const next=penetration(x,z),old=penetration(from.x,from.z);
        if(next>0 && next>old+1e-6)return true;
    }
    return false;
}

function buildInterior(){
    const put=furnitureProp;
    // Ground floor: maintenance storage.
    put('steel_frame_shelves_03_1k',7.5,0,-4.5,2.1, -55);
    put('wine_barrel_01_2k',8.2,0,2.5,1.05,20);
    put('wine_barrel_01_2k',8.9,0,0.9,0.95,95);
    put('dining_table_2k',2.2,0,-8,0.9,5);
    put('metal_stool_02_1k',2.3,0,-6.5,0.52,25);
    put('metal_jerrycan_1k',7.3,0,3.7,0.48,35);
    put('metal_jerrycan_1k',6.7,0,3.8,0.45,-20);
    // First floor: abandoned living quarters.
    put('old_bed',6.5,8,-3.8,1.1,90);
    put('treasure_chest_2k',6.4,8,2.5,0.72,-20);
    put('dining_table_2k',2.1,8,-7.8,0.82,0);
    put('folding_wooden_stool_2k',2.2,8,-6.3,0.48,30);
    // Second floor: keeper's study and a small hearth seating area.
    put('keeper_coffee_table',1.55,16,-6.65,.65,0);
    // The chair GLB has an embedded -114 degree yaw, so -66 faces the stove (-Z).
    put('keeper_armchair',.2,16,-6.45,1.15,-66);
    put('dining_table_2k',4.8,16,-5.8,0.86,0);
    put('binder_notebook_1k',4.8,16.87,-5.8,0.065,18,false);
    put('folding_wooden_stool_2k',4.8,16,-4.1,0.48,-12);
    put('steel_frame_shelves_03_1k',7.0,16,1.3,2.0,-90);
    // Third floor: equipment room.
    put('steel_frame_shelves_03_1k',6.8,24,-2.8,2.0,-90);
    put('wine_barrel_01_2k',3.0,24,-7.1,1.0,15);
    put('wine_barrel_01_2k',4.5,24,-6.7,0.95,60);
    put('treasure_chest_2k',6.2,24,2.2,0.75,12);
    // Fifth storey (level 4): Orville's watchroom, between the seal and beacon.
    buildWatchroom();
    // Leave the lantern room open for the final encounter.
}


// Reuse existing furniture and a few low-poly nautical props. The watchroom
// is atmospheric only: no additional token, puzzle, or gate.
const watchroomDesk={x:2.4,z:-6.2};
const watchroomSpyglass={x:1.7,z:6.1};
const watchroomLantern={x:7.1,z:.7};
const watchroomMemorySeen=new Set();
const watchroomMemories=[
    {id:'arrival',text:"This must be Orville's watchroom."},
    {id:'desk',anchor:watchroomDesk,range:3.2,text:"He used to write to me at this desk. I'd tease him about his terrible handwriting."},
    {id:'spyglass',anchor:watchroomSpyglass,range:2.75,text:"We used to watch the ships from here. He knew every captain by the lanterns they carried."},
    {id:'lantern',anchor:watchroomLantern,range:2.6,text:"I made that lantern for him. He wouldn't let me replace it, no matter how old it got."},
    {id:'window',window:true,text:"The sea looks so different from up here. I wish you were still here, Orville."}
];

// Daily entries, with an abruptly interrupted final entry and a blank leaf.
const watchroomDiaryEntries=[
    {date:'October 12',paragraphs:["The sea was unusually calm this morning. Three fishing boats passed the island before noon. Spent most of the afternoon cleaning the lantern glass. A rather uneventful day."]},
    {date:'October 13',paragraphs:["Received a fresh supply of lamp oil. I ought to write a letter to my favorite lantern maker. It's been far too long since our last visit."]},
    {date:'October 14',paragraphs:["Made myself a cup of tea and watched the rain from the usual window. I could have sworn I heard a child laughing downstairs. Strange how familiar this lonely place has become."]},
    {date:'October 15',paragraphs:["Found seawater on the staircase this morning. All the windows were closed, and I haven't been outside since yesterday. Perhaps the storm was worse than I thought."]},
    {date:'October 16',paragraphs:["Hardly slept last night. There was a low murmuring beneath the waves whenever the lantern passed over the water. It almost sounded like someone crying.","I wonder what the sea looks like to those who live beneath it."]},
    {date:'October 17',interrupted:true,paragraphs:["Something is on the stairs.","I can hear it getting closer. The lantern is still burning. I should go upstairs and make sure that—"]},
    {date:null,paragraphs:[]}
];
let watchroomDiaryPage=0,watchroomDiaryTurning=false,watchroomDiaryTimer=null;
let watchroomDiaryLastRead=false,watchroomDiaryThoughtPending=false,watchroomDiaryThoughtSeen=false;

function updateWatchroomDiaryControls(){
    document.getElementById('watchroomJournalPrevious').disabled=watchroomDiaryTurning || watchroomDiaryPage===0;
    document.getElementById('watchroomJournalNext').disabled=watchroomDiaryTurning || watchroomDiaryPage===watchroomDiaryEntries.length-1;
}
function renderWatchroomDiaryPage(){
    const entry=watchroomDiaryEntries[watchroomDiaryPage],page=document.getElementById('diaryPage');
    page.replaceChildren();
    page.className='diary-page'+(watchroomDiaryPage>=3?' diary-late':'')+(entry.interrupted?' diary-interrupted':'');
    page.setAttribute('aria-label',entry.date||'Blank page');
    if(entry.date){
        const date=document.createElement('h2');date.textContent=entry.date;page.appendChild(date);
        for(const paragraph of entry.paragraphs){
            const p=document.createElement('p');p.textContent=paragraph;page.appendChild(p);
        }
    }
    if(entry.interrupted)watchroomDiaryLastRead=true;
    page.scrollTop=0;
    updateWatchroomDiaryControls();
}
function completeWatchroomDiaryTurn(){
    if(watchroomDiaryTimer!==null){clearTimeout(watchroomDiaryTimer);watchroomDiaryTimer=null;}
    watchroomDiaryTurning=false;
    const flip=document.getElementById('diaryFlip');
    flip.hidden=true;
    flip.className='diary-page diary-flip';
    updateWatchroomDiaryControls();
}
function turnWatchroomDiaryPage(direction){
    const next=watchroomDiaryPage+direction;
    if(watchroomDiaryTurning || next<0 || next>=watchroomDiaryEntries.length)return false;
    const page=document.getElementById('diaryPage'),flip=document.getElementById('diaryFlip');
    flip.replaceChildren(...Array.from(page.children,child=>child.cloneNode(true)));
    flip.className=page.className+' diary-flip';
    flip.hidden=false;
    // Start the new leaf underneath the turning old one.
    watchroomDiaryTurning=true;
    watchroomDiaryPage=next;
    renderWatchroomDiaryPage();
    void flip.offsetWidth;
    flip.classList.add(direction>0?'turn-forward':'turn-back');
    if(typeof setTimeout==='function')watchroomDiaryTimer=setTimeout(completeWatchroomDiaryTurn,500);
    return true;
}
function closeWatchroomDiary(){
    completeWatchroomDiaryTurn();
    movementKeys.clear();
    if(watchroomDiaryLastRead&&!watchroomDiaryThoughtSeen)watchroomDiaryThoughtPending=true;
}
function showWatchroomJournal(){
    const journal=document.getElementById('watchroomJournal');
    if(journal.open)return;
    movementKeys.clear();
    if(document.pointerLockElement)document.exitPointerLock();
    completeWatchroomDiaryTurn();
    renderWatchroomDiaryPage();
    journal.showModal();
}

function buildWatchroom(){
    const put=furnitureProp,scene=document.getElementById('VRScene'),floor=watchroomFloor;
    put('steel_frame_shelves_03_1k',6.6,floor,-3.2,2,-60);
    put('metal_jerrycan_1k',6.0,floor,-5.2,.53,0);
    put('metal_jerrycan_1k',5.4,floor,-5.3,.48,45);
    put('wine_barrel_01_2k',watchroomLantern.x,floor,watchroomLantern.z,1.1,90);
    put('dining_table_2k',watchroomDesk.x,floor,watchroomDesk.z,.86,0);
    put('folding_wooden_stool_2k',2.4,floor,-4.65,.53,15);
    put('binder_notebook_1k',3.0,floor+.87,-6.3,.065,18,false);

    // Open logbook: aged pages, a dark cover, central spine and ink marks.
    const book=storyPart(scene,'a-entity',{position:{x:watchroomDesk.x-.22,y:floor+.89,z:watchroomDesk.z},rotation:'0 -12 0'});
    storyBox(book,0,0,0,.64,.042,.44,'#463329');
    for(const side of [-1,1]){
        const page=storyBox(book,side*.15,.028,0,.285,.025,.40,'#ddc69c');
        page.setAttribute('material',{src:'#keeperPaperTexture',roughness:1,color:'#ffffff'});
        for(let i=0;i<6;i++)storyBox(book,side*.15-.018,.044,-.14+i*.053,.20-(i%3)*.025,.002,.007,'#6c5946');
    }
    storyBox(book,0,.035,0,.035,.018,.41,'#a38b69');
    storyPart(book,'a-box',{width:.8,height:.27,depth:.65,material:'transparent: true; opacity: 0; depthWrite: false'});
    addStoryTarget(book,showWatchroomJournal,'Read Orville’s diary',3.1);

    // Loose chart and compass on the desk.
    const chart=storyPart(scene,'a-entity',{position:{x:1.92,y:floor+.875,z:-5.83},rotation:'0 19 0'});
    const sheet=storyBox(chart,0,0,0,.38,.012,.48,'#d4c49a');
    sheet.setAttribute('material',{src:'#keeperPaperTexture',roughness:1,color:'#e6d6b0'});
    for(let i=0;i<5;i++)storyBox(chart,-.01,.009,-.17+i*.07,.29,.005,.005,'#86775c');
    storyPart(chart,'a-cylinder',{position:'0.11 0.025 0.11',radius:.075,height:.035,color:'#9a7546'});
    storyPart(chart,'a-cylinder',{position:'0.11 0.045 0.11',radius:.06,height:.01,color:'#e2cca2'});
    storyBox(chart,.11,.052,.11,.01,.005,.095,'#50433b');

    // Brass spyglass on a wooden tripod, pointed out of the southern window.
    const spy=storyPart(scene,'a-entity',{position:{x:watchroomSpyglass.x,y:floor,z:watchroomSpyglass.z},rotation:'0 15 0'});
    for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3;
        architectureBar(spy,[Math.sin(a)*.46,.04,Math.cos(a)*.46],[0,1.22,0],.036,'siding');
    }
    const tube=storyPart(spy,'a-entity',{position:'0 1.33 0',rotation:'80 0 0'});
    storyPart(tube,'a-cylinder',{radius:.10,height:.82,color:'#8b703e',material:{color:'#8b703e',metalness:.65,roughness:.55}});
    storyPart(tube,'a-cylinder',{position:'0 0.42 0',radius:.145,height:.13,color:'#8c7146'});
    storyPart(tube,'a-cylinder',{position:'0 0.49 0',radius:.12,height:.025,material:{color:'#526666',metalness:.3,roughness:.2}});
    storyPart(tube,'a-cylinder',{position:'0 -0.46 0',radius:.065,height:.17,color:'#41362c'});
    furnitureColliders.push({x:watchroomSpyglass.x,y:floor,z:watchroomSpyglass.z,angle:0,w:.45,d:.45,h:1.6});

    // Orville's old, extinguished brass lantern on a barrel.
    const lamp=storyPart(scene,'a-entity',{position:{x:watchroomLantern.x,y:floor+1.1,z:watchroomLantern.z}});
    storyPart(lamp,'a-cylinder',{position:'0 0.045 0',radius:.15,height:.09,material:{color:'#665337',metalness:.55,roughness:.75}});
    storyPart(lamp,'a-cylinder',{position:'0 0.235 0',radius:.105,height:.28,material:{color:'#a69266',transparent:true,opacity:.28,roughness:.35,depthWrite:false}});
    storyPart(lamp,'a-cone',{position:'0 0.43 0','radius-bottom':.16,'radius-top':.055,height:.14,material:{color:'#665337',metalness:.6,roughness:.8}});
    for(let i=0;i<4;i++){
        const angle=i*Math.PI/2;
        storyPart(lamp,'a-cylinder',{position:{x:Math.sin(angle)*.115,y:.23,z:Math.cos(angle)*.115},radius:.012,height:.32,color:'#56462e'});
    }
    storyPart(lamp,'a-torus',{position:'0 0.55 0',radius:.075,'radius-tubular':.012,color:'#665337'});
    // Scattered traces near the upper stairs, no new obstruction.
    for(let i=0;i<7;i++){
        const smear=storyEllipsoid(scene,-.9-i*.37,floor+.012,2.8-i*.48,.22+(i%3)*.11,.012,.35,'#304940');
        smear.setAttribute('material',{color:'#304940',roughness:.25,metalness:.12});
    }
    const journal=document.getElementById('watchroomJournal');
    journal.addEventListener('close',closeWatchroomDiary);
    document.getElementById('watchroomJournalClose').addEventListener('click',()=>journal.close());
    document.getElementById('watchroomJournalPrevious').addEventListener('click',()=>turnWatchroomDiaryPage(-1));
    document.getElementById('watchroomJournalNext').addEventListener('click',()=>turnWatchroomDiaryPage(1));
    document.getElementById('diaryFlip').addEventListener('animationend',completeWatchroomDiaryTurn);
    journal.addEventListener('keydown',event=>{
        if(event.code!=='ArrowLeft'&&event.code!=='ArrowRight')return;
        event.preventDefault();event.stopPropagation();
        if(!event.repeat)turnWatchroomDiaryPage(event.code==='ArrowRight'?1:-1);
    });
}

function updateWatchroomThoughts(position,now=millis()){
    const onFloor=playerInside && Math.abs(position.y-playerEyeHeight-watchroomFloor)<.7 &&
        !(Math.abs(position.x-stairOffset)<stairwellHalfWidth && position.z>stairwellBack && position.z<stairStart);
    if(!onFloor || npcDialogueActive() || combatActive() || guardianTransitionActive() ||
        finalBossLocksMovement() || document.getElementById('watchroomJournal')?.open)return;
    const deskDistance=Math.hypot(position.x-watchroomDesk.x,position.z-watchroomDesk.z);
    const prompt=document.getElementById('storyPrompt');
    if(deskDistance<2.6 && !prompt.textContent)prompt.textContent='Click to read the diary';
    // Existing player-thought presentation, one memory at a time. Nothing
    // repeats or interrupts other story lines when the player walks away.
    if(now<storyMessageUntil)return;
    if(watchroomDiaryThoughtPending){
        watchroomDiaryThoughtPending=false;watchroomDiaryThoughtSeen=true;
        storyMessage("He never finished this entry... What was so urgent?",4500);
        return;
    }
    for(const memory of watchroomMemories){
        if(watchroomMemorySeen.has(memory.id))continue;
        if(memory.anchor && Math.hypot(position.x-memory.anchor.x,position.z-memory.anchor.z)>memory.range)continue;
        if(memory.window && watchroomWindowProximity(position)<.25)continue;
        watchroomMemorySeen.add(memory.id);
        storyMessage(memory.text,Math.max(3800,Math.min(5800,memory.text.length*52)));
        break;
    }
}
