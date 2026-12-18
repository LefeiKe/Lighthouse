// Textured materials and architectural details for the lighthouse.
const architectureMaterials = {
    door: ['doorWood','doorNormal','doorRough',null],
    floor: ['floorWood','floorNormal','floorRough',null],
    siding: ['sidingWood','sidingNormal','sidingRough',null],
    rust: ['rustMetal','rustNormal','rustRough','rustMask'],
    steel: ['steelMetal','steelNormal','steelRough','steelMask']
};

function applyArchitectureMaterial(entity, type, u=1, v=1) {
    let [diffuse,normal,rough,metal] = architectureMaterials[type];
    let repeat = {x:u,y:v};
    let material = {
        shader:'standard', color:'#ffffff', src:'#'+diffuse, repeat,
        normalMap:'#'+normal, normalTextureRepeat:repeat,
        normalScale:{x:0.65,y:0.65},
        roughnessMap:'#'+rough, roughnessTextureRepeat:repeat, roughness:1,
        metalness:metal ? 0.65 : 0
    };
    if (metal) {
        material.metalnessMap='#'+metal;
        material.metalnessTextureRepeat=repeat;
    }
    entity.setAttribute('material',material);
}

function architecturePart(parent, type, attrs, material, u=1,v=1) {
    let part=storyPart(parent,type,attrs);
    if(material) applyArchitectureMaterial(part,material,u,v);
    return part;
}

function architectureBar(parent,a,b,r,material='rust') {
    let T=AFRAME.THREE;
    let start=new T.Vector3(...a), end=new T.Vector3(...b);
    let middle=start.clone().add(end).multiplyScalar(0.5);
    let direction=end.clone().sub(start);
    let q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize());
    let e=new T.Euler().setFromQuaternion(q,'XYZ');
    return architecturePart(parent,'a-cylinder',{
        position:middle, radius:r,height:direction.length(),segmentsRadial:8,
        rotation:{x:degrees(e.x),y:degrees(e.y),z:degrees(e.z)}
    },material,1,Math.max(1,direction.length()));
}

function stoneBand(scene,y,r,height) {
    let band=storyPart(scene,'a-cylinder',{
        position:{x:0,y,z:0},radius:r,height,
        'segments-radial':96,'open-ended':true
    });
    band.setAttribute('material',{
        src:'#stoneWall',normalMap:'#stoneNormal',roughnessMap:'#stoneRoughness',
        repeat:{x:36,y:1},normalTextureRepeat:{x:36,y:1},
        roughness:1,color:'#a5a19a',side:'front'
    });
}

