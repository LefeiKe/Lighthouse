let world;
let signBuffer;
let spawnInitialized = false;
let boats = [];
let boardedBoat = null;
let drowningTimer = 0;
let treasuresCollected = 0;
let totalTreasures = 7;
let gemstones = [];
let towerDoor;
let previousTowerPosition = null;
let beacon;
let beaconLight;
let bannerUntil = 0;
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
    buildStorySign();
    let contents = shuffle([[30,220,160], [80,180,255], null, null]);
    for (let i = 0; i < 4; i++) {
        boats.push(new Boat(i * HALF_PI, contents[i]));
    }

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
                placed.push({x, z, size, isRock});
                break;
            }
        }
    }

    let rock = placed.find(p => p.isRock);
    let wood = placed.find(p => !p.isRock);
    if (rock) addGroundGemNear(rock, [255,80,100]);
    else addGroundGem(35, 0, [255,80,100]);
    if (wood) addGroundGemNear(wood, [180,100,255]);
    else addGroundGem(0, -90, [180,100,255]);
    addGroundGem(0, -17, [255,220,80]);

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
    buildTowerDoor();
    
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

    addGem(0, 16.9, 0, [65,220,235], true);
    addGem(0, 41.4, 0, [235,245,255], true);
    buildBeacon();
}

function draw() {
    if (!world) return;
    if (!spawnInitialized) {
        if (!document.querySelector('#VRScene').hasLoaded) return;
        world.setUserPosition(0, groundHeight(0, 95) + 1.65, 95);
        let spawnPosition = world.getUserPosition();
        if (dist(spawnPosition.x, spawnPosition.z, 0, 95) > 1) return;
        spawnInitialized = true;
        return;
    }
    for (let boat of boats) {
        boat.update();
    }
    let position = world.getUserPosition();
    if (boardedBoat) {
        if (dist(position.x, position.z, boardedBoat.x, boardedBoat.z) > 2.2) {
            boardedBoat.leave();
            position = world.getUserPosition();
        }
    }

    position = restrictTower(position);
    updateDrowning(position);
    position = world.getUserPosition();

    let floor = groundHeight(position.x, position.z);
    if (boardedBoat) floor = oceanY + boardedBoat.deck;
    else floor = towerFloor(position, floor);
    world.setGravity({
        strength: 0.005,
        maxFallSpeed: 0.15,
        floorY: floor,
        stepHeight: 0.5
    });
    for (let gem of gemstones) {
        if (!gem.collected && (!gem.inside || treasuresCollected >= 5)
            && !boardedBoat && dist(position.x, position.y, position.z, gem.x, gem.y, gem.z) < 1.5) {
            gem.collected = true;
            collectTreasure(gem.object);
        }
    }
    if (millis() > bannerUntil) document.getElementById('progressBanner').style.display = 'none';
    if (treasuresCollected === totalTreasures) {
        beacon.tag.setAttribute('rotation', {x: 0, y: millis() * 0.045 % 360, z: 0});
    }
}

function collectTreasure(entity) {
    if (treasuresCollected >= totalTreasures) return;
    if (entity) world.remove(entity);
    treasuresCollected++;
    updateStorySign();
    document.getElementById('gemCounter').textContent = 'Gemstones: ' + treasuresCollected + ' / ' + totalTreasures;
    if (treasuresCollected === 5) {
        towerDoor.tag.setAttribute('visible', false);
        showBanner('Something has been unlocked...');
    } else if (treasuresCollected === totalTreasures) {
        beacon.tag.setAttribute('visible', true);
        beaconLight.setAttribute('light', 'intensity', 4);
        showBanner('The lighthouse has been restored!');
    } else {
        showBoatMessage('Gemstone collected! ' + treasuresCollected + ' / ' + totalTreasures);
    }
}

function showBanner(message) {
    let banner = document.getElementById('progressBanner');
    banner.textContent = message;
    banner.style.display = 'block';
    bannerUntil = millis() + 5000;
}

