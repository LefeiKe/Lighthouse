let world;
let rockRadius = 32;
let islandRadius = 45;
let spawnZ = 37;
let dock;
let boatDeck;
let arrivalBoatEntity;
let arrivalBoatModel;
let boatArrival=null;
let boatWaitStarted=null;
const boatArrivalDuration=5800;
const boatApproachDistance=18;
// On the scanned boat, the pointed bow faces the island. Its clear forward
// compartment lies between the front bench and the bow.
const scannedBoatOptions={tapered:true,deckDrop:-.04,spawnOffsetZ:1,
    mooringOffset:-.15,bridgeOffset:-1.50,bridgeRise:.89,bridgeRamp:true,bridgeHalfDepth:.38};
let corpseSite = {x: 8, z: -17}; // Keeper lies behind the tower, hidden from the arrival route.
let ocean;
let spawnInitialized = false;
let oceanY = -3.05;
let groundY = -0.05;
const deepWaterDistance = 25;

let lantern;
let lanternGlow;
let lanternCamera;
let interiorLight = 0;
let lanternRange = 10;
let outdoorLanternRange = 15;
let lanternIntensity = 12;

function setup() {
    noCanvas();

    world = new AFrameP5.World('VRScene');
    world.setUserPosition(0, groundHeight(0, spawnZ) + 1.65, spawnZ);
    world.setFlying(false);
    world.setGravity({
        strength: 0.005,
        maxFallSpeed: 0.15,
        floorY: groundHeight(0, spawnZ),
        stepHeight: 0.5
    });

    addIslandTerrain();

    addCoastalDetails();
    addArrivalBoat();

    let towerBase = new AFrameP5.Cone({
        radiusBottom: 12,
        radiusTop: 11.7,
        height: 4,
        x: 0, y: 2, z: 0,
        asset: 'stoneWall',
        repeatX: 40, repeatY: 2,
        red: 255, green: 255, blue: 255,
        openEnded: true,
        side: 'double',
        segmentsRadial: 128,
        thetaStart: 10,
        thetaLength: 340
    });
    world.add(towerBase);
    applyStoneMaterial(towerBase, 40, 2, true);
    setupOpeningStory();
    
    // Tapered tower wall with real watchroom window openings.
    buildTowerWall();

    // Balcony and its stair opening are built with the other floors.

    for (let i = 0; i < 8; i++) {
        let angle = TWO_PI / 8 * i;
    
        let pillar = new AFrameP5.Box({
            width: 0.5,
            height: 7,
            depth: 0.5,
            x: cos(angle) * 8,
            y: 44,
            z: sin(angle) * 8,
            asset: 'stoneWall',
            repeatX: 2, repeatY: 28,
            red: 255, green: 255, blue: 255
        });
        world.add(pillar);
        applyStoneMaterial(pillar, 2, 28, false);
    }

    let roof = new AFrameP5.Cone({
        radiusBottom: 10,
        radiusTop: 0,
        height: 8,
        x: 0, y: 51, z: 0,
        asset: 'stoneWall',
        repeatX: 32, repeatY: 6,
        red: 255, green: 255, blue: 255
    });
    world.add(roof);
    applyArchitectureMaterial(roof.tag, 'steel', 12, 4);

    buildStraightStairs();
    buildArchitecture();
    buildInterior();
    setupGhosts();
    setupProgression();
    setupNPCDialogue();
    setupTeddyWorkshop();
    setupWoodWorkshop();
    setupFriendlyGhosts();
    setupCombat();
    setupFinalBoss();
    setupRain();
    setupCoastalAtmosphere();
    setupCoastalAudio();
    setupBackgroundMusic();
    setupDeveloperStages();

}

