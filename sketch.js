let world;
let treasuresCollected = 0;
let totalTreasures = 5;

let fogDistances = [25, 35, 50, 70, 95, 140];
let skyOpacities = [0, 0, 0.1, 0.3, 0.6, 1];

function setup() {
    noCanvas();

    world = new AFrameP5.World('VRScene');
    world.setUserPosition(-90, beachHeight(-90) + 1.65, 80);
    world.setFlying(false);
    world.setGravity({
        strength: 0.005,
        maxFallSpeed: 0.15,
        floorY: groundHeight(-90),
        stepHeight: 0.5
    });

    addTerrain('beach', -77.5, 0, 1000, 45 / cos(radians(4)), -90, 'beachNormal');
    addTerrain('rockGround', 222.5, 0, 555, 1000, 0);

    let ocean = new AFrameP5.Plane({
        width: 1000, height: 1000,
        x: -599, y: -3.05, z: 0,
        rotationX: -90,
        rotationZ: 90,
        asset: 'water',
        repeatX: 250, repeatY: 250,
        red: 255, green: 255, blue: 255
    });
    world.add(ocean);

    if (ocean.tag && typeof ocean.tag.setAttribute === 'function') {
        ocean.tag.setAttribute('material', {
            shader: 'standard',
            src: '#water',
            color: '#ffffff',
            repeat: {x: 250, y: 250},
            normalMap: '#waterNormal',
            normalTextureRepeat: {x: 250, y: 250},
            normalScale: {x: 1, y: 1},
            roughness: 0.65,
            metalness: 0
        });
    }

    let placed = [];
    for (let zone of [[-96, -58], [-52, 100]]) {
        let isRock = zone[0] >= -55;
        let count = isRock ? 22 : 18;
        for (let i = 0; i < count; i++) {
            let assets = isRock ? ["mossRock01","mossRock02","mossRock03","mossRock04","mossRock05","mossRock06","mossRock07","mossRock08","mossRock09","mossRock10","mossRock11","mossRock12","mossRock13"] :
                ['driftwood', 'treeTrunk', 'deadTreeTrunk'];
            let size;
            if (isRock) {
                size = random(2.5, 5.5);
            } else if (i < 11) {
                size = random(0.5, 1.5);
            } else if (i < 16) {
                size = random(1.5, 3);
            } else {
                size = random(3, 5);
            }
            for (let attempt = 0; attempt < 40; attempt++) {
                let x = random(zone[0], zone[1]);
                if (!isRock) {
                    if (i < 11) x = random(-97, -82);
                    else if (i < 16) x = random(-93, -68);
                    else x = random(-78, -59);
                }
                let z = random(-120, 140);
                if (dist(x, z, 0, 0) < 20 ||
                    dist(x, z, -90, 80) < 12) continue;
                let spacing = 5;
                if (!isRock) spacing = 1;
                if (placed.some(p => dist(x, z, p.x, p.z) < spacing + size + p.size)) continue;
                let rotation = random(0, 360);
                if (!isRock) rotation = random(-30, 30) + random([0, 180]);
                addModel(random(assets), x, z, size, rotation);
                placed.push({x, z, size});
                break;
            }
        }
    }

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
    let position = world.getUserPosition();
    world.setGravity({
        strength: 0.005,
        maxFallSpeed: 0.15,
        floorY: groundHeight(position.x),
        stepHeight: 0.5
    });
}

function updateFog() {
    let scene = document.querySelector('#VRScene');

    scene.setAttribute('fog', 'far', fogDistances[treasuresCollected]);

    let sky = document.querySelector('#gameSky');
    let opacity = skyOpacities[treasuresCollected];
    sky.setAttribute('material', 'opacity', opacity);
    sky.setAttribute('visible', opacity > 0);
}

function collectTreasure(entity) {
    if (treasuresCollected < totalTreasures) {
        treasuresCollected++;

        world.remove(entity);
        updateFog();

        if (treasuresCollected === totalTreasures) {
            console.log("All treasures collected!");
        }
    }
}

function groundHeight(x) {
    if (x >= -55) {
        return 0;
    } else if (x >= -100) {
        return Math.max(-3.05, beachHeight(x));
    } else {
        return -3.05;
    }
}

function beachHeight(x) {
    return -0.05 + (x + 55) * tan(radians(4));
}

function addTerrain(asset, x, z, width, height, yaw, normalAsset) {
    let plane = document.createElement('a-plane');
    plane.setAttribute('position', {x: x, y: -0.05, z: z});
    plane.setAttribute('rotation', {x: -90, y: 0, z: yaw});
     plane.setAttribute('width', width);
    plane.setAttribute('height', height);
    let tileSize = asset === 'rockGround' ? 1 : 2;
    let repeat = {x: width / tileSize, y: height / tileSize};
    let material = {src: '#' + asset, repeat: repeat, roughness: 1, metalness: 0};
    if (normalAsset) {
        material.normalMap = '#' + normalAsset;
        material.normalTextureRepeat = repeat;
        material.normalScale = {x: 1.5, y: 1.5};
    }
    plane.setAttribute('material', material);
    if (asset === 'beach') {
        let slope = document.createElement('a-entity');
        slope.setAttribute('position', {x: x, y: beachHeight(x), z: z});
        slope.setAttribute('rotation', {x: 0, y: 0, z: 4});
        plane.setAttribute('position', {x: 0, y: 0, z: 0});
        slope.appendChild(plane);
        document.querySelector('#VRScene').appendChild(slope);
    } else {
        document.querySelector('#VRScene').appendChild(plane);
    }
}

function addModel(asset, x, z, size, rotation) {
    let holder = document.createElement('a-entity');
    holder.setAttribute('position', {x: x, y: -0.05, z: z});
    holder.setAttribute('rotation', {x: 0, y: rotation, z: 0});
    if (!asset.startsWith('mossRock')) {
        holder.setAttribute('position', {x: x, y: beachHeight(x), z: z});
        holder.setAttribute('rotation', {x: 0, y: 0, z: 4});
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
