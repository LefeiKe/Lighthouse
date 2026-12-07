let world;
let rockRadius = 25;
let islandRadius = 36;
let spawnZ = 29;
let ocean;
let spawnInitialized = false;
let oceanY = -3.05;
let groundY = -0.05;

let lantern;
let lanternGlow;
let lanternCamera;
let interiorLight = 0;
let lanternRange = 10;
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
    addStationaryBoat();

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
    
    let tower = new AFrameP5.Cone({
        radiusBottom: 11.7,
        radiusTop: 9,
        height: 36,
        x: 0, y: 22, z: 0,
        asset: 'stoneWall',
        repeatX: 40, repeatY: 18,
        red: 255, green: 255, blue: 255,
        openEnded: true,
        side: 'double',
        segmentsRadial: 128
    });
    world.add(tower);
    applyStoneMaterial(tower, 40, 18, true);

    let balcony = new AFrameP5.Cylinder({
        radius: 12,
        height: 1,
        x: 0, y: 40, z: 0,
        asset: 'stoneWall',
        repeatX: 16, repeatY: 16,
        red: 255, green: 255, blue: 255
    });
    world.add(balcony);
    applyStoneMaterial(balcony, 16, 16, false);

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
    applyStoneMaterial(roof, 32, 6, false);

    let stairs = [];
    let stepHeight = 0.25;
    let stepWidth = 3;
    let stepDepth = 1.5;
    let numSteps = 162;
    let angleIncrement = 0.12;

    for (let i = 0; i < numSteps; i++) {

        let y = i * stepHeight + stepHeight / 2;
        let angle = i * angleIncrement;

        let towerRadius = 12 - (3 * y / 40);

        let stairRadius = towerRadius - 1.7;

        let step = new AFrameP5.Box({
            width: stepWidth,
            height: stepHeight,
            depth: stepDepth,

            x: cos(angle) * stairRadius,
            y: y,
            z: sin(angle) * stairRadius,

            rotationY: -degrees(angle),

            asset: 'innerBrick',
            repeatX: 4, repeatY: 2,
            red: 180, green: 180, blue: 180,
            solid: true
        });

        world.add(step);

        stairs.push(step);
    }

    let floors = [];
    let floorHeight = 8;
    let floorThickness = 0.4;

    for (let i = 1; i <= 4; i++) {

        let y = i * floorHeight;

        let towerRadius = 12 - (3 * y / 40);

        let floorRadius = towerRadius - 3;

        let floor = new AFrameP5.Cylinder({
            radius: floorRadius,
            height: floorThickness,
            x: 0,
            y: y - floorThickness / 2,
            z: 0,
            asset: 'innerBrick',
            repeatX: 16, repeatY: 16,
            red: 180, green: 180, blue: 180,
            segmentsRadial: 128
        });

        world.add(floor);

        floors.push(floor);
    }

}