function draw() {
    if (!world) return;
    let position = world.getUserPosition();
    if (!spawnInitialized) {
        if (!document.querySelector('#VRScene').hasLoaded) return;
        // Wait for the hull bounds so the opening spawns on the real deck.
        if(!boatDeck){
            if(boatWaitStarted===null)boatWaitStarted=millis();
            if(millis()-boatWaitStarted<6000)return;
            setupFallbackArrivalBoat();
        }
        if(!boatDeck)return;
        const stage=selectedDeveloperStage();
        prepareDeveloperArrival(stage);
        if(stage!=='boat' && stage!=='opening'){
            // Direct stage jumps must not spawn on the boat first.
            setupTowerMovement();
            spawnInitialized=true;
            applyDeveloperStage(stage);
            return;
        }
        world.setGravity({strength:0.005,maxFallSpeed:0.15,floorY:boatDeck.y,stepHeight:0.5});
        world.setUserPosition(boatDeck.x,boatDeck.y+playerEyeHeight,boatDeck.z+(boatDeck.spawnOffsetZ||0));
        position = world.getUserPosition();
        if(Math.hypot(position.x-boatDeck.x,position.z-boatDeck.z-(boatDeck.spawnOffsetZ||0))>1)return;
        faceTeleportDirection({x:0,y:0,z:-1});
        setupTowerMovement();
        spawnInitialized = true;
        position=world.getUserPosition();
    }
    if(developerSpawnPending){
        updateLighting(developerSpawnPending.position);
        if(updateDeveloperSpawn())return;
    }
    updateMonsterAudio(position);
    updateInteriorAudio(position);
    // The ending's authored camera trajectory must not be pulled back onto
    // a tower surface by ordinary walking or gravity updates.
    if(finalBossCinematicActive()){
        updateFinalBoss(world.getUserPosition());
        return;
    }
    updateStoveAudio(position,guardianTransitionActive() || combatActive() || !openingCinematicComplete);
    updateNPCDialogue(millis(),position,!guardianTransitionActive() && !combatActive() && !teddyWorkshopActive() && !woodWorkshopActive() && !document.getElementById("keeperNote").open && !document.getElementById("watchroomJournal")?.open);
    updateWoodWorkshop();
    if(woodWorkshopActive())return;
    if(updateGuardianTransition())return;
    // Combat movement bypasses ordinary tower, boat, and dialogue constraints.
    if(combatBattle?.arena){
        world.setGravity({strength:.005,maxFallSpeed:.15,floorY:combatBattle.origin.y,stepHeight:.5});
        position=updateCombatMovement(combatBattle);
        updateCoastalAudio(position);
        updateCombat(position);
        return;
    }
    position = world.getUserPosition();
    position = updateBoatArrival(position);
    if(updateOpeningCinematic()){
        // The boat starts its visible approach as the player opens their eyes.
        // Keep weather and audio alive, but hold the player safely on the boat.
        movementKeys.clear();
        updateCoastalAudio(position,openingSoundAmount(millis()));
        updateLighting(position);
        updateOcean();
        updateRain(position);
        world.setGravity({strength:0.005,maxFallSpeed:0.15,floorY:boatDeck.y,stepHeight:0.5});
        return;
    }
    position = updateTowerMotion(position);
    updateCoastalAudio(position);
    if(!finalBossIsPeaceful()){
        position = updateOpeningStory(position);
        if(boatArrival?.docked && boatDeck && onBoatDeck(position.x,position.z) &&
            Math.abs(position.y-playerEyeHeight-boatDeck.y)<0.7){
            document.getElementById('storyPrompt').textContent='Walk across the plank to the dock.';
        }
        updateGhosts(position);
        const guardianPrompt=document.getElementById('storyPrompt').textContent;
        if(guardianTransitionActive() || (combatBattle && combatBattle.arena))return;
        if(!combatActive())updateFriendlyGhostVisuals(position);
        if(!combatActive() && !teddyWorkshopActive() && !npcDialogueActive())updateFriendlyGhosts(position);
        if(guardianPrompt.startsWith('The vengeful ghost blocks your way.'))document.getElementById('storyPrompt').textContent=guardianPrompt;
        updateWatchroomThoughts(position);
        renderStoryInstruction();
    }else{
        // Free exploration after the story: no repeat encounters or prompts.
        document.getElementById('storyPrompt').textContent='';
        document.getElementById('storyMessage').hidden=true;
        updateFriendlyGhostVisuals(position);
    }
    updateFinalBoss(position);
    updateCombat(position);
    // An encounter may relocate the player during this frame.
    position=world.getUserPosition();
    updateWalkingEffect();
    updateLighting(position);
    updateOcean();
    // Measure 25 world units from the irregular coastline along the radial direction.
    let offshore = Math.hypot(position.x,position.z) - islandRadius * coastScale(Math.atan2(position.z,position.x));
    if (offshore > deepWaterDistance && walkingSurface(position.x,position.z) < oceanY) {
        world.setUserPosition(0, groundHeight(0, spawnZ) + 1.65, spawnZ);
        position = world.getUserPosition();
        resetTowerMotion();
    }
    updateRain(position);
    world.setGravity({
        strength: 0.005,
        maxFallSpeed: 0.15,
        floorY: towerWalkingSurface(position, walkingSurface(position.x, position.z)),
        stepHeight: 0.5
    });
}