function createGemstone(x, y, z, color) {
    let gem = new AFrameP5.Container3D({x: x, y: y, z: z});
    for (let upper of [true, false]) {
        let part = new AFrameP5.Cone({
            x: 0, y: upper ? 0.225 : -0.30, z: 0,
            radiusBottom: upper ? 0.20 : 0,
            radiusTop: upper ? 0 : 0.20,
            height: upper ? 0.45 : 0.60,
            segmentsRadial: 6,
            red: color[0], green: color[1], blue: color[2],
            roughness: 0.25, metalness: 0.3
        });
        part.tag.setAttribute('material', 'emissive', 'rgb(' + color.join(',') + ')');
        part.tag.setAttribute('material', 'emissiveIntensity', 0.35);
        gem.addChild(part);
    }
    return gem;
}

function addGem(x, y, z, color, inside) {
    let object = createGemstone(x, y, z, color);
    world.add(object);
    gemstones.push({object, x, y, z, inside, collected: false});
}

function addGroundGem(x, z, color) {
    addGem(x, groundHeight(x, z) + 1.05, z, color, false);
}

function addGroundGemNear(model, color) {
    let radius = dist(model.x, model.z, 0, 0);
    let offset = model.size + 2;
    addGroundGem(model.x * (radius - offset) / radius, model.z * (radius - offset) / radius, color);
}

function buildTowerDoor() {
    towerDoor = new AFrameP5.Container3D({
        x: 0, y: 0, z: 12.00
    });

    let model = new AFrameP5.GLTF({
        asset: 'towerDoorModel',
        x: 0, y: 0, z: 0
    });

    let fitted = false;
    function fitDoor() {
        if (fitted) return;
        let mesh = model.tag.getObject3D('mesh');
        if (!mesh) return;
        mesh.traverse(function (child) {
            if (!child.isMesh || !child.material) return;
            let materials = Array.isArray(child.material) ? child.material : [child.material];
            for (let material of materials) {
                material.transparent = false;
                material.opacity = 1;
                material.alphaTest = 0;
                material.side = AFRAME.THREE.DoubleSide;
                material.depthWrite = true;
                material.needsUpdate = true;
            }
        });
        model.tag.object3D.updateWorldMatrix(true, true);
        let bounds = new AFRAME.THREE.Box3();
        let inverse = model.tag.object3D.matrixWorld.clone().invert();
        mesh.traverse(function (child) {
            if (!child.isMesh || !child.geometry) return;
            child.geometry.computeBoundingBox();
            let transform = inverse.clone().multiply(child.matrixWorld);
            bounds.union(child.geometry.boundingBox.clone().applyMatrix4(transform));
        });
        if (bounds.isEmpty()) return;
        let size = bounds.getSize(new AFRAME.THREE.Vector3());
        let center = bounds.getCenter(new AFRAME.THREE.Vector3());
        if (size.y <= 0 || Math.max(size.x, size.z) <= 0) return;

        let sideways = size.z > size.x;
        let widthScale = 4.8 / Math.max(size.x, size.z);
        let heightScale = 4.4 / size.y;
        model.tag.setAttribute('scale', {
            x: widthScale, y: heightScale, z: widthScale
        });
        model.tag.setAttribute('position', {
            x: -center.x * widthScale,
            y: -bounds.min.y * heightScale,
            z: -center.z * widthScale
        });
        if (sideways) {
            model.tag.setAttribute('rotation', {x: 0, y: 90, z: 0});
            model.tag.setAttribute('position', {
                x: -center.z * widthScale,
                y: -bounds.min.y * heightScale,
                z: center.x * widthScale
            });
        }
        towerDoor.tag.setAttribute('rotation', {
            x: -degrees(atan((12 - 11.7) / 4)), y: 0, z: 0
        });
        fitted = true;
    }

    model.tag.addEventListener('model-loaded', fitDoor, {once: true});
    towerDoor.addChild(model);
    world.add(towerDoor);
    if (model.tag.getObject3D('mesh')) fitDoor();
}