// Actual openings in the fifth-storey wall. Three's cylinder azimuth is
// measured from +Z, so the windows face the dock, east and the northern rocks.
const watchroomFloor=32;
const watchroomWindowBottom=33.0,watchroomWindowTop=35.65;
const watchroomWindowHalfAngle=.115;
const watchroomWindowAngles=[.26,Math.PI/2,Math.PI];
function towerWallRadius(y){return 12-3*y/40;}
function watchroomWindowLocation(theta,y=(watchroomWindowBottom+watchroomWindowTop)/2){
    const r=towerWallRadius(y);
    return {x:r*Math.sin(theta),y,z:r*Math.cos(theta)};
}
function towerWallSections(){
    const full=2*Math.PI;
    const sections=[{bottom:4,top:watchroomWindowBottom,start:0,span:full}];
    let start=0;
    for(const theta of watchroomWindowAngles){
        const left=theta-watchroomWindowHalfAngle,right=theta+watchroomWindowHalfAngle;
        sections.push({bottom:watchroomWindowBottom,top:watchroomWindowTop,start,span:left-start});
        start=right;
    }
    sections.push({bottom:watchroomWindowBottom,top:watchroomWindowTop,start,span:full-start});
    sections.push({bottom:watchroomWindowTop,top:40,start:0,span:full});
    return sections;
}
function buildTowerWall(){
    const T=AFRAME.THREE,scene=document.getElementById('VRScene');
    const group=new T.Group();
    const material=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,side:T.DoubleSide,
        normalScale:new T.Vector2(2,2)});
    const loader=new T.TextureLoader();
    for(const [id,key] of [['stoneWall','map'],['stoneNormal','normalMap'],['stoneRoughness','roughnessMap']]){
        loader.load(document.getElementById(id).src,texture=>{
            texture.wrapS=texture.wrapT=T.RepeatWrapping;
            texture.repeat.set(40,18);
            if(key==='map')texture.colorSpace=T.SRGBColorSpace;
            material[key]=texture;material.needsUpdate=true;
        });
    }
    for(const section of towerWallSections()){
        const {bottom,top,start,span}=section;
        const geometry=new T.CylinderGeometry(towerWallRadius(top),towerWallRadius(bottom),
            top-bottom,Math.max(3,Math.ceil(128*span/(2*Math.PI))),1,true,start,span);
        geometry.translate(0,(bottom+top)/2,0);
        // Keep the original 40x18 stone tiling continuous across the bands.
        const uv=geometry.attributes.uv;
        for(let i=0;i<uv.count;i++){
            uv.setXY(i,(start+uv.getX(i)*span)/(2*Math.PI),
                (bottom-4+uv.getY(i)*(top-bottom))/36);
        }
        uv.needsUpdate=true;
        group.add(new T.Mesh(geometry,material));
    }
    scene.object3D.add(group);
}
function buildWatchroomWindows(scene){
    const height=watchroomWindowTop-watchroomWindowBottom;
    for(const theta of watchroomWindowAngles){
        const position=watchroomWindowLocation(theta);
        const width=2*towerWallRadius(position.y)*Math.sin(watchroomWindowHalfAngle);
        const frame=storyPart(scene,'a-entity',{position,rotation:{x:0,y:theta*180/Math.PI,z:0}});
        // Deep stone jambs close the edges of the tapered stone surface, but
        // no glass or solid back covers the opening.
        for(const side of [-1,1]){
            const jamb=storyBox(frame,side*(width/2+.015),0,0,.25,height+.26,.62,'#88837a');
            jamb.setAttribute('material',{src:'#stoneWall',color:'#b2aaa0',roughness:1});
        }
        for(const side of [-1,1]){
            const lintel=storyBox(frame,0,side*(height/2),0,width+.32,.24,.66,'#88837a');
            lintel.setAttribute('material',{src:'#stoneWall',color:'#b2aaa0',roughness:1});
        }
        // A narrow iron mullion and sill keep the opening readable as a window.
        architecturePart(frame,'a-box',{position:'0 0 -0.13',width:.085,height:height-.22,depth:.1},'steel',1,3);
        architecturePart(frame,'a-box',{position:'0 -0.42 -0.13',width:width-.18,height:.07,depth:.1},'steel',3,1);
    }
}
function watchroomWindowProximity(position){
    if(Math.abs(position.y-playerEyeHeight-watchroomFloor)>1.25)return 0;
    let distance=Infinity;
    for(const theta of watchroomWindowAngles){
        const window=watchroomWindowLocation(theta);
        distance=Math.min(distance,Math.hypot(position.x-window.x,position.z-window.z));
    }
    return Math.max(0,Math.min(1,(3.5-distance)/2));
}

