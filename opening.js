// Opening story: the keeper, his last note and the locked entrance.
let hasKey = false;
let doorUnlocked = false;
let bodyDiscovered = false;
let doorHinge;
let doorAngle = 0;
let storyTargets = [];
let storyMessageUntil = 0;
let openingStarted = false;
let previousStoryPosition = null;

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
    let note = document.getElementById('keeperNote');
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
    storyPart(doorHinge,'a-torus',{position:'3.65 1.68 0.24',radius:0.12,'radius-tubular':0.025,color:'#a48b57'});
    storyBox(doorHinge,3.65,1.52,0.22,0.055,0.09,0.015,'#201b17');
    addStoryTarget(doorHinge, function () {
        if (!hasKey) storyMessage("Locked... Wait, is that broken glass around the side of the tower?");
        else if (!doorUnlocked) {
            doorUnlocked = true;
            storyMessage("The key fits. I need to find out what happened.");
        }
    }, 'Click the door', 5);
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
    storyBox(paper,0,0,0,0.42,0.025,0.56,'#cdbb92');
    for (let i=0;i<6;i++) storyBox(paper,-0.025,0.016,-0.18+i*0.06,0.27-(i%3)*0.04,0.003,0.009,'#6b5740');
    storyPart(paper,'a-box',{width:0.70,height:0.25,depth:0.76,material:'transparent: true; opacity: 0; depthWrite: false'});
    addStoryTarget(paper, function () {
        if (document.pointerLockElement) document.exitPointerLock();
        document.getElementById('keeperNote').showModal();
    }, 'Click the note to read it');

    let key = storyPart(body,'a-entity',{position:'-0.48 0.19 0.38',rotation:'-90 0 25'});
    storyPart(key,'a-torus',{radius:0.065,'radius-tubular':0.014,color:'#e2b85f'});
    storyBox(key,0,-0.13,0,0.025,0.17,0.025,'#e2b85f');
    storyBox(key,0.035,-0.20,0,0.075,0.025,0.025,'#e2b85f');
    storyPart(key,'a-box',{width:0.33,height:0.43,depth:0.25,material:'transparent: true; opacity: 0; depthWrite: false'});
    let target = addStoryTarget(key,function () {
        if (hasKey) return;
        hasKey = true;
        target.enabled = false;
        key.setAttribute('visible',false);
        document.getElementById('keyHUD').hidden = false;
        storyMessage("His lighthouse key... I'll find out what happened. I promise.");
    },'Click the key to collect it');
}

// Raycast only against story objects, using the cursor or the center of a locked pointer.
function storyClick(event) {
    let scene = document.getElementById('VRScene');
    let note = document.getElementById('keeperNote');
    if (note.open || !scene.camera || !scene.canvas || event.target !== scene.canvas) return;
    let rect = scene.canvas.getBoundingClientRect();
    let T = AFRAME.THREE;
    let pointer = document.pointerLockElement ? new T.Vector2(0,0) :
        new T.Vector2((event.clientX-rect.left)/rect.width*2-1, -(event.clientY-rect.top)/rect.height*2+1);
    let ray = new T.Raycaster();
    ray.setFromCamera(pointer,scene.camera);
    let nearest = null, distance = Infinity;
    for (let target of storyTargets) {
        if (!target.enabled) continue;
        let hit = ray.intersectObject(target.entity.object3D,true)[0];
        if (hit && hit.distance <= target.range && hit.distance < distance) {
            nearest = target;
            distance = hit.distance;
        }
    }
    if (nearest) nearest.action();
}

function updateOpeningStory(position) {
    if (!openingStarted) {
        openingStarted = true;
        storyMessage("The light should have been visible from miles away. Why has he stopped answering my letters?",8000);
    }
    if (!bodyDiscovered && Math.hypot(position.x-corpseSite.x,position.z-corpseSite.z)<4) {
        bodyDiscovered = true;
        storyMessage("No... It can't be him. What happened to you?");
    }
    if (millis()>storyMessageUntil) document.getElementById('storyMessage').hidden=true;
    let nearBody = Math.hypot(position.x-corpseSite.x,position.z-corpseSite.z)<4;
    let nearDoor = Math.hypot(position.x,position.z-12)<5;
    document.getElementById('storyPrompt').textContent = nearBody ? (hasKey ? 'Click the note to read it' : 'Click the note or the brass key') : nearDoor && !doorUnlocked ? 'Click the door' : '';
    if (doorUnlocked && doorAngle<100) {
        doorAngle = Math.min(100,doorAngle+deltaTime*0.065);
        doorHinge.setAttribute('rotation',{x:0,y:doorAngle,z:0});
    }
    // Hollow tower walls need radial collision, not a solid cone bounding box.
    let r=Math.hypot(position.x,position.z);
    let wall=12-3*constrain((position.y-1.65)/40,0,1);
    let entrance=position.z>0 && Math.abs(position.x)<1.65 && position.y<4.8;
    if(!doorUnlocked && r<12.35){
        let angle=Math.atan2(position.z,position.x);
        world.setUserPosition(Math.cos(angle)*12.35,position.y,Math.sin(angle)*12.35);
        position=world.getUserPosition();
    } else if(previousStoryPosition && position.y<42.0 && !(entrance && doorAngle>75)){
        let oldWall=12-3*constrain((previousStoryPosition.y-1.65)/40,0,1);
        let inside=Math.hypot(previousStoryPosition.x,previousStoryPosition.z)<oldWall;
        let limit=inside?wall-0.32:wall+0.32;
        if((inside && r>limit)||(!inside && r<limit)){
            let angle=Math.atan2(position.z,position.x);
            world.setUserPosition(Math.cos(angle)*limit,position.y,Math.sin(angle)*limit);
            position=world.getUserPosition();
        }
    }
    previousStoryPosition={x:position.x,y:position.y,z:position.z};
    return position;
}

 // A trail of broken glass leads from the entrance toward the keeper.
function buildDiscoveryClues(scene) {
    let points = [[3,13.3],[5.5,13.8],[8,13],[10.5,11.8],[13,10],[14.4,8.5]];
    for (let i = 0; i < points.length; i++) {
        let [x,z] = points[i];
        for (let j = 0; j < 3; j++) {
            let piece = storyPart(scene,'a-triangle',{
                position:{x:x+(j-1)*0.26,y:groundHeight(x,z)+0.06,z:z+j*0.12},
                rotation:{x:-90,y:0,z:i*37+j*83},
                scale:'0.24 0.24 0.24',
                material:'color: #a0b9bc; metalness: 0.35; roughness: 0.18; emissive: #627c82; emissiveIntensity: 0.25; side: double'
            });
        }
    }
    let x=corpseSite.x+0.9,z=corpseSite.z+0.8;
    let lamp=storyPart(scene,'a-entity',{position:{x,y:groundHeight(x,z)+0.24,z},rotation:'0 0 65'});
    storyPart(lamp,'a-cylinder',{radius:0.13,height:0.05,position:'0 -0.14 0',color:'#554331'});
    storyPart(lamp,'a-cylinder',{radius:0.13,height:0.05,position:'0 0.14 0',color:'#554331'});
    storyPart(lamp,'a-cylinder',{radius:0.09,height:0.23,material:'shader: flat; color: #dca16a'});
    for (let side of [-1,1]) storyBox(lamp,side*0.10,0,0,0.025,0.25,0.025,'#44382e');
    storyPart(lamp,'a-entity',{light:'type: point; color: #e9a66a; intensity: 3; distance: 5; decay: 2'});
}