function restrictTower(position) {
    let radius = dist(position.x, position.z, 0, 0);
    if (treasuresCollected < 5 && radius < 12.5) {
        let angle = atan2(position.x, position.z);
        world.setUserPosition(sin(angle) * 12.5, 1.60, cos(angle) * 12.5);
        position = world.getUserPosition();
    }
    if (treasuresCollected >= 5 && previousTowerPosition && position.y < 40.5) {
        let wall = 12 - 3 * Math.max(0, position.y - 1.65) / 40;
        let oldRadius = dist(previousTowerPosition.x, previousTowerPosition.z, 0, 0);
        let newRadius = dist(position.x, position.z, 0, 0);
        let entrance = position.z > 0 && Math.abs(position.x) < 1.8 && position.y < 4;
        if (!entrance && (oldRadius < wall) !== (newRadius < wall)) {
            world.setUserPosition(previousTowerPosition.x, position.y, previousTowerPosition.z);
            position = world.getUserPosition();
        }
    }
    previousTowerPosition = {x: position.x, y: position.y, z: position.z};
    return position;
}

function towerFloor(position, floor) {
    let radius = dist(position.x, position.z, 0, 0);
    let feet = position.y - 1.65;
    if (radius < 12 && feet >= 39.8) return 40.5;
    for (let y = 32; y >= 8; y -= 8) {
        if (radius < 12 - 3 * y / 40 - 3 && feet >= y - 0.25) return y;
    }
    return floor;
}

function buildBeacon() {
    beacon = new AFrameP5.Container3D({x: 0, y: 44, z: 0});
    beacon.addChild(new AFrameP5.Cylinder({
        radius: 1.1, height: 1.2, red: 125, green: 100, blue: 58
    }));
    let bulb = new AFrameP5.Sphere({x: 0, y: 1.2, z: 0, radius: 0.75, red: 255, green: 220, blue: 120});
    bulb.tag.setAttribute('material', 'emissive', '#ffdc78');
    beacon.addChild(bulb);
    beaconLight = document.createElement('a-entity');
    beaconLight.setAttribute('position', {x: 0, y: 1.2, z: 0});
    beaconLight.setAttribute('light', {type: 'spot', color: '#ffdc78', intensity: 0, angle: 25, distance: 200, decay: 1});
    let target = document.createElement('a-entity');
    target.setAttribute('id', 'beaconTarget');
    target.setAttribute('position', {x: 0, y: 0, z: -100});
    beacon.tag.appendChild(target);
    beaconLight.setAttribute('light', 'target', '#beaconTarget');
    beacon.tag.appendChild(beaconLight);
    world.add(beacon);
    beacon.tag.setAttribute('visible', false);
}

function groundHeight(x, z) {
    let radius = dist(x, z, 0, 0);
    if (radius <= rockRadius) {
        return groundY;
    } else if (radius < islandRadius) {
        return map(radius, rockRadius, islandRadius, groundY, oceanY);
    } else if (radius < 130) {
        return map(radius, islandRadius, 130, oceanY, oceanY - 8);
    } else {
        return oceanY - 8;
    }
}