// Attach the lantern to the active camera created by A-Frame P5.
function updateLighting(position) {
    let scene = document.querySelector('#VRScene');
    let camera = scene.camera && scene.camera.el;
    if (!camera || !camera.hasLoaded) return;

    if (!lantern) {
        lantern = document.createElement('a-entity');
        lantern.setAttribute('position', {x: 0.34, y: -0.30, z: -0.60});

        // The earlier primitive lantern is only a fallback while the gas model loads.
        const fallback=storyPart(lantern,'a-entity',{});
        let parts = [
            ['a-cylinder', {radius: 0.105, height: 0.035, position: '0 -0.13 0', color: '#554331'}],
            ['a-cylinder', {radius: 0.105, height: 0.035, position: '0 0.13 0', color: '#554331'}],
            ['a-cone', {'radius-bottom': 0.11, 'radius-top': 0.045, height: 0.08, position: '0 0.19 0', color: '#554331'}],
            ['a-cylinder', {radius: 0.07, height: 0.22, color: '#ffca80', material: 'shader: flat; color: #ffca80; transparent: true; opacity: 0.72'}],
            ['a-sphere', {radius: 0.035, position: '0 -0.025 0', material: 'shader: flat; color: #fff2ba'}]
        ];
        for (let x of [-0.075, 0.075]) {
            for (let z of [-0.075, 0.075]) {
                parts.push(['a-box', {width: 0.015, height: 0.24, depth: 0.015, position: x + ' 0 ' + z, color: '#46382a'}]);
            }
        }
        for (let [type, attributes] of parts) {
            let part = document.createElement(type);
            for (let key in attributes) part.setAttribute(key, attributes[key]);
            fallback.appendChild(part);
        }

        mountLanternModel(lantern,'gas_lantern',.40,fallback,{lit:true});

        lanternGlow = document.createElement('a-entity');
        lanternGlow.setAttribute('light', {
            type: 'point', color: '#ffbf75',
            intensity: lanternIntensity, distance: lanternRange, decay: 2
        });
        lantern.appendChild(lanternGlow);
    }
    if (lanternCamera !== camera) {
        camera.appendChild(lantern);
        lanternCamera = camera;
    }

    // The wharfman is a ghost now: no physical lantern occluding the child.
    const ghostReunion=typeof finalBossGhostReunion==='function' && finalBossGhostReunion();
    lantern.setAttribute('visible',!ghostReunion);
    if(ghostReunion){
        lanternGlow.setAttribute('light','intensity',0);
        document.querySelector('#ambientLight').setAttribute('light','intensity',.24);
        document.querySelector('#moonLight').setAttribute('light','intensity',.20);
        return;
    }

    // Subtle flicker and natural lantern sway.
    let t = millis() / 1000;
    lantern.setAttribute('position', {
        x: 0.34 + sin(t * 1.4) * 0.012 + sin(walkPhase / 2) * 0.065 * walkBlend,
        y: -0.30 + sin(t * 1.9) * 0.009 + cos(walkPhase) * 0.065 * walkBlend,
        z: -0.60
    });

    // Fade the moonlight as the player crosses the lighthouse entrance.
    let radius = Math.hypot(position.x, position.z);
    let wallRadius = 12 - 3 * constrain((position.y - 1.65) / 40, 0, 1);
    let indoors = radius < wallRadius && position.y < 48;
    interiorLight = lerp(interiorLight, indoors ? 1 : 0, 0.06);
    const lightning=updateCoastalAtmosphere(position,t);
    if(finalBossIsPeaceful()){
        const ambient=document.querySelector('#ambientLight'),sun=document.querySelector('#moonLight');
        const dawn=peacefulDawnAmount();
        const tint=(a,b)=>'#'+coastalColorBlend(a,b,dawn).toString(16).padStart(6,'0');
        ambient.setAttribute('light','color',tint(0x7289a4,0xd5e1ef));
        ambient.setAttribute('light','intensity',lerp(lerp(.105,.005,interiorLight),lerp(.8,.48,interiorLight),dawn));
        sun.setAttribute('light','color',tint(0x8ca9c8,0xffddac));
        sun.setAttribute('light','intensity',lerp(lerp(.17,0,interiorLight),lerp(1.45,.65,interiorLight),dawn));
        lanternGlow.setAttribute('light','intensity',lerp(lanternIntensity,lerp(0,1.6,interiorLight),dawn));
        return;
    }
    lanternGlow.setAttribute('light','intensity',lanternIntensity*coastalLanternFlicker(t,1-coastalAtmosphere.strength,noise));
    lanternGlow.setAttribute('light', 'distance', lerp(outdoorLanternRange, lanternRange, interiorLight));
    // A little exterior moonlight becomes visible when standing at a watchroom
    // window, without brightening the rest of the tower.
    const windowLight=watchroomWindowProximity(position);
    document.querySelector('#ambientLight').setAttribute('light', 'intensity', lerp(0.105, 0.005, interiorLight)+windowLight*.035);
    document.querySelector('#moonLight').setAttribute('light', 'intensity', lerp(0.17, 0, interiorLight)+windowLight*.12+lightning*.34);
}

// Shared coastline profile for the visible terrain and player gravity.
function coastScale(angle) {
    return 1 + 0.10 * Math.sin(angle * 3 + 0.7)
             + 0.07 * Math.sin(angle * 5 - 0.4)
             + 0.035 * Math.cos(angle * 9);
}

function groundHeight(x, z) {
    let angle = Math.atan2(z, x);
    let radius = Math.hypot(x, z) / coastScale(angle);
    if (radius <= rockRadius) return groundY;
    if (radius < islandRadius) {
        return map(radius, rockRadius, islandRadius, groundY, oceanY);
    }
    if (radius < islandRadius + 18) {
        return map(radius, islandRadius, islandRadius + 18, oceanY, oceanY - 8);
    }
    return oceanY - 8;
}

