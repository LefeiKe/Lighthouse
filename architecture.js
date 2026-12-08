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

    // Handrail follows the inner edge of the existing spiral staircase.
    let previous=null;
    for(let i=0;i<162;i+=3){
        let a=i*0.12, y=(i+1)*0.25;
        let r=12-3*(y-0.125)/40-3.05;
        let bottom=[cos(a)*r,y,sin(a)*r], top=[bottom[0],y+1.08,bottom[2]];
        architectureBar(scene,bottom,top,0.045);
        if(previous) architectureBar(scene,previous,top,0.065);
        previous=top;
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
    // Small interior props, kept outside the staircase path.
    for(let [x,z] of [[-2,3],[3,-2]]){
        architecturePart(scene,'a-cylinder',{position:{x,y:0.63,z},radius:0.49,height:1.25},'siding',3,1);
        for(let y of [0.23,1.03]) architecturePart(scene,'a-cylinder',{position:{x,y,z},radius:0.515,height:0.09},'rust',3,1);
    }
    architecturePart(scene,'a-box',{position:'-3 0.5 -2',width:1.2,height:1,depth:0.9},'siding');
}

function towerWalkingSurface(position, floor) {
    // Central landings support the player only once they reach that level.
    let radius=Math.hypot(position.x,position.z), feet=position.y-1.65;
    if(radius<12 && feet>=40.15) return Math.max(floor,40.5);
    for(let y=32;y>=8;y-=8){
        if(radius<12-3*y/40-3 && feet>=y-0.25) return Math.max(floor,y);
    }
    return floor;
}
