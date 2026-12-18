// Opening story: the keeper, his last note and the locked entrance.
let hasKey = false;
let keeperNotePickedUp = false;
let keeperKeyRevealed = false;
let keeperKeyEntity = null;
let keeperKeyTarget = null;
let doorUnlocked = false;
let keyInserted = false;
let insertedKey;
let keyInsertionStarted = 0;
let keyInsertionComplete = false;
let keyTurnStarted = null;
let keyTurnComplete = false;
let keyTurnPivot;
const insertedKeyLength = 0.46;
const keyTurnDuration = 600;
let bodyDiscovered = false;
let doorHinge;
let doorAngle = 0;
let storyTargets = [];
let storyMessageUntil = 0;
let storyInstructionUntil=0, storyInstructionText="";
let openingStartedAt = null;
const openingThoughts = [
    {text:"It has been hours since the lighthouse went dark.", duration:3400},
    {text:"It is not like Orville to disappear without a trace.", duration:3400},
    {text:"Even in this weather, I should have seen its light from the sea.", duration:3900},
    {text:"...I must find him.", duration:2200}
];
let openingThoughtIndex = -1;
let openingFadeAt = null;
let openingAwaitingWake=false,openingWakeRequested=false;
let openingCinematicComplete = false;
const openingFadeMs = 4650;
const openingLineFadeMs = 400;
const glassTrailPoints = [[3,13.3],[6,13.8],[10,11.5],[13.5,7],[15,2],[14,-4],[13.5,-8],[11,-12],[8.9,-15.7]];
let glassDiscovered = false;

function storyPart(parent, type, attrs) {
    let part = document.createElement(type);
    for (let name in attrs) part.setAttribute(name, attrs[name]);
    parent.appendChild(part);
    return part;
}

function storyBox(parent, x, y, z, width, height, depth, color) {
    return storyPart(parent, 'a-box', {position: {x,y,z}, width,height,depth,color});
}

function storyEllipsoid(parent, x, y, z, sx, sy, sz, color) {
    return storyPart(parent, 'a-sphere', {
        position: {x,y,z}, radius: 1, scale: {x:sx,y:sy,z:sz},
        color, segmentsWidth: 16, segmentsHeight: 12
    });
}

function storyLimb(parent, a, b, radius, color) {
    let T = AFRAME.THREE;
    let start = new T.Vector3(...a), end = new T.Vector3(...b);
    let middle = start.clone().add(end).multiplyScalar(0.5);
    let limb = storyPart(parent, 'a-cylinder', {
        position: middle, height: start.distanceTo(end), radius, color
    });
    limb.object3D.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), end.sub(start).normalize());
    return limb;
}

function storyMessage(message, duration = 5000) {
    let box = document.getElementById('storyMessage');
    box.textContent = message;
    box.hidden = false;
    storyMessageUntil = millis() + duration;
}

// Objectives and feedback belong to the small bottom prompt, never the thought box.
function storyInstruction(message,duration=5000){
    storyInstructionText=message;
    storyInstructionUntil=millis()+duration;
    document.getElementById('storyPrompt').textContent=message;
}
function renderStoryInstruction(){
    const prompt=document.getElementById('storyPrompt');
    if(millis()<storyInstructionUntil && !prompt.textContent.startsWith('The vengeful ghost blocks your way.')){
        prompt.textContent=storyInstructionText;
    }
}

// A hesitant opening and two deliberately uneven waking blinks.
function openingEyeAmount(elapsed){
    const phases=[[0,0],[850,.42],[1400,.78],[2000,.18],[2550,.89],[3050,.89],[3450,0],[3580,0],[3980,.72],[4650,1]];
    for(let i=1;i<phases.length;i++){
        if(elapsed<=phases[i][0]){
            const [start,a]=phases[i-1], [end,b]=phases[i];
            const t=Math.max(0,Math.min(1,(elapsed-start)/(end-start)));
            return a+(b-a)*t*t*(3-2*t);
        }
    }
    return 1;
}