// The body is at (8,-17), so bay 6 (270–315 degrees) faces the rocks.
const lanternBrokenBay=6;
const lanternWindowRadius=8;
const lanternWindowCorners=Array.from({length:8},(_,i)=>({
    x:lanternWindowRadius*Math.cos(i*Math.PI/4),
    z:lanternWindowRadius*Math.sin(i*Math.PI/4)
}));
function lanternWindowBlocksMove(from,x,z){
    const feet=from.y-playerEyeHeight;
    if(feet<40.15 || feet>47.25)return false;
    for(let i=0;i<8;i++){
        if(i===lanternBrokenBay)continue;
        const a=lanternWindowCorners[i],b=lanternWindowCorners[(i+1)%8];
        const rail={x1:a.x,z1:a.z,x2:b.x,z2:b.z,y1:feet,y2:feet};
        const before=railDistance(rail,from.x,from.z,feet);
        const after=railDistance(rail,x,z,feet);
        if(after<.25 && (before>=.25 || after<before-1e-6))return true;
    }
    return false;
}
function addShatteredLanternGlass(pane,width){
    const T=AFRAME.THREE,glass=new T.MeshStandardMaterial({
        color:0xa1bac4,transparent:true,opacity:.48,roughness:.22,
        metalness:.05,side:T.DoubleSide,depthWrite:false
    });
    // Jagged glass remains at the jambs and overhead, never across the passage.
    const half=width/2-.09;
    const triangles=[
        [[-half,-3.1],[-half,.4],[-half+.52,-2.32]],
        [[-half,.4],[-half,3.1],[-half+.83,2.66]],
        [[half,-3.1],[half,-.5],[half-.74,-2.55]],
        [[half,-.5],[half,3.1],[half-.64,1.85]],
        [[-half,3.1],[-.65,3.1],[-1.65,2.35]],
        [[-.65,3.1],[.9,3.1],[.27,2.43]],
        [[.9,3.1],[half,3.1],[1.48,2.24]]
    ];
    const vertices=triangles.flatMap(t=>t.flatMap(([x,y])=>[x,y,0]));
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    const shard=storyPart(pane,'a-entity',{});
    shard.setObject3D('mesh',new T.Mesh(geo,glass));
}
function buildArchitecture() {
    let scene=document.getElementById('VRScene');
    // Masonry courses break up the tower silhouette.
    for (let y of [4.25,12,24,36,39.4]) {
        stoneBand(scene,y,12-3*y/40+0.20,y>39?0.5:0.28);
    }
    stoneBand(scene,40.4,12.15,0.24);

    // Recessed-looking shuttered niches on the exterior (not wall openings).
    for(let i=0;i<4;i++){
        let y=7+i*6.4, a=(i*1.45+0.9);
        let r=12-3*y/40;
        let window=storyPart(scene,'a-entity',{
            position:{x:Math.cos(a)*(r+0.12),y,z:Math.sin(a)*(r+0.12)},
            rotation:{x:0,y:90-degrees(a),z:0}
        });
        storyBox(window,0,0,0,0.98,2.1,0.12,'#171c20');
        for(let side of [-1,1]){
            let trim=storyBox(window,side*0.57,0,0.04,0.18,2.3,0.25,'#88837a');
            trim.setAttribute('material',{src:'#stoneWall',color:'#b2aaa0'});
            architecturePart(window,'a-box',{position:{x:side*0.23,y:0,z:0.10},width:0.43,height:1.98,depth:0.12},'door',0.5,1);
        }
        for(let dy of [-1.11,1.11]){
            let trim=storyBox(window,0,dy,0.06,1.35,0.22,0.32,'#88837a');
            trim.setAttribute('material',{src:'#stoneWall',color:'#b2aaa0'});
        }
        architecturePart(window,'a-box',{position:'0 0.55 0.20',width:0.88,height:0.07,depth:0.05},'rust');
    }

    buildWatchroomWindows(scene);

    // Balcony railing, with a continuous pair of horizontal iron rings.
    let railR=11.65, base=40.5;
    for(let i=0;i<40;i++){
        let a=i*TWO_PI/40;
        architectureBar(scene,[railR*cos(a),base,railR*sin(a)],[railR*cos(a),base+1.25,railR*sin(a)],0.055);
    }
    for(let y of [base+0.52,base+1.25]){
        architecturePart(scene,'a-torus',{position:{x:0,y,z:0},rotation:'90 0 0',radius:railR,'radius-tubular':0.065,'segments-radial':8,'segments-tubular':96},'rust',16,1);
    }

    // Metal-framed lantern room with dirty, partially broken glass.
    let radius=lanternWindowRadius, low=40.65, high=47.25;
    for(let i=0;i<8;i++){
        let a=i*TWO_PI/8,b=(i+1)*TWO_PI/8;
        let x1=radius*cos(a),z1=radius*sin(a),x2=radius*cos(b),z2=radius*sin(b);
        let width=dist(x1,z1,x2,z2),cx=(x1+x2)/2,cz=(z1+z2)/2;
        let pane=storyPart(scene,'a-entity',{
            position:{x:cx,y:(low+high)/2,z:cz},
            rotation:{x:0,y:degrees(atan2(z1-z2,x2-x1)),z:0}
        });
        const broken=i===lanternBrokenBay;
        for(let dy of broken?[-3.15,3.15]:[-3.15,0,3.15]){
            architecturePart(pane,'a-box',{position:{x:0,y:dy,z:0},width,height:0.13,depth:0.17},'steel',4,1);
        }
        // Add the corner posts separately so the broken opening has no mullion.
        architecturePart(pane,'a-box',{position:{x:-width/2,y:0,z:0},width:.15,height:6.4,depth:.2},'steel',1,4);
        if(broken){addShatteredLanternGlass(pane,width);continue;}
        architecturePart(pane,'a-box',{position:'0 0 0',width:0.12,height:6.4,depth:0.17},'steel',1,4);
        let glass=storyPart(pane,'a-plane',{width:width-0.2,height:6.3});
        glass.setAttribute('material',{
            shader:'standard',color:'#9eafb7',transparent:true,opacity:0.16,
            roughness:0.22,metalness:0,side:'double',depthWrite:false
        });
        let stains=storyPart(pane,'a-plane',{position:'0 0 0.018',width:width-0.2,height:6.3});
        stains.setAttribute('material',{
            src:'#glassStains',normalMap:'#glassNormal',transparent:true,
            opacity:0.48,roughness:0.55,side:'double',depthWrite:false
        });
    }
    // Unlit beacon: the story will later reveal why it is dark.
    architecturePart(scene,'a-cylinder',{position:'0 41.3 0',radius:1.5,height:1.6},'steel',4,2);
    architecturePart(scene,'a-cylinder',{position:'0 42.25 0',radius:1.9,height:0.3},'rust',6,1);
    for(let i=0;i<9;i++){
        let y=42.55+i*0.32, r=1.48+0.34*sin(i*PI/8);
        let ring=storyPart(scene,'a-torus',{position:{x:0,y,z:0},rotation:'90 0 0',radius:r,'radius-tubular':0.095,'segments-radial':8,'segments-tubular':48});
        ring.setAttribute('material',{color:'#83979b',roughness:0.22,metalness:0.15,transparent:true,opacity:0.65});
    }
    for(let i=0;i<6;i++){
        let a=i*TWO_PI/6;
        architectureBar(scene,[1.65*cos(a),42.4,1.65*sin(a)],[1.65*cos(a),45.35,1.65*sin(a)],0.065,'steel');
    }
    architecturePart(scene,'a-cylinder',{position:'0 45.4 0',radius:1.8,height:0.25},'steel',4,1);
    // Roof finial and weathered metal cap.
    architecturePart(scene,'a-cylinder',{position:'0 55.6 0',radius:0.09,height:1.3},'steel');
    architecturePart(scene,'a-sphere',{position:'0 56.3 0',radius:0.22},'rust');

    // Keep the main stair access clear.
    architecturePart(scene,'a-box',{position:'5 0.5 -2',width:1.2,height:1,depth:0.9},'siding');
}