// Build a radial mesh with irregular edges and world-space texture coordinates.
function terrainBand(inner, outer, innerY, outerY, texture, normal, tile, color) {
    let THREE = AFRAME.THREE;
    let vertices = [], uv = [], indices = [];
    let segments = 192;
    for (let i = 0; i <= segments; i++) {
        let angle = i / segments * TWO_PI;
        let scale = coastScale(angle);
        for (let [radius, y] of [[inner, innerY], [outer, outerY]]) {
            let x = Math.cos(angle) * radius * scale;
            let z = Math.sin(angle) * radius * scale;
            vertices.push(x, y, z);
            uv.push(x / tile, z / tile);
        }
        if (i < segments) {
            let a = i * 2;
            indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
    }
    let geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    let material = new THREE.MeshStandardMaterial({color, roughness: 1, side: THREE.DoubleSide});
    let loader = new THREE.TextureLoader();
    function loadMap(id, key) {
        if (!id) return;
        let image = document.getElementById(id);
        loader.load(image.src, function (map) {
            map.wrapS = map.wrapT = THREE.RepeatWrapping;
            if (key === 'map') map.colorSpace = THREE.SRGBColorSpace;
            material[key] = map;
            material.needsUpdate = true;
        });
    }
    loadMap(texture, 'map');
    loadMap(normal, 'normalMap');
    let entity = document.createElement('a-entity');
    entity.setObject3D('mesh', new THREE.Mesh(geometry, material));
    document.querySelector('#VRScene').appendChild(entity);
}

// Wrap the horizontal wave crests around the irregular coastline.
// U follows the shore; V measures the distance out to sea, in texture tiles.
function oceanMeshData() {
    const segments=192, tile=8;
    const repeats=Math.round(2*Math.PI*islandRadius/tile);
    const distances=[-4,0,8,18,32,50,80,120,180,280,420];
    const stride=distances.length;
    const vertices=[],uv=[],indices=[];
    for(let i=0;i<=segments;i++){
        const angle=2*Math.PI*(i%segments)/segments;
        const shore=islandRadius*coastScale(angle);
        for(let j=0;j<stride;j++){
            const distance=j===stride-1?460-shore:distances[j];
            const radius=shore+distance;
            vertices.push(Math.cos(angle)*radius,oceanY+.01,Math.sin(angle)*radius);
            uv.push(i/segments*repeats,distance/tile);
            if(i<segments && j<stride-1){
                const a=i*stride+j,b=a+stride;
                indices.push(a,b,a+1,a+1,b,b+1);
            }
        }
    }
    return {vertices,uv,indices,segments,stride,repeats};
}

function addOcean(scene) {
    const T=AFRAME.THREE;
    const data=oceanMeshData();
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(data.vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
    geometry.setIndex(data.indices);
    geometry.computeVertexNormals();
    const material=new T.MeshStandardMaterial({
        color:'#8296aa',roughness:.48,metalness:.08,side:T.DoubleSide,
        transparent:true,opacity:.94,depthWrite:false
    });
    const loader=new T.TextureLoader();
    for(const [id,key] of [['water','map'],['waterNormal','normalMap']]){
        const image=document.getElementById(id);
        loader.load(image.src,texture=>{
            texture.wrapS=texture.wrapT=T.RepeatWrapping;
            if(key==='map')texture.colorSpace=T.SRGBColorSpace;
            material[key]=texture;
            material.needsUpdate=true;
        });
    }
    ocean=document.createElement('a-entity');
    ocean.setObject3D('mesh',new T.Mesh(geometry,material));
    scene.appendChild(ocean);
}

function addIslandTerrain() {
    let scene = document.querySelector('#VRScene');
    addOcean(scene);
    terrainBand(0, rockRadius, groundY, groundY, 'rockGround', null, 2.6, '#b5b5b5');
    terrainBand(rockRadius, islandRadius, groundY, oceanY, 'beach', 'beachNormal', 3, '#9e9a90');
    terrainBand(islandRadius, islandRadius + 18, oceanY, oceanY - 8, 'beach', null, 4, '#596268');
    let deep = document.createElement('a-circle');
    deep.setAttribute('radius', 460);
    deep.setAttribute('position', {x: 0, y: oceanY - 8.03, z: 0});
    deep.setAttribute('rotation', '-90 0 0');
    deep.setAttribute('material', {color: '#27363e', roughness: 1});
    scene.appendChild(deep);
}

let oceanMotionAt=null,oceanMotionTime=0;
function updateOcean() {
    if (!ocean) return;
    let mesh = ocean.getObject3D('mesh');
    if (!mesh || !mesh.material) return;
    const now=millis()/1000;
    const dawn=typeof peacefulDawnAmount==='function'?peacefulDawnAmount():0;
    oceanMotionTime=oceanMotionAt===null?now:oceanMotionTime+Math.max(0,Math.min(.1,now-oceanMotionAt))*(1-.72*dawn);
    oceanMotionAt=now;
    const t=oceanMotionTime;
    if(mesh.material.normalScale)mesh.material.normalScale.setScalar(1-.68*dawn);
    mesh.material.roughness=.48-.2*dawn;
    // Positive V offsets carry the ripples inward toward the shoreline.
    if (mesh.material.map) mesh.material.map.offset.set(t * 0.004, t * 0.012);
    if (mesh.material.normalMap) mesh.material.normalMap.offset.set(-t * 0.006, t * 0.018);
}

function addCoastalDetails() {
    // Fixed placements keep the route and future story events consistent.
    let rocks = [
        [-19, 20, 5], [17, 23, 6], [-30, 11, 7], [31, 10, 6],
        [-25, -19, 8], [26, -21, 7], [-11, -32, 6], [9, -31, 5],
        [-36, -8, 7], [37, -6, 7], [-16, 36, 5], [15, 37, 6],
        [-34, 23, 5], [35, 21, 5], [-6, -40, 7], [23, -34, 6],
        [-19, 0, 3], [17, -4, 3], [-9, 19, 2.5], [13, 16, 3]
    ];
    rocks.forEach(function ([x, z, size], i) {
        addModel('mossRock' + String(i % 13 + 1).padStart(2, '0'), x, z, size, i * 57);
    });
    addModel('driftwood', -10, 36, 3.2, 65);
    addModel('deadTreeTrunk', 11, 33, 4, 115);
    addModel('treeTrunk', -22, -21, 4, 35);

    // Flat, textured stepping stones follow the terrain slope.
    for (let i = 0; i < 16; i++) {
        let z = 13.5 + i * 1.55;
        let x = Math.sin(i * 0.6) * 0.65;
        let stone = new AFrameP5.Box({
            x, y: groundHeight(x, z) + 0.035, z,
            width: 2.7 + Math.sin(i * 2) * 0.35,
            height: 0.12, depth: 1.28,
            rotationY: Math.sin(i * 1.8) * 7,
            rotationX: -degrees(Math.atan2(groundHeight(x, z + 0.5) - groundHeight(x, z - 0.5), 1)),
            asset: 'innerBrick', red: 145, green: 139, blue: 128
        });
        world.add(stone);
    }

    buildDock();
}

// The dock begins on the beach and extends into the water.
function buildDock() {
    let x = -3;
    let shore = 0;
    while (groundHeight(x, shore) > oceanY + 0.02 && shore < islandRadius * 1.3) shore += 0.1;
    let start = shore - 5;
    let end = shore + 5;
    let top = oceanY + 0.65;
    let startY = Math.max(top, groundHeight(x, start) + 0.08);
    dock = {x, start, end, width: 3, top, startY};
    let count = 24;
    let depth = (end - start) / count;
    for (let i = 0; i < count; i++) {
        let z = start + (i + 0.5) * depth;
        let y = dockHeight(z);
        let plank=new AFrameP5.Box({
            x, y: y - 0.09, z,
            width: dock.width, height: 0.18, depth: depth + 0.015,
            red: 87 + (i % 3) * 5, green: 64, blue: 44,
            solid: true
        });
        world.add(plank);
        applyArchitectureMaterial(plank.tag,'siding',2,1);
    }
    for (let z = start + 1; z < end; z += 2.5) {
        for (let x of [dock.x - 1.3, dock.x + 1.3]) {
            let bottom = Math.min(groundHeight(x, z), oceanY - 0.25);
            let height = dockHeight(z) - bottom;
            let post=new AFrameP5.Cylinder({
                x, y: bottom + height / 2, z, radius: 0.13, height,
                red: 65, green: 47, blue: 35
            });
            world.add(post);
            applyArchitectureMaterial(post.tag,'siding',1,Math.max(1,height/2));
        }
    }
}

function dockHeight(z) {
    return lerp(dock.startY, dock.top, constrain((z - dock.start) / 4, 0, 1));
}

// Gravity uses the dock and boat deck instead of the submerged terrain.
function walkingSurface(x, z) {
    let floor = groundHeight(x, z);
    if (dock && Math.abs(x - dock.x) <= dock.width / 2 &&
        z >= dock.start && z <= dock.end) {
        floor = Math.max(floor, dockHeight(z));
    }
    if (onBoatDeck(x,z)) {
        floor = Math.max(floor, boatDeck.y);
    }
    if (boatDeck && boatDeck.bridge) {
        if (onBoatBridge(x,z)) {
            floor = Math.max(floor, boatBridgeHeight(x));
        }
    }
    return floor;
}

// Preserve the boat's original UV layout and texture wherever one exists.
function weatherBoatMaterial(mesh) {
    const T=AFRAME.THREE;
    const loader=new T.TextureLoader();
    const maps={};
    for(const [key,id] of [['map','sidingWood'],['normalMap','sidingNormal'],['roughnessMap','sidingRough']]){
        const image=document.getElementById(id);
        if(!image)continue;
        const texture=loader.load(image.src);
        texture.wrapS=texture.wrapT=T.RepeatWrapping;
        texture.repeat.set(2,2);
        texture.flipY=false;
        if(key==='map')texture.colorSpace=T.SRGBColorSpace;
        maps[key]=texture;
    }
    mesh.traverse(child=>{
        if(!child.isMesh || !child.geometry || !child.material)return;
        function weather(original){
            const material=original.clone();
            const name=(original.name+' '+child.name).toLowerCase();
            if(/metal|iron|steel|rope|cloth|fabric|oarlock/.test(name))return material;
            if(!child.geometry.attributes.uv)return material;
            // Existing baked color textures carry plank detail; don't overwrite them.
            if(!material.map && maps.map){
                material.map=maps.map;
                if(material.color)material.color.set('#b8a48b');
            }else if(material.color){
                material.color.multiply(new T.Color('#c8b59b'));
            }
            if(!material.normalMap && maps.normalMap)material.normalMap=maps.normalMap;
            if(!material.roughnessMap && maps.roughnessMap)material.roughnessMap=maps.roughnessMap;
            if(material.roughness!==undefined)material.roughness=0.95;
            if(material.metalness!==undefined)material.metalness=0;
            material.needsUpdate=true;
            return material;
        }
        child.material=Array.isArray(child.material)?child.material.map(weather):weather(child.material);
    });
}

// Boat and plank are connected only once the crossing is complete.
function boatDeckHalfWidth(z){
    if(!boatDeck)return 0;
    const u=Math.min(1,Math.abs(z-boatDeck.z)/(boatDeck.length/2));
    return boatDeck.width/2*(boatDeck.tapered?1-.46*u*u:1);
}
function onBoatDeck(x,z){
    return Boolean(boatDeck && Math.abs(z-boatDeck.z)<=boatDeck.length/2 &&
        Math.abs(x-boatDeck.x)<=boatDeckHalfWidth(z));
}
function onBoatBridge(x,z){
    const bridge=boatDeck?.bridge;
    return Boolean(bridge && x>=bridge.left && x<=bridge.right && Math.abs(z-bridge.z)<=(bridge.halfDepth??.65));
}
// Interpolate the top of the gangway so walking follows the visible boards.
function boatBridgeHeight(x){
    const bridge=boatDeck.bridge;
    if(!bridge.profile)return bridge.y;
    const points=bridge.profile;
    for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i];
        if(x<=b.x)return lerp(a.y,b.y,constrain((x-a.x)/(b.x-a.x),0,1));
    }
    return points[points.length-1].y;
}
function onDockDeck(x,z){
    return Boolean(dock && Math.abs(x-dock.x)<=dock.width/2 && z>=dock.start && z<=dock.end);
}
function boatBlocksMove(from,x,z){
    if(!boatDeck)return false;
    const feet=from.y-playerEyeHeight;
    const high=Math.max(boatDeck.y+.7,(boatDeck.bridge?.peakY??boatDeck.y)+.25);
    if(feet<boatDeck.y-.7 || feet>high)return false;
    const fromBoat=onBoatDeck(from.x,from.z);
    const fromBridge=onBoatBridge(from.x,from.z);
    if(!fromBoat && !fromBridge)return false;
    if(onBoatDeck(x,z) || onBoatBridge(x,z))return false;
    // Leave the moving hull only through the plank, never into open water.
    return !(fromBridge && onDockDeck(x,z));
}