// Focus recovers across the whole waking sequence, independently of the eyelids.
// The canvas alone is defocused. Layer the eyelids below the 2D HUD while
// waking, so the feathered edge cannot obscure inventory, prompts or text.
function updateWakingFocus(elapsed){
    const t=Math.max(0,Math.min(1,elapsed/openingFadeMs));
    const canvas=document.getElementById('VRScene')?.canvas;
    const cover=document.getElementById('arrivalCover');
    if(cover)cover.style.zIndex=t>=1?'':'19';
    if(!canvas)return;
    const blur=18*(1-t*t*(3-2*t));
    canvas.style.filter=t>=1?'':'blur('+blur.toFixed(2)+'px)';
}

// Weather fades in once the eyes begin to open, without dipping on each blink.
function openingSoundAmount(now=millis()){
    if(openingCinematicComplete)return 1;
    if(openingFadeAt===null)return 0;
    const t=Math.max(0,Math.min(1,(now-openingFadeAt)/openingFadeMs));
    return t*t*(3-2*t);
}

// The dark overlay has an almond-shaped hole. Both eyelids curve toward
// the corners; the upper one opens more than the lower one.
function openingEyePath(amount){
    const outside='M -120 -120 H 1120 V 1120 H -120 Z';
    if(amount<=.005)return outside;
    const rx=410+850*Math.pow(amount,1.7);
    const ry=1600*Math.pow(amount,1.65);
    const left=500-rx,right=500+rx;
    return outside+' M '+left+' 500 C '+(left+rx*.56)+' '+(500-ry)+' '+(right-rx*.56)+' '+(500-ry)+' '+right+' 500 C '+(right-rx*.56)+' '+(500+ry*.76)+' '+(left+rx*.56)+' '+(500+ry*.76)+' '+left+' 500 Z';
}

function requestOpeningWake(){
    if(!openingAwaitingWake || openingWakeRequested || openingCinematicComplete)return false;
    openingWakeRequested=true;
    document.getElementById('arrivalWake').hidden=true;
    document.getElementById('arrivalCover').style.cursor='';
    return true;
}

// Accept an ordinary click anywhere on the black screen, even if the game
// canvas (rather than the text button) receives the event. Window-level audio
// unlocking runs before this document capture handler.
function handleOpeningWakeInput(event){
    if(event.type==='keydown' && !['Enter','Space'].includes(event.code))return;
    if(event.type!=='keydown' && event.button!==undefined && event.button!==0)return;
    if(!requestOpeningWake())return;
    if(typeof playInteractionClick==='function')playInteractionClick();
    event.preventDefault();
    event.stopPropagation();
}


// Narration owns the black opening screen, never the gameplay subtitle HUD.
function updateOpeningCinematic(now=millis()){
    if(openingCinematicComplete)return false;
    if(openingStartedAt===null)openingStartedAt=now;
    const cover=document.getElementById('arrivalCover');
    const text=document.getElementById('arrivalText');
    let elapsed=Math.max(0,now-openingStartedAt);
    let index=0;
    while(index<openingThoughts.length && elapsed>=openingThoughts[index].duration){
        elapsed-=openingThoughts[index].duration;
        index++;
    }
    if(index<openingThoughts.length){
        if(index!==openingThoughtIndex){
            openingThoughtIndex=index;
            text.textContent=openingThoughts[index].text;
            text.hidden=false;
        }
        const fade=Math.max(0,Math.min(1,elapsed/openingLineFadeMs,(openingThoughts[index].duration-elapsed)/openingLineFadeMs));
        text.style.opacity=String(fade*fade*(3-2*fade));
        cover.style.opacity='1';
        return true;
    }
    // The final sentence disappears before the world is revealed.
    text.style.opacity='0';
    text.hidden=true;
    if(openingFadeAt===null){
        if(!openingWakeRequested){
            openingAwaitingWake=true;
            document.getElementById('arrivalWake').hidden=false;
            cover.style.cursor='pointer';
            return true;
        }
        openingAwaitingWake=false;
        document.getElementById('arrivalWake').hidden=true;
        openingFadeAt=now;
        if(boatArrival && !boatArrival.docked && boatArrival.started===null)boatArrival.started=now;
        faceTeleportDirection({x:0,y:0,z:-1});
    }
    const elapsedReveal=now-openingFadeAt;
    const eye=openingEyeAmount(elapsedReveal);
    updateWakingFocus(elapsedReveal);
    const mask=document.getElementById('arrivalEyeMask');
    document.getElementById('arrivalEyePath').setAttribute('d',openingEyePath(eye));
    mask.removeAttribute('hidden');
    cover.style.background='transparent';
    if(elapsedReveal<openingFadeMs)return true;
    cover.hidden=true;
    openingCinematicComplete=true;
    return false;
}