// Two straight flights per storey, connected by a broad U-turn landing.
// The stairwell has identical openings on every level, with no ceiling across the flights.
let towerSurfaces = [];
let towerRailColliders=[];
let stairFlights=[];

const stairOffset = -4.0;
const stairLeft = stairOffset - 1.25;
const stairRight = stairOffset + 1.25;
const stairWidth = 2.2;
const stairStart = 3.4;
const stairEnd = -3.4;
const stairwellHalfWidth = 2.35;
const landingDepth = 1.5;
const stairwellBack = stairEnd - landingDepth;

function towerFloorRadius(y) {
    return y === 40.5 ? 12 : 12 - 3*y/40 + 0.025;
}

// Physical guard boundary, matching the visible handrail and its slope.
function registerTowerRail(x1,z1,y1,x2,z2,y2) {
    towerRailColliders.push({x1,z1,y1,x2,z2,y2});
}

function guardRail(scene,x1,z1,y1,x2,z2,y2) {
    registerTowerRail(x1,z1,y1,x2,z2,y2);
    architectureBar(scene,[x1,y1+1.05,z1],[x2,y2+1.05,z2],0.065);
    let count=Math.max(1,Math.ceil(Math.hypot(x2-x1,z2-z1)/1.4));
    for(let i=0;i<=count;i++){
        let t=i/count,x=lerp(x1,x2,t),z=lerp(z1,z2,t),y=lerp(y1,y2,t);
        architectureBar(scene,[x,y,z],[x,y+1.05,z],0.045);
    }
}

