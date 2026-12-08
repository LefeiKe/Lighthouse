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

function buildArchitecture() {
    let scene=document.getElementById('VRScene');
    // Masonry courses break up the tower silhouette.
    for (let y of [4.25,12,24,36,39.4]) {
        stoneBand(scene,y,12-3*y/40+0.20,y>39?0.5:0.28);
    }
    stoneBand(scene,40.4,12.15,0.24);

    // Recessed-looking shuttered niches on the exterior (not wall openings).
    for(let i=0;i<5;i++){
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
    let radius=8, low=40.65, high=47.25;
    for(let i=0;i<8;i++){
        let a=i*TWO_PI/8,b=(i+1)*TWO_PI/8;
        let x1=radius*cos(a),z1=radius*sin(a),x2=radius*cos(b),z2=radius*sin(b);
        let width=dist(x1,z1,x2,z2),cx=(x1+x2)/2,cz=(z1+z2)/2;
        let pane=storyPart(scene,'a-entity',{
            position:{x:cx,y:(low+high)/2,z:cz},
            rotation:{x:0,y:degrees(atan2(z1-z2,x2-x1)),z:0}
        });
        for(let dy of [-3.15,0,3.15]){
            architecturePart(pane,'a-box',{position:{x:0,y:dy,z:0},width,height:0.13,depth:0.17},'steel',4,1);
        }
        architecturePart(pane,'a-box',{position:'0 0 0',width:0.12,height:6.4,depth:0.17},'steel',1,4);
        // One open bay faces the site where the keeper fell.
        if(i===0) continue;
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

    // Apply the weathered siding material to the existing dock planks.
    for(let entity of scene.querySelectorAll('a-box')){
        let pos=entity.getAttribute('position');
        if(dock && pos && Math.abs(pos.x-dock.x)<0.1 && pos.z>=dock.start && pos.z<=dock.end && Math.abs(Number(entity.getAttribute('width'))-dock.width)<0.1){
            applyArchitectureMaterial(entity,'siding',2,0.4);
        }
    }
    // Keep the main stair access clear.
    architecturePart(scene,'a-box',{position:'5 0.5 -2',width:1.2,height:1,depth:0.9},'siding');
}


// Two straight flights per storey, connected by a broad U-turn landing.
// The stairwell has identical openings on every level, with no ceiling across the flights.
let towerSurfaces = [];
let lockedDoorCollider;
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
function invisibleSolidBox(x,y,z,width,height,depth,rotationY=0) {
    let box=new AFrameP5.Box({x,y,z,width,height,depth,rotationY,
        red:255,green:255,blue:255,opacity:0,transparent:true,solid:true});
    world.add(box);
    // Keep the object present in the collision system, but do not render its material.
    box.tag.setAttribute('material','opacity',0);
    box.tag.setAttribute('material','transparent',true);
    box.tag.setAttribute('material','depthWrite',false);
    return box;
}

function registerTowerRail(x1,z1,y1,x2,z2,y2) {
    let length=Math.hypot(x2-x1,z2-z1);
    let count=Math.max(1,Math.ceil(length/0.55));
    let angle=degrees(Math.atan2(z1-z2,x2-x1));
    for(let i=0;i<count;i++){
        let t=(i+0.5)/count;
        let x=lerp(x1,x2,t),z=lerp(z1,z2,t),y=lerp(y1,y2,t);
        invisibleSolidBox(x,y+0.64,z,length/count+0.06,1.28+Math.abs(y2-y1)/count,0.18,angle);
    }
}

function buildTowerWallColliders() {
    // Narrow tangent boxes follow the taper of the visible tower.
    // The bottom ring leaves the exact entrance gap open.
    let n=96, step=TWO_PI/n;
    for(let low=0;low<40;low+=4){
        let high=low+4, middle=(low+high)/2;
        let radius=12-3*middle/40;
        let width=2*radius*Math.tan(step/2)+0.12;
        for(let i=0;i<n;i++){
            let angle=(i+0.5)*step;
            if(low===0 && Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<Math.PI/18)continue;
            invisibleSolidBox(radius*Math.sin(angle),middle,radius*Math.cos(angle),width,4.04,0.55,degrees(angle));
        }
    }
    // Fill the locked doorway until the opening animation is complete.
    lockedDoorCollider=invisibleSolidBox(0,1.8,11.85,4.15,3.65,0.55);
    // Continuous balcony guard, independently of the decorative bars.
    let r=11.65;
    for(let i=0;i<64;i++){
        let a=i*TWO_PI/64,b=(i+1)*TWO_PI/64;
        registerTowerRail(r*cos(a),r*sin(a),40.5,r*cos(b),r*sin(b),40.5);
    }
}

function releaseDoorCollider(){
    if(!lockedDoorCollider)return;
    world.remove(lockedDoorCollider);
    lockedDoorCollider=null;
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
        solid:true,red:255,green:255,blue:255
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

    buildTowerWallColliders();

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
    let x=position.x,z=position.z,feet=position.y-1.65;
    let radius=Math.hypot(x,z);
    for(let y of [8,16,24,32,40.5]){
        let r=towerFloorRadius(y);
        let hole=Math.abs(x-stairOffset)<stairwellHalfWidth && z>stairwellBack && z<stairStart;
        if(radius<=r && !hole && y<=feet+0.35)floor=Math.max(floor,y);
    }
    for(let s of towerSurfaces){
        if(Math.abs(x-s.x)<=s.w/2+0.035 && Math.abs(z-s.z)<=s.d/2+0.035 && s.y<=feet+0.35)floor=Math.max(floor,s.y);
    }
    return floor;
}