function addStoryTarget(entity, action, label, range = 4) {
    storyTargets.push({entity, action, label, range, enabled: true});
    return storyTargets[storyTargets.length - 1];
}

function setupOpeningStory() {
    let scene = document.getElementById('VRScene');
    buildEntrance(scene);
    buildKeeper(scene);
    buildDiscoveryClues(scene);
    document.addEventListener('click', storyClick);
    for(const eventName of ['pointerdown','click','keydown']){
        document.addEventListener(eventName,handleOpeningWakeInput,true);
    }
    let note = document.getElementById('keeperNote');
    note.addEventListener('click', function (event) {
        event.stopPropagation();
        if(typeof playInteractionClick==='function')playInteractionClick();
        note.close();
    });
    note.addEventListener('close', revealKeeperKey);
    // Prevent WASD from reaching the scene while reading the note.
    for (let eventName of ['keydown', 'keypress']) {
        window.addEventListener(eventName, function (event) {
            if (note.open && ['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(event.key.toLowerCase())) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        }, true);
    }
}

// The note is mandatory: the key becomes visible and clickable only after
// the player has opened the note and returned to the 3D scene.
function revealKeeperKey(){
    if(!keeperNotePickedUp || keeperKeyRevealed || hasKey || !keeperKeyEntity || !keeperKeyTarget)return;
    keeperKeyRevealed=true;
    keeperKeyEntity.setAttribute('visible',true);
    keeperKeyTarget.enabled=true;
}

// Load the scanned key, keeping a simple fallback if the local asset is missing.
function createKeeperKey(parent,length,highlight=false) {
    let root=storyPart(parent,'a-entity',{});
    let fallback=storyPart(root,'a-entity',{rotation:'90 0 -90',scale:(length/0.33)+' '+(length/0.33)+' '+(length/0.33)});
    storyPart(fallback,'a-torus',{position:'0 0.09 0',radius:0.065,'radius-tubular':0.014,color:'#b79a67'});
    storyBox(fallback,0,-0.05,0,0.025,0.20,0.025,'#b79a67');
    storyBox(fallback,0.035,-0.14,0,0.075,0.025,0.025,'#b79a67');
    let model=storyPart(root,'a-entity',{'gltf-model':'url(models/key_03__photogrammetry_3d_scan/scene.gltf)',scale:{x:length/0.0978068,y:length/0.0978068,z:length/0.0978068}});
    model.addEventListener('model-loaded',()=>{
        fallback.setAttribute('visible',false);
        if(highlight){
            model.object3D.traverse(child=>{
                if(child.isMesh && child.material && child.material.emissive){
                    child.material=child.material.clone();
                    child.material.emissive.set('#b99b64');
                    child.material.emissiveIntensity=0.18;
                }
            });
        }
    });
    model.addEventListener('model-error',()=>model.setAttribute('visible',false));
    return root;
}

function buildEntrance(scene) {
    // The existing cone has a 20-degree opening facing positive Z.
    let frame = storyPart(scene, 'a-entity', {position: '0 0 12'});
    for (let side of [-1,1]) {
        for (let i = 0; i < 6; i++) {
            let block = storyBox(frame, side * 2.22, 0.32 + i * 0.62, 0, 0.42, 0.60, 0.55, '#706b61');
            block.setAttribute('material', {src:'#stoneWall', color:'#a49c8b', roughness:1});
        }
    }
    let lintel = storyBox(frame, 0, 3.80, 0, 4.85, 0.40, 0.60, '#81796b');
    lintel.setAttribute('material', {src:'#stoneWall', color:'#a49c8b', roughness:1});
    doorHinge = storyPart(scene, 'a-entity', {position:'-2.05 0 12'});
    for (let i = 0; i < 10; i++) {
        let x = 0.205 + i * 0.41;
        let plank = storyBox(doorHinge, x, 1.82, 0, 0.404, 3.68, 0.19,
            ['#60432e','#513b29','#684a33','#59402d'][i%4]);
        applyArchitectureMaterial(plank, 'door', 0.12, 1);

    }
    for (let y of [0.65,2.9]) {
        applyArchitectureMaterial(storyBox(doorHinge, 2.05,y,0.13,4.05,0.14,0.10,'#343638'), 'rust', 4, 1);
        for (let i = 0; i < 5; i++) {
            storyEllipsoid(doorHinge, 0.35+i*0.85,y,0.19,0.045,0.045,0.035,'#77736c');
        }
    }
    applyArchitectureMaterial(storyBox(doorHinge,3.65,1.65,0.16,0.28,0.42,0.09,'#777051'), 'rust');
    // A dark keyhole replaces the decorative yellow ring.
    storyPart(doorHinge,'a-cylinder',{position:'3.65 1.69 0.213',rotation:'90 0 0',radius:0.039,height:0.009,color:'#15120f'});
    storyBox(doorHinge,3.65,1.64,0.215,0.038,0.085,0.012,'#15120f');
    // Rotate the lock pivot around its outward-facing shaft, not the door hinge.
    keyTurnPivot=storyPart(doorHinge,'a-entity',{position:'3.65 1.69 0.213',visible:false});
    insertedKey=createKeeperKey(keyTurnPivot,insertedKeyLength);
    insertedKey.setAttribute('rotation','0 -90 0');
    // Keep the shaft tip in the keyhole despite the larger model.
    insertedKey.setAttribute('position','0 0 0.45');
    addStoryTarget(doorHinge, function () {
        if (!hasKey) {
            storyMessage("It's locked...");
        } else if (!keyInserted) {
            keyInserted=true;
            keyInsertionStarted=millis();
            if(typeof playGameSound==='function')playGameSound('key-insert',1.25);
            keyTurnPivot.setAttribute('visible',true);
            inventoryMarkKeyUsed();
            storyMessage("The key fits.");
        } else if (keyInsertionComplete && keyTurnStarted===null && !doorUnlocked) {
            keyTurnStarted=millis();
        }
    }, 'Push the door', 5);
}

function buildKeeper(scene) {
    let body = storyPart(scene, 'a-entity', {
        position:{x:corpseSite.x,y:groundHeight(corpseSite.x,corpseSite.z)+0.03,z:corpseSite.z},
        rotation:'0 25 0'
    });
    let coat = '#3c4447', trousers = '#383b40', boots = '#302b26';
    storyEllipsoid(body,0,0.23,0,0.29,0.23,0.49,coat);
    storyEllipsoid(body,0,0.22,-0.60,0.16,0.15,0.19,'#9d8e7c');
    storyEllipsoid(body,0,0.28,-0.67,0.17,0.09,0.19,'#555a5a');
    storyEllipsoid(body,0,0.17,0.40,0.25,0.16,0.24,trousers);
    for (let side of [-1,1]) {
        storyLimb(body,[side*0.22,0.22,-0.28],[side*0.40,0.13,0.02],0.105,coat);
        storyLimb(body,[side*0.40,0.13,0.02],[side*0.48,0.10,0.30],0.085,coat);
        storyEllipsoid(body,side*0.48,0.10,0.34,0.08,0.05,0.11,'#9d8e7c');
        storyLimb(body,[side*0.13,0.17,0.42],[side*0.18,0.13,0.79],0.12,trousers);
        storyLimb(body,[side*0.18,0.13,0.79],[side*0.22,0.11,1.11],0.09,trousers);
        storyEllipsoid(body,side*0.22,0.10,1.20,0.11,0.10,0.22,boots);
    }
    for (let z of [-0.25,-0.05,0.15]) storyEllipsoid(body,0,0.46,z,0.035,0.018,0.035,'#a58c63');

    // A fallen paper note next to the keeper, with a generous click target.
    let paper = storyPart(body,'a-entity',{position:'0.70 0.07 -0.05',rotation:'0 -18 0'});
    let paperSheet = storyBox(paper,0,0,0,0.42,0.025,0.56,'#ffffff');
    paperSheet.setAttribute('material', {src:'#keeperPaperTexture', roughness:1, color:'#ffffff'});
    for (let i=0;i<6;i++) storyBox(paper,-0.025,0.016,-0.18+i*0.06,0.27-(i%3)*0.04,0.003,0.009,'#6b5740');
    storyPart(paper,'a-box',{width:0.70,height:0.25,depth:0.76,material:'transparent: true; opacity: 0; depthWrite: false'});
    addStoryTarget(paper, function () {
        if (document.pointerLockElement) document.exitPointerLock();
        document.getElementById('keeperNote').showModal();
        keeperNotePickedUp=true;
        if(typeof playInteractionSound==='function')playInteractionSound('bookflip',.85);
    }, 'Pick up the note');

    let key = createKeeperKey(body,0.46,true);
    keeperKeyEntity=key;
    key.setAttribute('visible',false);
    key.setAttribute('position','-0.70 0.105 0.42');
    key.setAttribute('rotation','0 25 0');
    storyPart(key,'a-box',{width:0.62,height:0.22,depth:0.36,material:'transparent: true; opacity: 0; depthWrite: false'});
    let target = addStoryTarget(key,function () {
        if (hasKey || !keeperKeyRevealed) return;
        hasKey = true;
        target.enabled = false;
        const source=inventoryWorldSource(key);
        key.setAttribute('visible',false);
        inventoryAcquire('key',source);
        storyMessage("His beloved lighthouse key... I'll find out what happened, my love. I promise.");
    },'Pick up the brass key');
    keeperKeyTarget=target;
    target.enabled=false;
}

// Raycast only against story objects, using the cursor or the center of a locked pointer.
function storyClick(event) {
    let scene = document.getElementById('VRScene');
    let note = document.getElementById('keeperNote');
    if (!openingCinematicComplete || guardianTransitionActive() || note.open || document.getElementById('watchroomJournal')?.open || npcDialogueActive() || teddyWorkshopActive() || woodWorkshopActive() || combatActive() || finalBossLocksMovement() || (typeof finalBossIsPeaceful==='function' && finalBossIsPeaceful()) || !scene.camera || !scene.canvas || event.target !== scene.canvas) return;
    let rect = scene.canvas.getBoundingClientRect();
    let T = AFRAME.THREE;
    let pointer = document.pointerLockElement ? new T.Vector2(0,0) :
        new T.Vector2((event.clientX-rect.left)/rect.width*2-1, -(event.clientY-rect.top)/rect.height*2+1);
    let ray = new T.Raycaster();
    ray.setFromCamera(pointer,scene.camera);
    let nearest = null, distance = Infinity;
    for (let target of storyTargets) {
        if (!target.enabled || target.entity.getAttribute("visible") === false || !target.entity.object3D.visible) continue;
        let hit = ray.intersectObject(target.entity.object3D,true)[0];
        if (hit && hit.distance <= target.range && hit.distance < distance) {
            nearest = target;
            distance = hit.distance;
        }
    }
    if (nearest) {
        if(typeof playInteractionClick==='function')playInteractionClick();
        nearest.action();
    }
}

function updateOpeningStory(position) {
    let nearBody = Math.hypot(position.x-corpseSite.x,position.z-corpseSite.z)<4;
    let nearDoor = Math.hypot(position.x,position.z-12)<5;
    if (!bodyDiscovered && nearBody) {
        bodyDiscovered = true;
        storyMessage("No! Orville...it can't be. What happened to you?");
    }
    if (!bodyDiscovered && !glassDiscovered && !hasKey && !doorUnlocked &&
        glassTrailPoints.some(([x,z])=>Math.hypot(position.x-x,position.z-z)<1.05)) {
        glassDiscovered = true;
        storyMessage("Hold on, are those shards of glass around the side of the tower?", 5500);
    }
    if (millis()>storyMessageUntil) document.getElementById('storyMessage').hidden=true;
    document.getElementById('storyPrompt').textContent = nearBody ? (hasKey ? 'Read the note again' : keeperKeyRevealed ? 'Pick up the brass key' : 'Pick up the note') : nearDoor && !doorUnlocked ? (!hasKey ? 'Push the door' : !keyInserted ? 'Insert the key' : keyTurnStarted!==null ? 'Turning the key…' : keyInsertionComplete ? 'Push the door' : 'Inserting the key…') : '';
    if(keyInserted && !keyInsertionComplete){
        let t=Math.min(1,(millis()-keyInsertionStarted)/350);
        let ease=t*t*(3-2*t);
        // The key moves toward the lock and remains attached to the door hinge.
        insertedKey.setAttribute('position',{x:0,y:0,z:0.45+(0.15-0.45)*ease});
        if(t>=1)keyInsertionComplete=true;
    }
    if(keyTurnStarted!==null && !keyTurnComplete){
        let t=Math.min(1,(millis()-keyTurnStarted)/keyTurnDuration);
        let ease=t*t*(3-2*t);
        keyTurnPivot.setAttribute('rotation',{x:0,y:0,z:-90*ease});
        if(t>=1){
            keyTurnComplete=true;
            doorUnlocked=true;
            if(typeof playGameSound==='function')playGameSound('door-push',1.3);
            storyMessage("I need to find out what happened.");
        }
    }
    if (doorUnlocked && doorAngle<100) {
        doorAngle = Math.min(100,doorAngle+deltaTime*0.065);
        doorHinge.setAttribute('rotation',{x:0,y:doorAngle,z:0});
    }

    return position;
}

 // A trail of broken glass leads from the entrance toward the keeper.
function buildDiscoveryClues(scene) {
    for (let i = 0; i < glassTrailPoints.length; i++) {
        let [x,z] = glassTrailPoints[i];
        for (let j = 0; j < 3; j++) {
            let piece = storyPart(scene,'a-triangle',{
                position:{x:x+(j-1)*0.26,y:groundHeight(x,z)+0.06,z:z+j*0.12},
                rotation:{x:-90,y:0,z:i*37+j*83},
                scale:'0.34 0.34 0.34',
                material:'color: #a0b9bc; metalness: 0.35; roughness: 0.18; emissive: #627c82; emissiveIntensity: 0.25; side: double'
            });
        }
    }
    let x=corpseSite.x+0.9,z=corpseSite.z+0.8;
    let lamp=storyPart(scene,'a-entity',{position:{x,y:groundHeight(x,z)+.02,z}});
    const fallback=storyPart(lamp,'a-entity',{position:'0 .22 0',rotation:'0 0 65'});
    storyPart(fallback,'a-cylinder',{radius:0.13,height:0.05,position:'0 -0.14 0',color:'#554331'});
    storyPart(fallback,'a-cylinder',{radius:0.13,height:0.05,position:'0 0.14 0',color:'#554331'});
    storyPart(fallback,'a-cylinder',{radius:0.09,height:0.23,material:'shader: flat; color: #dca16a'});
    for (let side of [-1,1]) storyBox(fallback,side*0.10,0,0,0.025,0.25,0.025,'#44382e');
    mountLanternModel(lamp,'gas_lantern',.48,fallback,{grounded:true,tilt:65,lit:true});
    storyPart(lamp,'a-entity',{position:'0 .22 0',light:'type: point; color: #e9a66a; intensity: 3; distance: 5; decay: 2'});
}