function configureArrivalBoat(width,length,height,options={}){
    if(boatDeck)return;
    const deckY=dock.top-(options.deckDrop||0);
    const x=dock.x-dock.width/2-width/2-.05;
    // Moor the scanned hull farther seaward, with the bow beside the dock.
    const finalZ=dock.end+(options.mooringOffset??-1.85);
    const z=finalZ+boatApproachDistance;
    const hullY=deckY-height*(options.tapered?.42:.38);
    arrivalBoatEntity.setAttribute('position',{x,y:hullY,z});
    boatDeck={x,z,width:width*.84,hullWidth:width,length:length*.72,y:deckY,bridge:null,
        tapered:Boolean(options.tapered),spawnOffsetZ:options.spawnOffsetZ||0,
        bridgeOffset:options.bridgeOffset||0,bridgeRise:options.bridgeRise||0,
        bridgeRamp:Boolean(options.bridgeRamp),
        bridgeHalfDepth:options.bridgeHalfDepth||.65,bridgeOverlap:options.bridgeOverlap||.15};
    boatArrival={started:null,docked:false,startZ:z,finalZ,hullY};
}

function dockArrivalBoat(){
    if(boatArrival.docked)return;
    boatArrival.docked=true;
    const {x,z,y:deckY}=boatDeck;
    // The deck remains a logical walking surface (walkingSurface and
    // boatBlocksMove). Do not render an invisible box over its floorboards:
    // transparent geometry can still write depth and obscure the boat model.
    // Only the visible boarding plank requires a new scene object.
    const bridgeZ=z+boatDeck.bridgeOffset;
    const bridgeY=deckY+boatDeck.bridgeRise;
    if(boatDeck.bridgeRamp){
        // Rise over the hull's gunwale, then descend onto the dock.
        // Don't cut the level plank through the side of the rowboat.
        const dockEdge=dock.x-dock.width/2;
        const profile=[
            {x:x-.50,y:deckY},
            {x:x+boatDeck.hullWidth*.24,y:bridgeY},
            {x:dockEdge+.10,y:bridgeY},
            {x:dockEdge+1.40,y:dockHeight(bridgeZ)}
        ];
        const thickness=.10;
        for(let i=1;i<profile.length;i++){
            const a=profile[i-1],b=profile[i];
            const angle=Math.atan2(b.y-a.y,b.x-a.x);
            const plank=new AFrameP5.Box({
                x:(a.x+b.x)/2+Math.sin(angle)*thickness/2,
                y:(a.y+b.y)/2-Math.cos(angle)*thickness/2,z:bridgeZ,
                width:Math.hypot(b.x-a.x,b.y-a.y)+.02,
                depth:boatDeck.bridgeHalfDepth*2,height:thickness,
                rotationZ:angle*180/Math.PI,red:102,green:76,blue:51,
                solid:false
            });
            world.add(plank);
            applyArchitectureMaterial(plank.tag,'siding',1,1);
        }
        boatDeck.bridge={left:profile[0].x,right:profile[3].x,z:bridgeZ,
            y:bridgeY,peakY:bridgeY,halfDepth:boatDeck.bridgeHalfDepth,profile};
        return;
    }
    const left=x+boatDeckHalfWidth(bridgeZ)-boatDeck.bridgeOverlap,right=dock.x-dock.width/2+.30;
    const bridgePlank=new AFrameP5.Box({x:(left+right)/2,y:bridgeY-.07,z:bridgeZ,
        width:right-left,depth:boatDeck.bridgeHalfDepth*2,height:.14,red:102,green:76,blue:51,solid:true});
    world.add(bridgePlank);
    applyArchitectureMaterial(bridgePlank.tag,'siding',1,1);
    boatDeck.bridge={left,right,z:bridgeZ,y:bridgeY,halfDepth:boatDeck.bridgeHalfDepth};
}