function towerSurface(x,z,w,d,y,material='floor',thickness=0.32) {
    let box=new AFrameP5.Box({
        x,y:y-thickness/2,z,width:w,depth:d,height:thickness,
        solid:false,red:255,green:255,blue:255
    });
    world.add(box);
    applyArchitectureMaterial(box.tag,material,Math.max(1,w/2),Math.max(1,d/2));
    towerSurfaces.push({x,z,w,d,y});
    return box;
}

function stairRail(scene,x,z1,y1,z2,y2) {
    guardRail(scene,x,z1,y1,x,z2,y2);
}

function buildStraightStairs() {
    let scene=document.getElementById('VRScene');
    // Each level has two compact flights of 17 steps and a turning landing.
    for(let level=0;level<5;level++){
        let base=level*8, rise=level===4?8.5:8;
        let half=rise/2, n=17, run=stairStart-stairEnd, depth=run/n;
        stairFlights.push({x:stairLeft,z0:stairStart,z1:stairEnd,y0:base,y1:base+half});
        stairFlights.push({x:stairRight,z0:stairEnd,z1:stairStart,y0:base+half,y1:base+rise});
        for(let i=0;i<n;i++){
            let y=base+(i+1)*half/n;
            let z=stairStart-(i+0.5)*depth;
            towerSurface(stairLeft,z,stairWidth,depth+0.015,y,'floor',0.26);
            let y2=base+half+(i+1)*half/n;
            let z2=stairEnd+(i+0.5)*depth;
            towerSurface(stairRight,z2,stairWidth,depth+0.015,y2,'floor',0.26);
        }
        towerSurface(stairOffset,stairEnd-landingDepth/2,2*stairwellHalfWidth,landingDepth,base+half);
        for(let x of [stairLeft-stairWidth/2,stairLeft+stairWidth/2]){
            stairRail(scene,x,stairStart,base,stairEnd,base+half);
        }
        for(let x of [stairRight-stairWidth/2,stairRight+stairWidth/2]){
            stairRail(scene,x,stairEnd,base+half,stairStart,base+rise);
        }
        guardRail(scene,stairOffset-stairwellHalfWidth,stairwellBack,base+half,stairOffset+stairwellHalfWidth,stairwellBack,base+half);
        for(let x of [stairOffset-stairwellHalfWidth,stairOffset+stairwellHalfWidth]) guardRail(scene,x,stairEnd,base+half,x,stairwellBack,base+half);
    }



    // Real circular floor meshes with a rectangular stairwell cutout.
    for(let y of [8,16,24,32,40.5]){
        let r=towerFloorRadius(y);
        let shape=new AFRAME.THREE.Shape();
        shape.absarc(0,0,r,0,Math.PI*2,false);
        let hole=new AFRAME.THREE.Path();
        hole.moveTo(stairOffset-stairwellHalfWidth,-stairStart);
        hole.lineTo(stairOffset-stairwellHalfWidth,-stairwellBack);
        hole.lineTo(stairOffset+stairwellHalfWidth,-stairwellBack);
        hole.lineTo(stairOffset+stairwellHalfWidth,-stairStart);hole.closePath();
        // Shape coordinates use negative world Z after rotating onto the floor.
        shape.holes.push(hole);
        let geometry=new AFRAME.THREE.ExtrudeGeometry(shape,{depth:0.35,bevelEnabled:false,curveSegments:64});
        geometry.rotateX(-Math.PI/2);
        geometry.translate(0,y-0.35,0);
        let uv=geometry.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3,uv.getY(i)/3);
        uv.needsUpdate=true;
        let holder=document.createElement('a-entity');
        holder.setObject3D('mesh',new AFRAME.THREE.Mesh(geometry,new AFRAME.THREE.MeshStandardMaterial()));
        scene.appendChild(holder);
        // Direct Three.js material for custom mesh; same wood texture as steps.
        let mesh=holder.getObject3D('mesh'), loader=new AFRAME.THREE.TextureLoader();
        for(let [id,key] of [['floorWood','map'],['floorNormal','normalMap'],['floorRough','roughnessMap']]){
            loader.load(document.getElementById(id).src,function(tex){
                tex.wrapS=tex.wrapT=AFRAME.THREE.RepeatWrapping;
                if(key==='map')tex.colorSpace=AFRAME.THREE.SRGBColorSpace;
                mesh.material[key]=tex;mesh.material.needsUpdate=true;
            });
        }
        mesh.material.roughness=1;
        // Front floor itself serves as the access landing; only three sides need guards.
        for(let x of [stairOffset-stairwellHalfWidth,stairOffset+stairwellHalfWidth]) guardRail(scene,x,stairwellBack,y,x,stairStart,y);
        guardRail(scene,stairOffset-stairwellHalfWidth,stairwellBack,y,stairOffset+stairwellHalfWidth,stairwellBack,y);
    }
}

