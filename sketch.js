let world;
let treasuresCollected = 0;
let totalTreasures = 5;
let rockRadius = 80;
let islandRadius = 105;
let oceanY = -3.05;
let groundY = -0.05;


function setup() {
    noCanvas();

    world = new AFrameP5.World('VRScene');
    world.setUserPosition(0, groundHeight(0, 95) + 1.65, 95);
    world.setFlying(false);
    world.setGravity({
        strength: 0.005,
        maxFallSpeed: 0.15,
        floorY: groundHeight(0, 95),
        stepHeight: 0.5
    });

    addIslandTerrain();
    addBoat(0, 116);

    let placed = [];
    for (let isRock of [true, false]) {
        let count = isRock ? 12 : 18;
        for (let i = 0; i < count; i++) {
            let assets = isRock ? ["mossRock01","mossRock02","mossRock03","mossRock04","mossRock05","mossRock06","mossRock07","mossRock08","mossRock09","mossRock10","mossRock11","mossRock12","mossRock13"] :
                ['driftwood', 'treeTrunk', 'deadTreeTrunk'];
            let size;
            if (isRock) {
                size = random(1.2, 3);
            } else if (i < 11) {
                size = random(2, 3.5);
            } else if (i < 16) {
                size = random(3.5, 5);
            } else {
                size = random(5, 7);
            }
            for (let attempt = 0; attempt < 40; attempt++) {
                let angle = random(TWO_PI);
                let radius;
                if (isRock) {
                    radius = random(22, rockRadius - size);
                } else if (i < 11) {
                    radius = random(96, 103 - size / 2);
                } else if (i < 16) {
                    radius = random(86, 99);
                } else {
                    radius = random(84, 91);
                }
                let x = cos(angle) * radius;
                let z = sin(angle) * radius;
                if (dist(x, z, 0, 95) < 12) continue;
                let spacing = 5;
                if (!isRock) spacing = 1;
                if (placed.some(p => dist(x, z, p.x, p.z) < spacing + size + p.size)) continue;
                let rotation = random(0, 360);
                if (!isRock) rotation = -degrees(angle) + 90 + random(-30, 30) + random([0, 180]);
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
        floorY: groundHeight(position.x, position.z),
        stepHeight: 0.5
    });
}

function collectTreasure(entity) {
    if (treasuresCollected < totalTreasures) {
        treasuresCollected++;

        world.remove(entity);

        if (treasuresCollected === totalTreasures) {
            console.log("All treasures collected!");
        }
    }
}

function groundHeight(x, z) {
    let radius = dist(x, z, 0, 0);
    if (radius <= rockRadius) {
        return groundY;
    } else if (radius < islandRadius) {
        return map(radius, rockRadius, islandRadius, groundY, oceanY);
    } else {
        return oceanY;
    }
}

function addIslandTerrain() {
    let scene = document.querySelector('#VRScene');

    let ocean = document.createElement('a-circle');
    ocean.setAttribute('radius', 1000);
    ocean.setAttribute('segments', 256);
    ocean.setAttribute('position', {x: 0, y: oceanY + 0.01, z: 0});
    ocean.setAttribute('rotation', {x: -90, y: 0, z: 90});
    ocean.setAttribute('material', {
        src: '#water',
        repeat: {x: 500, y: 500},
        normalMap: '#waterNormal',
        normalTextureRepeat: {x: 500, y: 500},
        roughness: 0.65
    });
    scene.appendChild(ocean);

    let beach = document.createElement('a-cone');
    beach.setAttribute('radius-bottom', islandRadius);
    beach.setAttribute('radius-top', rockRadius);
    beach.setAttribute('height', groundY - oceanY);
    beach.setAttribute('segments-radial', 256);
    beach.setAttribute('open-ended', true);
    beach.setAttribute('position', {x: 0, y: (groundY + oceanY) / 2, z: 0});
    beach.setAttribute('material', {
        src: '#beach',
        repeat: {x: 290, y: 13},
        normalMap: '#beachNormal',
        normalTextureRepeat: {x: 290, y: 13},
        roughness: 1
    });
    scene.appendChild(beach);

    let rocks = document.createElement('a-circle');
    rocks.setAttribute('radius', rockRadius);
    rocks.setAttribute('segments', 256);
    rocks.setAttribute('position', {x: 0, y: groundY, z: 0});
    rocks.setAttribute('rotation', {x: -90, y: 0, z: 0});
    rocks.setAttribute('material', {
        src: '#rockGround',
        repeat: {x: 160, y: 160},
        roughness: 1
    });
    scene.appendChild(rocks);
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

function addBoat(x, z) {
    let boat = new AFrameP5.Container3D({x: x, y: oceanY, z: z});
    world.add(boat);

    let hull = new AFrameP5.GLTF({
        asset: 'rowboat',
        x: 0, y: 0, z: 0
    });
    boat.addChild(hull);

    let fitted = false;

    function fitHull() {
        if (fitted) return;
        let mesh = hull.tag.getObject3D('mesh');
        if (!mesh) return;
        hull.tag.object3D.updateWorldMatrix(true, true);
        let bounds = new AFRAME.THREE.Box3().setFromObject(mesh);
        let dimensions = bounds.getSize(new AFRAME.THREE.Vector3());
        let center = bounds.getCenter(new AFRAME.THREE.Vector3());
        fitted = true;
        let scale = 8 / Math.max(dimensions.x, dimensions.z);
        let scaleX = scale;
        let scaleZ = scale;
        if (dimensions.x > dimensions.z) {
            scaleX *= 1.2;
        } else {
            scaleZ *= 1.2;
        }
        hull.tag.setAttribute('scale', {x: scaleX, y: scale, z: scaleZ});
        hull.tag.setAttribute('position', {
            x: (x - center.x) * scaleX,
            y: (oceanY - bounds.min.y) * scale - dimensions.y * scale * 0.2,
            z: (z - center.z) * scaleZ
        });
        let alongX = dimensions.x > dimensions.z;
        let width = Math.min(dimensions.x * scaleX, dimensions.z * scaleZ);
        let height = dimensions.y * scale;
        addBoatAccessories(boat, alongX, width, height);
    }

    hull.tag.addEventListener('model-loaded', fitHull, {once: true});
    if (hull.tag.getObject3D('mesh')) fitHull();
}

function addBoatAccessories(boat, alongX, width, height) {
    function addPart(Type, options, across, along, y) {
        options.x = across;
        options.y = y;
        options.z = along;
        if (alongX) {
            options.x = along;
            options.z = -across;
            options.rotationY = 90 + (options.rotationY || 0);
        }
        let part = new Type(options);
        boat.addChild(part);
        return part;
    }

    let wood = {red: 112, green: 76, blue: 43};
    let darkMetal = {red: 48, green: 43, blue: 36};
    let gold = {red: 183, green: 145, blue: 75};
    let deck = height * 0.38;

    for (let side of [-1, 1]) {
        let across = side * width * 0.36;
        addPart(AFrameP5.Cylinder, {
            radius: 0.065, height: 2.4,
            rotationX: 90,
            ...wood
        }, across, 0, deck + 0.2);

        addPart(AFrameP5.Box, {
            width: 0.32, height: 0.09, depth: 0.85,
            ...wood
        }, across, 1.5, deck + 0.2);
    }

    let poleHeight = 3;
    let lanternPosition = 3.35;
    let lanternScale = 1.6;
    let lanternY = deck + poleHeight;

    addPart(AFrameP5.Cylinder, {
        radius: 0.09, height: poleHeight,
        ...wood
    }, 0, lanternPosition, deck + poleHeight / 2);

    addPart(AFrameP5.Cylinder, {
        radius: 0.25 * lanternScale, height: 0.12 * lanternScale,
        ...darkMetal
    }, 0, lanternPosition, lanternY + 0.06 * lanternScale);

    let bulb = addPart(AFrameP5.Sphere, {
        radius: 0.16 * lanternScale,
        red: 255, green: 194, blue: 85
    }, 0, lanternPosition, lanternY + 0.38 * lanternScale);

    bulb.tag.setAttribute('material', 'emissive', '#ffbf55');
    bulb.tag.setAttribute('material', 'emissiveIntensity', 1.5);

    let lamp = document.createElement('a-entity');
    lamp.setAttribute('position', {
        x: alongX ? lanternPosition : 0,
        y: lanternY + 0.38 * lanternScale,
        z: alongX ? 0 : lanternPosition
    });
    lamp.setAttribute('light', {
        type: 'point', color: '#ffbf55', intensity: 2, distance: 12, decay: 2
    });
    boat.tag.appendChild(lamp);

    for (let across of [-0.18, 0.18]) {
        for (let offset of [-0.18, 0.18]) {
            addPart(AFrameP5.Box, {
                width: 0.055 * lanternScale, depth: 0.055 * lanternScale, height: 0.56 * lanternScale,
                ...darkMetal
            }, across * lanternScale, lanternPosition + offset * lanternScale, lanternY + 0.39 * lanternScale);
        }
    }

    addPart(AFrameP5.Cone, {
        radiusBottom: 0.3 * lanternScale, radiusTop: 0.09 * lanternScale, height: 0.24 * lanternScale,
        ...darkMetal
    }, 0, lanternPosition, lanternY + 0.79 * lanternScale);

    addPart(AFrameP5.Box, {
        width: 0.95, height: 0.52, depth: 0.65,
        ...wood
    }, 0, 2.3, deck + 0.26);

    addPart(AFrameP5.Box, {
        width: 1, height: 0.12, depth: 0.7,
        ...wood
    }, 0, 2.3, deck + 0.58);

    for (let across of [-0.32, 0.32]) {
        addPart(AFrameP5.Box, {
            width: 0.09, height: 0.035, depth: 0.71,
            ...gold
        }, across, 2.3, deck + 0.655);
    }

    addPart(AFrameP5.Box, {
        width: 0.15, height: 0.16, depth: 0.05,
        ...gold
    }, 0, 1.95, deck + 0.42);
}