function updateBoatArrival(position,now=millis()){
    if(!boatArrival || boatArrival.started===null || boatArrival.docked)return position;
    const t=Math.max(0,Math.min(1,(now-boatArrival.started)/boatArrivalDuration));
    const ease=t*t*(3-2*t);
    const nextZ=boatArrival.startZ+(boatArrival.finalZ-boatArrival.startZ)*ease;
    const dz=nextZ-boatDeck.z;
    const aboard=onBoatDeck(position.x,position.z);
    boatDeck.z=nextZ;
    arrivalBoatEntity.setAttribute('position',{x:boatDeck.x,y:boatArrival.hullY,z:nextZ});
    if(aboard){
        world.setUserPosition(position.x,boatDeck.y+playerEyeHeight,position.z+dz);
        position=world.getUserPosition();
    }
    if(t>=1)dockArrivalBoat();
    return position;
}

function setupFallbackArrivalBoat(){
    if(boatDeck || !arrivalBoatEntity || !dock)return;
    if(arrivalBoatModel)arrivalBoatModel.setAttribute('visible',false);
    // A usable boat even if the model fails to load.
    configureArrivalBoat(2.3,6,.9);
    const floor=storyBox(arrivalBoatEntity,0,.26,0,2.3,.18,6,'#514033');
    applyArchitectureMaterial(floor,'siding',2,4);
    for(const side of [-1,1]){
        storyBox(arrivalBoatEntity,side*1.12,.52,0,.16,.65,6,'#44352a');
        storyBox(arrivalBoatEntity,0,.52,side*2.9,2.3,.65,.16,'#44352a');
    }
}