function updateDrowning(position) {
    let overlay = document.getElementById('waterOverlay');
    let warning = document.getElementById('drowningNotice');

    if (!boardedBoat && position.y < oceanY) {
        drowningTimer += deltaTime / 1000;
        overlay.style.background = 'rgba(8, 45, 67, 0.55)';
        warning.style.display = 'block';
        warning.textContent = 'Return to shore! ' + Math.max(0, 5 - drowningTimer).toFixed(1) + 's';

        if (drowningTimer >= 5) {
            world.setUserPosition(0, groundHeight(0, 95) + 1.65, 95);
            drowningTimer = 0;
            overlay.style.background = 'transparent';
            warning.style.display = 'none';
            showBoatMessage('You drowned and returned to the island.');
        }
    } else {
        drowningTimer = 0;
        overlay.style.background = 'transparent';
        warning.style.display = 'none';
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
        roughness: 0.65,
        side: 'double',
        transparent: true,
        opacity: 0.88,
        depthWrite: false
    });
    scene.appendChild(ocean);

    let seabed = document.createElement('a-cone');
    seabed.setAttribute('radius-bottom', 130);
    seabed.setAttribute('radius-top', islandRadius);
    seabed.setAttribute('height', 8);
    seabed.setAttribute('segments-radial', 256);
    seabed.setAttribute('open-ended', true);
    seabed.setAttribute('position', {x: 0, y: oceanY - 4, z: 0});
    seabed.setAttribute('material', {
        src: '#beach', color: '#777e7e',
        repeat: {x: 290, y: 13}, roughness: 1
    });
    scene.appendChild(seabed);

    let deepFloor = document.createElement('a-ring');
    deepFloor.setAttribute('radius-inner', 130);
    deepFloor.setAttribute('radius-outer', 1000);
    deepFloor.setAttribute('segments-theta', 256);
    deepFloor.setAttribute('position', {x: 0, y: oceanY - 8, z: 0});
    deepFloor.setAttribute('rotation', {x: -90, y: 0, z: 0});
    deepFloor.setAttribute('material', {color: '#35464b', roughness: 1});
    scene.appendChild(deepFloor);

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

class Boat {
    constructor(angle, hasTreasure) {
        this.angle = angle;
        this.radius = 220;
        this.x = sin(angle) * this.radius;
        this.z = cos(angle) * this.radius;
        this.state = 'idle';
        this.hasTreasure = hasTreasure;
        this.opened = false;
        this.ready = false;
        this.container = new AFrameP5.Container3D({
            x: this.x, y: oceanY, z: this.z
        });
        world.add(this.container);

        let hull = new AFrameP5.GLTF({
            asset: 'rowboat', x: 0, y: 0, z: 0,
            clickFunction: () => this.click()
        });
        this.container.addChild(hull);

        let fitHull = () => {
            if (this.ready) return;
            let mesh = hull.tag.getObject3D('mesh');
            if (!mesh) return;
            hull.tag.object3D.updateWorldMatrix(true, true);
            let bounds = new AFRAME.THREE.Box3();
            let inverse = hull.tag.object3D.matrixWorld.clone().invert();
            mesh.traverse(function (child) {
                if (!child.isMesh || !child.geometry) return;
                child.geometry.computeBoundingBox();
                let transform = inverse.clone().multiply(child.matrixWorld);
                bounds.union(child.geometry.boundingBox.clone().applyMatrix4(transform));
            });
            if (bounds.isEmpty()) return;
            let dimensions = bounds.getSize(new AFRAME.THREE.Vector3());
            let center = bounds.getCenter(new AFRAME.THREE.Vector3());
            let scale = 8 / Math.max(dimensions.x, dimensions.z);
            let scaleX = scale;
            let scaleZ = scale;
            let alongX = dimensions.x > dimensions.z;
            if (alongX) scaleX *= 1.2;
            else scaleZ *= 1.2;
            hull.tag.setAttribute('scale', {x: scaleX, y: scale, z: scaleZ});
            hull.tag.setAttribute('position', {
                x: -center.x * scaleX,
                y: -bounds.min.y * scale - dimensions.y * scale * 0.2,
                z: -center.z * scaleZ
            });
            let width = Math.min(dimensions.x * scaleX, dimensions.z * scaleZ);
            let height = dimensions.y * scale;
            this.deck = height * 0.38;
            this.alongX = alongX;
            addBoatAccessories(this.container, alongX, width, height, this);
            this.container.tag.setAttribute('rotation', {
                x: 0, y: degrees(angle) + 180 - (alongX ? 90 : 0), z: 0
            });
            this.ready = true;
        };
        hull.tag.addEventListener('model-loaded', fitHull, {once: true});
        if (hull.tag.getObject3D('mesh')) fitHull();


    }