function towerWalkingSurface(position,floor) {
    let x=position.x,z=position.z,feet=position.y-playerEyeHeight;
    let radius=Math.hypot(x,z);
    const reach=0.48;
    for(let y of [8,16,24,32,40.5]){
        let r=towerFloorRadius(y);
        let hole=Math.abs(x-stairOffset)<stairwellHalfWidth && z>stairwellBack && z<stairStart;
        if(radius<=r && !hole && y<=feet+reach)floor=Math.max(floor,y);
    }
    // Follow the continuous stair slope rather than snapping to each separate box.
    // Add half a riser so the feet stay above the rendered treads.
    for(let flight of stairFlights){
        let t=(z-flight.z0)/(flight.z1-flight.z0);
        if(Math.abs(x-flight.x)>stairWidth/2+0.025 || t<0 || t>1)continue;
        let rise=flight.y1-flight.y0;
        let surface=flight.y0+rise*t+Math.min(rise/17, rise*(1-t));
        if(surface<=feet+reach)floor=Math.max(floor,surface);
    }
    for(let s of towerSurfaces){
        // Only the flat turning platforms need separate support; stair treads use the slope.
        if(s.d<1)continue;
        if(Math.abs(x-s.x)<=s.w/2+0.035 && Math.abs(z-s.z)<=s.d/2+0.035 && s.y<=feet+reach)floor=Math.max(floor,s.y);
    }
    return floor;
}


// Desktop movement is owned by this controller, not the default WASD component.
let playerInside=false;
const walkSpeed=6.5;
const stairSpeed=3.8;
const playerEyeHeight=1.65;
const movementKeys=new Set();
const navigationKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);

function setupTowerMovement(){
    world.enableWASD(false);
    window.addEventListener('keydown',e=>{
        if(navigationKeys.has(e.code)){e.preventDefault();movementKeys.add(e.code);}
    });
    window.addEventListener('keyup',e=>movementKeys.delete(e.code));
    window.addEventListener('blur',()=>movementKeys.clear());
    document.getElementById('keeperNote').addEventListener('close',()=>movementKeys.clear());
}

function resetTowerMotion(){
    playerInside=false;
    movementKeys.clear();
}

function railDistance(rail,x,z,feet){
    let dx=rail.x2-rail.x1,dz=rail.z2-rail.z1;
    let length2=dx*dx+dz*dz;
    if(length2<1e-8)return Infinity;
    let t=Math.max(0,Math.min(1,((x-rail.x1)*dx+(z-rail.z1)*dz)/length2));
    let height=rail.y1+t*(rail.y2-rail.y1);
    if(feet>height+1.25 || feet+playerEyeHeight<height+0.08)return Infinity;
    return Math.hypot(x-rail.x1-t*dx,z-rail.z1-t*dz);
}

// Pure collision test. A rejected movement never reaches setUserPosition.
function testTowerMove(from,x,z,inside){
    let feet=from.y-playerEyeHeight,r=Math.hypot(x,z),oldR=Math.hypot(from.x,from.z);
    let wall=12-3*Math.max(0,Math.min(1,feet/40));
    let passage=doorUnlocked && doorAngle>=75 && z>0 && Math.abs(x)<1.65 && feet<1;
    let side=inside;
    if(feet<39.9){
        if(passage){
            if(r<wall-0.30)side=true;
            if(r>wall+0.30)side=false;
        }else if(inside ? (r>wall-0.30 && r>oldR+1e-8) : (r<wall+0.30 && r<oldR-1e-8))return null;
    }else if(inside){
        if(r>11.35 && r>oldR+1e-8)return null;
        if(lanternWindowBlocksMove(from,x,z))return null;
    }
    if(r<12.5 && feet>=-0.2){
        for(let rail of towerRailColliders){
            let old=railDistance(rail,from.x,from.z,feet);
            let next=railDistance(rail,x,z,feet);
            if(next<0.22 && (old>=0.22 || next<old-1e-6))return null;
        }
    }
    if(!side && boatBlocksMove(from,x,z))return null;
    if(side && furnitureBlocksMove(from,x,z))return null;
    return {x,z,inside:side};
}