// Imported wood is authored as alpha-blended even though nearly all pixels
// are opaque. In WebGL this can sort the hull over its seats and floor.
// An alpha cutoff keeps intentional cutouts while restoring normal depth.
function fixBoatDepthRendering(mesh){
    const handled=new Set();
    mesh.traverse(child=>{
        if(!child.isMesh || !child.material)return;
        for(const material of (Array.isArray(child.material)?child.material:[child.material])){
            if(handled.has(material))continue;
            handled.add(material);
            material.transparent=false;
            material.opacity=1;
            material.alphaTest=.5;
            material.depthTest=true;
            material.depthWrite=true;
            material.needsUpdate=true;
        }
    });
}

function addArrivalBoat() {
    const boat=document.createElement('a-entity');
    const model=document.createElement('a-entity');
    arrivalBoatEntity=boat;arrivalBoatModel=model;
    model.addEventListener('model-loaded', function () {
        if(boatDeck)return;
        let THREE = AFRAME.THREE;
        let mesh = model.getObject3D('mesh');
        if (!mesh) {setupFallbackArrivalBoat();return;}
        model.object3D.updateWorldMatrix(true, true);
        let inverse = model.object3D.matrixWorld.clone().invert();
        // This asset includes long oars extending beyond the hull. Its deepest
        // vertical mesh is the actual hull, not its oars or center seat.
        let bounds = new THREE.Box3(), hullHeight=-Infinity;
        mesh.traverse(function (child) {
            if (!child.isMesh || !child.geometry) return;
            child.geometry.computeBoundingBox();
            const part=child.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(child.matrixWorld));
            const height=part.max.y-part.min.y;
            if(height>hullHeight){bounds=part;hullHeight=height;}
        });
        if (bounds.isEmpty()) {setupFallbackArrivalBoat();return;}
        let size = bounds.getSize(new THREE.Vector3());
        let center = bounds.getCenter(new THREE.Vector3());
        let scale = 6 / Math.max(size.x, size.z);
        if (!Number.isFinite(scale) || scale <= 0) {setupFallbackArrivalBoat();return;}
        let alongX = size.x > size.z;
        let width = Math.min(size.x, size.z) * scale;
        let length = Math.max(size.x, size.z) * scale;
        configureArrivalBoat(width,length,size.y*scale,scannedBoatOptions);
        model.object3D.scale.setScalar(scale);
        // The scanned model's pointed bow is along +Z; turn it toward the island.
        model.object3D.rotation.y = (alongX ? Math.PI / 2 : 0)+Math.PI;
        let offset = new THREE.Vector3(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), model.object3D.rotation.y);
        model.object3D.position.copy(offset);
        // Keep the original texture maps, but use alpha cutouts and proper depth.
        fixBoatDepthRendering(mesh);
    }, {once: true});
    model.addEventListener('model-error',setupFallbackArrivalBoat,{once:true});
    boat.appendChild(model);
    document.querySelector('#VRScene').appendChild(boat);
    model.setAttribute('gltf-model', '#rowboat');
}