function draw() {
    if (!world) return;
    let position = world.getUserPosition();
    if (!spawnInitialized) {
        if (!document.querySelector('#VRScene').hasLoaded) return;
        world.setUserPosition(0, groundHeight(0, spawnZ) + 1.65, spawnZ);
        position = world.getUserPosition();
        if (Math.abs(position.z - spawnZ) > 1) return;
        spawnInitialized = true;
    }
    updateLighting(position);
    updateOcean();
    if (position.y < oceanY - 1) {
        world.setUserPosition(0, groundHeight(0, spawnZ) + 1.65, spawnZ);
        position = world.getUserPosition();
    }
    world.setGravity({
        strength: 0.005,
        maxFallSpeed: 0.15,
        floorY: groundHeight(position.x, position.z),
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

        // Small brass lantern built from basic shapes.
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
            lantern.appendChild(part);
        }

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

    // Subtle flicker and natural lantern sway.
    let t = millis() / 1000;
    lantern.setAttribute('position', {
        x: 0.34 + sin(t * 1.4) * 0.012,
        y: -0.30 + sin(t * 1.9) * 0.009,
        z: -0.60
    });
    lanternGlow.setAttribute('light', 'intensity', lanternIntensity * (0.92 + noise(t * 4) * 0.16));

    // Fade the moonlight as the player crosses the lighthouse entrance.
    let radius = Math.hypot(position.x, position.z);
    let wallRadius = 12 - 3 * constrain((position.y - 1.65) / 40, 0, 1);
    let indoors = radius < wallRadius && position.y < 48;
    interiorLight = lerp(interiorLight, indoors ? 1 : 0, 0.06);
    document.querySelector('#ambientLight').setAttribute('light', 'intensity', lerp(0.025, 0.002, interiorLight));
    document.querySelector('#moonLight').setAttribute('light', 'intensity', lerp(0.045, 0, interiorLight));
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

function addIslandTerrain() {
    let scene = document.querySelector('#VRScene');
    ocean = document.createElement('a-circle');
    ocean.setAttribute('radius', 460);
    ocean.setAttribute('segments', 128);
    ocean.setAttribute('position', {x: 0, y: oceanY + 0.01, z: 0});
    ocean.setAttribute('rotation', {x: -90, y: 0, z: 90});
    ocean.setAttribute('material', {
        src: '#water', color: '#8296aa',
        repeat: {x: 115, y: 115},
        normalMap: '#waterNormal',
        normalTextureRepeat: {x: 115, y: 115},
        roughness: 0.48, metalness: 0.08, side: 'double',
        transparent: true, opacity: 0.94, depthWrite: false
    });
    scene.appendChild(ocean);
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

function updateOcean() {
    if (!ocean) return;
    let mesh = ocean.getObject3D('mesh');
    if (!mesh || !mesh.material) return;
    let t = millis() / 1000;
    if (mesh.material.map) mesh.material.map.offset.set(t * 0.012, t * 0.007);
    if (mesh.material.normalMap) mesh.material.normalMap.offset.set(-t * 0.018, t * 0.011);
}

function addCoastalDetails() {
    // Fixed placements keep the route and future story events consistent.
    let rocks = [
        [-17, 18, 5], [15, 20, 6], [-24, 9, 7], [25, 8, 6],
        [-20, -15, 8], [21, -17, 7], [-9, -26, 6], [7, -25, 5],
        [-29, -6, 7], [30, -5, 7], [-13, 29, 5], [12, 30, 6],
        [-28, 18, 5], [29, 17, 5], [-5, -32, 7], [19, -27, 6],
        [-19, 0, 3], [17, -4, 3], [-8, 18, 2.5], [8, 15, 3]
    ];
    rocks.forEach(function ([x, z, size], i) {
        addModel('mossRock' + String(i % 13 + 1).padStart(2, '0'), x, z, size, i * 57);
    });
    addModel('driftwood', -7, 29, 3.2, 65);
    addModel('deadTreeTrunk', 9, 26, 4, 115);
    addModel('treeTrunk', -22, -21, 4, 35);

    // Flat, textured stepping stones follow the terrain slope.
    for (let i = 0; i < 12; i++) {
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

    // Small timber landing at the water's edge, beside the boat.
    for (let i = 0; i < 8; i++) {
        world.add(new AFrameP5.Box({
            x: -3, y: oceanY + 0.48, z: 34 + i * 0.45,
            width: 2.5, height: 0.18, depth: 0.43,
            red: 87, green: 64, blue: 44
        }));
    }
    for (let x of [-4, -2]) {
        for (let z of [34, 37]) {
            world.add(new AFrameP5.Cylinder({
                x, y: oceanY - 0.15, z, radius: 0.13, height: 1.7,
                red: 65, green: 47, blue: 35
            }));
        }
    }
}

function addStationaryBoat() {
    let boat = document.createElement('a-entity');
    boat.setAttribute('position', '-6 -2.9 36');
    boat.setAttribute('rotation', '0 -24 0');
    let model = document.createElement('a-entity');
    model.setAttribute('gltf-model', '#rowboat');
    model.addEventListener('model-loaded', function () {
        let THREE = AFRAME.THREE;
        let mesh = model.getObject3D('mesh');
        if (!mesh) return;
        model.object3D.updateWorldMatrix(true, true);
        let inverse = model.object3D.matrixWorld.clone().invert();
        let bounds = new THREE.Box3();
        mesh.traverse(function (child) {
            if (!child.isMesh || !child.geometry) return;
            child.geometry.computeBoundingBox();
            bounds.union(child.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(child.matrixWorld)));
        });
        if (bounds.isEmpty()) return;
        let size = bounds.getSize(new THREE.Vector3());
        let center = bounds.getCenter(new THREE.Vector3());
        let scale = 6 / Math.max(size.x, size.z);
        if (!Number.isFinite(scale)) return;
        // Center in model-local space before the parent rotates/translates it.
        model.object3D.scale.setScalar(scale);
        model.object3D.position.set(-center.x * scale, -bounds.min.y * scale - size.y * scale * 0.22, -center.z * scale);
    });
    boat.appendChild(model);
    document.querySelector('#VRScene').appendChild(boat);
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