function updateTowerMotion(position){
    if(guardianTransitionActive() || document.getElementById('keeperNote').open || document.getElementById('watchroomJournal')?.open || teddyWorkshopActive() || woodWorkshopActive() || finalBossLocksMovement())return position;
    let forward=Number(movementKeys.has('KeyW')||movementKeys.has('ArrowUp'))-Number(movementKeys.has('KeyS')||movementKeys.has('ArrowDown'));
    let right=Number(movementKeys.has('KeyD')||movementKeys.has('ArrowRight'))-Number(movementKeys.has('KeyA')||movementKeys.has('ArrowLeft'));
    if(!forward && !right)return position;
    let camera=document.getElementById('VRScene').camera;
    if(!camera)return position;
    let heading=new AFRAME.THREE.Vector3();
    camera.getWorldDirection(heading);
    let horizontal=Math.hypot(heading.x,heading.z);
    if(horizontal<0.001)return position;
    let fx=heading.x/horizontal,fz=heading.z/horizontal;
    let onStairs=stairFlights.some(f=>Math.abs(position.x-f.x)<stairWidth/2+0.1 && position.z>=Math.min(f.z0,f.z1)-0.1 && position.z<=Math.max(f.z0,f.z1)+0.1 && position.y-playerEyeHeight>=f.y0-0.5 && position.y-playerEyeHeight<=f.y1+0.5);
    let scale=(onStairs?stairSpeed:walkSpeed)*Math.min(deltaTime,100)/1000/Math.hypot(forward,right);
    let dx=(fx*forward-fz*right)*scale,dz=(fz*forward+fx*right)*scale;
    let steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/0.08));
    let current={x:position.x,y:position.y,z:position.z};
    let side=playerInside;
    for(let i=0;i<steps;i++){
        let candidates=[[dx/steps,dz/steps],[dx/steps,0],[0,dz/steps]];
        let accepted=null;
        // Project blocked motion onto the wall tangent for smoother sliding.
        let radius=Math.hypot(current.x,current.z);
        let wall=12-3*Math.max(0,Math.min(1,(current.y-playerEyeHeight)/40));
        if(radius>0.01 && Math.abs(radius-wall)<0.65){
            let nx=current.x/radius,nz=current.z/radius;
            let radial=(dx*nx+dz*nz)/steps;
            let tx=dx/steps-radial*nx,tz=dz/steps-radial*nz;
            // Follow the circular arc instead of cutting across the boundary.
            let angle=Math.atan2(current.z,current.x)+(tx*(-nz)+tz*nx)/radius;
            candidates.splice(1,0,[radius*Math.cos(angle)-current.x,radius*Math.sin(angle)-current.z]);
        }
        for(let [sx,sz] of candidates){
            if(Math.hypot(sx,sz)<1e-8)continue;
            let next=testTowerMove(current,current.x+sx,current.z+sz,side);
            if(!next)continue;
            let nextPosition={x:next.x,y:current.y,z:next.z};
            let feet=current.y-playerEyeHeight;
            let oldSupport=towerWalkingSurface(current,walkingSurface(current.x,current.z));
            let support=towerWalkingSurface(nextPosition,walkingSurface(next.x,next.z));
            // Prevent walking off the open shaft or stepping sideways off a flight.
            if(side && oldSupport>0.5 && oldSupport-support>0.55)continue;
            if(support>feet+0.5)continue;
            if(guardianBlocksMove(current,next.x,next.z,support,side))continue;
            if(combatActive() && combatBlocksMove(current,next.x,next.z))continue;
            // Follow a descending step immediately when grounded, instead of hovering above it.
            let grounded=Math.abs(feet-oldSupport)<0.22;
            let targetY=grounded && Math.abs(support-oldSupport)<=0.5 ? support+playerEyeHeight : Math.max(current.y,support+playerEyeHeight);
            accepted={...next,y:targetY};
            break;
        }
        if(!accepted)break;
        current={x:accepted.x,y:accepted.y,z:accepted.z};
        side=accepted.inside;
    }
    if(Math.hypot(current.x-position.x,current.z-position.z)>1e-8){
        // The library may return a mutable position object. Save coordinates before moving.
        let startX=position.x,startZ=position.z;
        world.setUserPosition(current.x,current.y,current.z);
        let actual=world.getUserPosition();
        const travelled=Math.hypot(actual.x-startX,actual.z-startZ);
        recordWalkingDistance(travelled);
        // The library may expose the previous position until its next render tick.
        // Our collision-checked displacement is available immediately, so a
        // successfully accepted walk can still make a step sound.
        const acceptedDistance=Math.hypot(current.x-startX,current.z-startZ);
        if(typeof updateWalkingAudio==='function' && acceptedDistance<2)updateWalkingAudio(acceptedDistance,current,onStairs,side);
        // Only update the side when the movement API actually accepted the crossing.
        if(Math.hypot(actual.x-current.x,actual.z-current.z)<0.15)playerInside=side;
        return actual;
    }
    return position;
}