function addModel(asset, x, z, size, rotation) {
    let holder = document.createElement('a-entity');
    holder.setAttribute('position', {x: x, y: groundHeight(x, z), z: z});
    holder.setAttribute('rotation', {x: 0, y: rotation, z: 0});
    if (!asset.startsWith('mossRock')) {
        let angle = atan2(z, x);
        let slope = degrees(atan((groundY - oceanY) / (islandRadius - rockRadius)));
        holder.setAttribute('rotation', {x: slope * sin(angle), y: 0, z: -slope * cos(angle)});
    }
    let model = document.createElement('a-entity');
    if (!asset.startsWith('mossRock')) {
        let pivot = document.createElement('a-entity');
        pivot.setAttribute('rotation', {x: 0, y: rotation, z: 0});
        holder.appendChild(pivot);
        pivot.appendChild(model);
    } else {
        holder.appendChild(model);
    }
    model.addEventListener('model-loaded', function () {
        let mesh = model.getObject3D('mesh');
        if (!mesh) return;
        model.object3D.updateWorldMatrix(true, true);
        let bounds = new AFRAME.THREE.Box3();
        let inverse = model.object3D.matrixWorld.clone().invert();
        mesh.traverse(function (child) {
            if (!child.isMesh || !child.geometry) return;
            child.geometry.computeBoundingBox();
            let transform = inverse.clone().multiply(child.matrixWorld);
            bounds.union(child.geometry.boundingBox.clone().applyMatrix4(transform));
        });
        if (bounds.isEmpty()) return;
        let dimensions = bounds.getSize(new AFRAME.THREE.Vector3());
        let center = bounds.getCenter(new AFRAME.THREE.Vector3());
        let span = Math.max(dimensions.x, dimensions.z);
        if (span <= 0) return;
        let scale = size / span;
        model.setAttribute('scale', {x: scale, y: scale, z: scale});
        model.setAttribute('position', {
            x: -center.x * scale,
            y: -bounds.min.y * scale - dimensions.y * scale * 0.15,
            z: -center.z * scale
        });

        model.object3D.updateWorldMatrix(true, true);
        let collisionBounds = new AFRAME.THREE.Box3().setFromObject(model.object3D);
        let collisionSize = collisionBounds.getSize(new AFRAME.THREE.Vector3());
        let collisionCenter = collisionBounds.getCenter(new AFRAME.THREE.Vector3());

        let collider = new AFrameP5.Box({
            x: collisionCenter.x,
            y: collisionCenter.y,
            z: collisionCenter.z,
            width: collisionSize.x,
            height: collisionSize.y,
            depth: collisionSize.z,
            opacity: 0,
            transparent: true,
            solid: true
        });
        world.add(collider);
    });
    model.addEventListener('model-error', function (event) {
        console.error('Failed to load model:', asset, event.detail);
    });
    model.setAttribute('gltf-model', '#' + asset);
    document.querySelector('#VRScene').appendChild(holder);
    return holder;
}

function applyStoneMaterial(object, repeatX, repeatY, doubleSided) {
    let element = object.tag;
    if (!element || typeof element.setAttribute !== 'function') {
        console.warn('Stone material: AFrameP5 entity element unavailable');
        return;
    }
    let repeat = {x: repeatX, y: repeatY};
    element.setAttribute('material', {
        shader: 'standard',
        src: '#stoneWall',
        color: '#ffffff',
        repeat: repeat,
        normalMap: '#stoneNormal',
        normalTextureRepeat: repeat,
        normalScale: {x: 2, y: 2},
        roughnessMap: '#stoneRoughness',
        roughnessTextureRepeat: repeat,
        roughness: 1,
        metalness: 0,
        side: doubleSided ? 'double' : 'front'
    });
}

