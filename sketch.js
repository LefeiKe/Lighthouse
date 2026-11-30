// variable to hold a reference to our A-Frame world
let world;
let treasuresCollected = 0;
let totalTreasures = 5;

let fogDistances = [25, 35, 50, 70, 95, 140];

function setup() {
    // no canvas needed
    noCanvas();

    // construct the A-Frame world
    // this function requires a reference to the ID of the 'a-scene' tag in our HTML document
    world = new AFrameP5.World('VRScene');
    world.setUserPosition(-90, 1.6, 80);
    world.setFlying(true);
    /*
    world.setGravity({
        strength: 0.005,
        maxFallSpeed: 0.15,
        floorY: 0,
        stepHeight: 0.5
    })
    */

    let beach = new AFrameP5.Plane({
        width: 1000, height: 1000,
        x: 0, y: -0.05, z: 0,
        rotationX: -90,
        red: 65, green: 62, blue: 57
    });
    world.add(beach);
    
    let ocean = new AFrameP5.Plane({
        width: 1000, height: 1000,
        x: -600, y: 0, z: 0,
        rotationX: -90,
        red: 15, green: 30, blue: 40
    });
    world.add(ocean);

    let rocks = [];
    let numRocks = 45;
    let minDistance = 8;

    for (let i = 0; i < numRocks; i++) {
        let x;
        let z;
        let size = random(0.5, 1.8);
        let validPosition = false;

        // Try finding a position that isn't too close to other rocks
        for (let attempt = 0; attempt < 30; attempt++) {
            x = random(-95, 100);
            z = random(-120, 140);

            validPosition = true;

            // Keep rocks away from the lighthouse and player spawn
            if (dist(x, z, 0, 0) < 20 ||
                dist(x, z, -90, 80) < 12) {
                validPosition = false;
            }

            // Check distance from existing rocks
            for (let rock of rocks) {
                if (dist(x, z, rock.x, rock.z) < minDistance + size + rock.size) {
                    validPosition = false;
                    break;
                }
            }

            if (validPosition) {
                break;
            }
        }

        if (!validPosition) {
            continue;
        }

        let rock = new AFrameP5.Sphere({
            x: x,
            y: size * 0.35,
            z: z,
            radius: size,
            scaleX: random(0.8, 1.3),
            scaleY: random(0.35, 0.65),
            scaleZ: random(0.8, 1.3),
            red: random(45, 65),
            green: random(47, 65),
            blue: random(47, 65)
        });

        world.add(rock);

        rocks.push({
            x: x,
            z: z,
            size: size
        });
    }

    let towerBase = new AFrameP5.Cone({
        radiusBottom: 12,
        radiusTop: 11.7,
        height: 4,
        x: 0, y: 2, z: 0,
        red: 0, green: 0, blue: 0,
        openEnded: true,
        side: 'double',
        segmentsRadial: 128,
        thetaStart: 10,
        thetaLength: 340
    });
    world.add(towerBase);
    
    let tower = new AFrameP5.Cone({
        radiusBottom: 11.7,
        radiusTop: 9,
        height: 36,
        x: 0, y: 22, z: 0,
        red: 0, green: 0, blue: 0,
        openEnded: true,
        side: 'double',
        segmentsRadial: 128
    });
    world.add(tower);

    let balcony = new AFrameP5.Cylinder({
        radius: 12,
        height: 1,
        x: 0, y: 40, z: 0,
        red: 0, green: 0, blue: 0
    });
    world.add(balcony);

    for (let i = 0; i < 8; i++) {
        let angle = TWO_PI / 8 * i;
    
        let pillar = new AFrameP5.Box({
            width: 0.5,
            height: 7,
            depth: 0.5,
            x: cos(angle) * 8,
            y: 44,
            z: sin(angle) * 8,
            red: 0, green: 0, blue: 0
        });
        world.add(pillar);
    }

    let roof = new AFrameP5.Cone({
        radiusBottom: 10,
        radiusTop: 0,
        height: 8,
        x: 0, y: 51, z: 0,
        red: 0, green: 0, blue: 0
    });
    world.add(roof);

    let stairs = [];
    let stepHeight = 0.25;
    let stepWidth = 3;
    let stepDepth = 1.5;
    let numSteps = 162;
    let angleIncrement = 0.12;

    for (let i = 0; i < numSteps; i++) {

        let y = i * stepHeight + stepHeight / 2;
        let angle = i * angleIncrement;

        // Calculate the tower's radius at this height
        let towerRadius = 12 - (3 * y / 40);

        // Keep the stairs inside the tower wall
        let stairRadius = towerRadius - 1.7;

        let step = new AFrameP5.Box({
            width: stepWidth,
            height: stepHeight,
            depth: stepDepth,

            x: cos(angle) * stairRadius,
            y: y,
            z: sin(angle) * stairRadius,

            rotationY: -degrees(angle),

            red: 40, green: 40, blue: 40,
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

        // Calculate the tower radius at this height
        let towerRadius = 12 - (3 * y / 40);

        // Leave room for the spiral staircase
        let floorRadius = towerRadius - 3;

        let floor = new AFrameP5.Cylinder({
            radius: floorRadius,
            height: floorThickness,
            x: 0,
            y: y - floorThickness / 2,
            z: 0,
            red: 40, green: 40, blue: 40,
            segmentsRadial: 128
        });

        world.add(floor);
        floors.push(floor);
    }




}

function draw() {

}

function updateFog() {
    let scene = document.querySelector('#VRScene');

    scene.setAttribute('fog', 'far', fogDistances[treasuresCollected]);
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