// Distance-driven walking effect, applied only during the desktop render.
let walkPhase=0, walkBlend=0, walkDistance=0;
let walkRenderer=null;
const walkBobHeight=0.085;
const walkBobSide=0.035;

function recordWalkingDistance(distance){
    if(Number.isFinite(distance) && distance>0 && distance<2)walkDistance+=distance;
}

function installWalkingRenderEffect(){
    let scene=document.getElementById('VRScene');
    let renderer=scene.renderer;
    if(!renderer || renderer===walkRenderer)return;
    let originalRender=renderer.render;
    renderer.render=function(renderScene,camera,...rest){
        // Apply the remote-arena camera position at actual render time, too.
        // This prevents an idle A-Frame P5 camera tick from undoing teleport synchronization.
        if(camera===scene.camera && !(renderer.xr && renderer.xr.isPresenting)){
            if(typeof finalOrvilleLook!=='undefined' && finalOrvilleLook)faceTeleportDirection(finalOrvilleLook,scene);
            const cinematic=typeof finalFallCameraPosition!=='undefined'?finalFallCameraPosition:null;
            const target=cinematic || guardianTransition?.cameraPosition || combatBattle?.lastPlayerPosition;
            if(target){
                syncTeleportCameraPosition(target,scene);
                if(cinematic && finalFallCameraDirection)faceTeleportDirection(finalFallCameraDirection,scene);
                else if(guardianTransition?.lookDirection)faceTeleportDirection(guardianTransition.lookDirection,scene);
                return originalRender.call(this,renderScene,camera,...rest);
            }
        }
        // Do not alter the player transform, collision checks, or VR views.
        if(camera!==scene.camera || (renderer.xr && renderer.xr.isPresenting) || walkBlend<0.001){
            return originalRender.call(this,renderScene,camera,...rest);
        }
        let x=camera.position.x,y=camera.position.y,z=camera.position.z;
        let right=new AFRAME.THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
        right.y=0;
        if(right.lengthSq()>0.0001)right.normalize();
        let sway=Math.sin(walkPhase/2)*walkBobSide*walkBlend;
        camera.position.x+=right.x*sway;
        camera.position.z+=right.z*sway;
        camera.position.y+=Math.cos(walkPhase)*walkBobHeight*walkBlend;
        camera.updateMatrixWorld(true);
        try {
            return originalRender.call(this,renderScene,camera,...rest);
        } finally {
            // Restore immediately so the library always sees the real player position.
            camera.position.set(x,y,z);
            camera.updateMatrixWorld(true);
        }
    };
    walkRenderer=renderer;
}

function updateWalkingEffect(){
    installWalkingRenderEffect();
    let dt=Math.max(0,Math.min(deltaTime,100))/1000;
    let moving=walkDistance>0.0005;
    walkBlend+=(Number(moving)-walkBlend)*(1-Math.exp(-14*dt));
    // About 2.5 visible steps per second at the normal movement speed.
    if(moving)walkPhase=(walkPhase+walkDistance*2*Math.PI/2.6)%(4*Math.PI);
    walkDistance=0;
}