    click() {
        if (!this.ready || boardedBoat) return;
        if (this.state === 'idle') {
            this.state = 'approaching';
            showBoatMessage('Boat approaching...');
        } else if (this.state === 'docked') {
            let position = world.getUserPosition();
            if (dist(position.x, position.z, this.x, this.z) > 18) return;
            boardedBoat = this;
            showBoatMessage('Click the chest to open it. Walk toward the edge to return to shore.');
            world.setUserPosition(this.x, oceanY + this.deck + 1.65, this.z);
        }
    }

    update() {
        if (this.state !== 'approaching') return;
        this.radius = Math.max(109.5, this.radius - 0.35);
        this.x = sin(this.angle) * this.radius;
        this.z = cos(this.angle) * this.radius;
        this.container.tag.setAttribute('position', {x: this.x, y: oceanY, z: this.z});
        if (this.radius === 109.5) {
            this.state = 'docked';
            showBoatMessage('Boat docked. Click again to board.');
        }
    }

    leave() {
        boardedBoat = null;
        let x = sin(this.angle) * 101;
        let z = cos(this.angle) * 101;
        world.setUserPosition(x, groundHeight(x, z) + 1.65, z);
    }

    openChest() {
        if (boardedBoat !== this || this.opened) return;
        this.opened = true;
        this.lid.tag.setAttribute('rotation', {x: 105, y: this.alongX ? 270 : 180, z: 0});
        if (this.hasTreasure) {
            this.crystal.tag.setAttribute('visible', true);
            collectTreasure();
        } else {
            showBoatMessage('This chest is empty.');
        }
    }
}

function showBoatMessage(message) {
    let notice = document.getElementById('boatNotice');
    notice.textContent = message;
}

function addBoatAccessories(boat, alongX, width, height, owner) {
    function addPart(Type, options, across, along, y) {
        options.x = across;
        options.y = y;
        options.z = along;
        if (alongX) {
            options.x = along;
            options.z = -across;
            options.rotationY = 90 + (options.rotationY || 0);
        }
        if (!options.clickFunction && Type !== AFrameP5.Container3D) {
            options.clickFunction = () => owner.click();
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
    let lanternY = deck + poleHeight;

    addPart(AFrameP5.Cylinder, {
        radius: 0.09, height: poleHeight,
        ...wood
    }, 0, lanternPosition, deck + poleHeight / 2);

    addPart(AFrameP5.Cylinder, {
        radius: 0.6, height: 0.288,
        ...darkMetal
    }, 0, lanternPosition, lanternY + 0.144);

    let bulb = addPart(AFrameP5.Sphere, {
        radius: 0.384,
        red: 255, green: 194, blue: 85
    }, 0, lanternPosition, lanternY + 0.912);

    bulb.tag.setAttribute('material', 'emissive', '#ffbf55');
    bulb.tag.setAttribute('material', 'emissiveIntensity', 1.5);

    let lamp = document.createElement('a-entity');
    lamp.setAttribute('position', {
        x: alongX ? lanternPosition : 0,
        y: lanternY + 0.912,
        z: alongX ? 0 : lanternPosition
    });
    lamp.setAttribute('light', {
        type: 'point', color: '#ffbf55', intensity: 2, distance: 12, decay: 2
    });
    boat.tag.appendChild(lamp);

    for (let across of [-0.432, 0.432]) {
        for (let offset of [-0.432, 0.432]) {
            addPart(AFrameP5.Box, {
                width: 0.132, depth: 0.132, height: 1.344,
                ...darkMetal
            }, across, lanternPosition + offset, lanternY + 0.936);
        }
    }

    addPart(AFrameP5.Cone, {
        radiusBottom: 0.72, radiusTop: 0.216, height: 0.576,
        ...darkMetal
    }, 0, lanternPosition, lanternY + 1.896);

    let chest = addPart(AFrameP5.Box, {
        width: 0.95, height: 0.52, depth: 0.65,
        clickFunction: () => { if (boardedBoat === owner) owner.openChest(); else owner.click(); },
        ...wood
    }, 0, -2.3, deck + 0.26);

    let lid = addPart(AFrameP5.Container3D, {rotationY: 180}, 0, -2.65, deck + 0.52);
    owner.lid = lid;
    lid.addChild(new AFrameP5.Box({
        width: 1, height: 0.12, depth: 0.7,
        clickFunction: () => { if (boardedBoat === owner) owner.openChest(); else owner.click(); },
        x: 0, y: 0.06, z: -0.35,
        ...wood
    }));

    for (let across of [-0.32, 0.32]) {
        lid.addChild(new AFrameP5.Box({
            width: 0.09, height: 0.035, depth: 0.71,
            clickFunction: () => { if (boardedBoat === owner) owner.openChest(); else owner.click(); },
            x: across, y: 0.135, z: -0.35,
            ...gold
        }));
    }

    let lock = addPart(AFrameP5.Box, {
        width: 0.15, height: 0.16, depth: 0.05,
        clickFunction: () => { if (boardedBoat === owner) owner.openChest(); else owner.click(); },
        ...gold
    }, 0, -1.95, deck + 0.42);

    if (owner.hasTreasure) {
        owner.crystal = createGemstone(alongX ? -2.3 : 0, deck + 1.15, alongX ? 0 : -2.3, owner.hasTreasure);
        boat.addChild(owner.crystal);
        owner.crystal.tag.setAttribute('visible', false);
    }

}

function buildStorySign() {
    let base = groundHeight(0, 88);

    for (let x of [-3.4, 3.4]) {
        world.add(new AFrameP5.Box({
            x: x, y: base + 2.5, z: 88,
            width: 0.28, height: 5, depth: 0.28,
            red: 92, green: 65, blue: 40,
            solid: true
        }));
    }

    world.add(new AFrameP5.Box({
        x: 0, y: base + 3.1, z: 88,
        width: 7.2, height: 4.3, depth: 0.22,
        red: 92, green: 65, blue: 40,
        solid: true
    }));

    signBuffer = createGraphics(1024, 600);
    signBuffer.pixelDensity(1);
    updateStorySign();

    let texture = world.createDynamicTextureFromCreateGraphics(signBuffer);
    let sign = new AFrameP5.Plane({
        x: 0, y: base + 3.1, z: 88.13,
        width: 7, height: 4.1,
        asset: texture, dynamicTexture: true,
        dynamicTextureWidth: 1024, dynamicTextureHeight: 600,
        red: 255, green: 255, blue: 255
    });
    sign.tag.setAttribute('material', 'shader', 'flat');
    world.add(sign);
}

function updateStorySign() {
    if (!signBuffer) return;
    signBuffer.background(48, 39, 30);
    signBuffer.noFill();
    signBuffer.stroke(142, 116, 81);
    signBuffer.strokeWeight(5);
    signBuffer.rect(18, 18, 988, 564);
    signBuffer.line(70, 122, 954, 122);
    signBuffer.line(70, 482, 954, 482);
    signBuffer.noStroke();
    signBuffer.textFont('Georgia');
    signBuffer.textAlign(CENTER, CENTER);
    signBuffer.fill(233, 215, 180);
    signBuffer.textSize(52);
    signBuffer.text('THE LOST LIGHT', 512, 72);
    signBuffer.textSize(30);
    signBuffer.text('Once a beacon guiding lost sailors home,\nthe lighthouse now stands silent and dark.', 512, 176);
    signBuffer.text('Its light has shattered into seven fragments,\nscattered across the island and its surrounding waters.', 512, 275);
    signBuffer.text('Recover every fragment to restore the lighthouse\nand bring its light back to life.', 512, 375);
    signBuffer.fill(190, 171, 140);
    signBuffer.textSize(24);
    signBuffer.text('Be careful. The sea is not as peaceful as it seems.', 512, 450);
    signBuffer.text('Fragments recovered: ' + treasuresCollected + ' / 7', 512, 535);
}
