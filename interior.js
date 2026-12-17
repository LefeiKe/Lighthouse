// Interior props. Keep the central walking area and the western stairwell clear.
const furnitureModels={
    "keeper_coffee_table":"models/keeper-coffee-table.glb",
    "keeper_armchair":"models/keeper-armchair.glb",
    "binder_notebook_1k": "models/binder_notebook_1k/binder_notebook_1k.gltf",
    "dining_table_2k": "models/dining_table_2k/dining_table_2k.gltf",
    "folding_wooden_stool_2k": "models/folding_wooden_stool_2k/folding_wooden_stool_2k.gltf",
    "metal_jerrycan_1k": "models/metal_jerrycan_1k/metal_jerrycan_1k.gltf",
    "metal_stool_02_1k": "models/metal_stool_02_1k/metal_stool_02_1k.gltf",
    "old_bed": "models/old_bed.glb",
    "steel_frame_shelves_03_1k": "models/steel_frame_shelves_03_1k/steel_frame_shelves_03_1k.gltf",
    "treasure_chest_2k": "models/treasure_chest_2k/treasure_chest_2k.gltf",
    "wine_barrel_01_2k": "models/wine_barrel_01_2k/wine_barrel_01_2k.gltf"
};
const furnitureColliders=[];
const furnitureTemplates=new Map();

function furnitureProp(name,x,y,z,height,angle=0,solid=true){
    const T=AFRAME.THREE;
    const scene=document.getElementById('VRScene');
    const root=storyPart(scene,'a-entity',{position:{x,y,z},rotation:{x:0,y:angle,z:0}});
    if(!furnitureModels[name])return root;
    // Share model loading and textures between repeated props.
    if(!furnitureTemplates.has(name)){
        furnitureTemplates.set(name,new Promise((resolve,reject)=>{
            const source=storyPart(scene,'a-entity',{visible:false});
            source.addEventListener('model-loaded',()=>resolve(source.getObject3D('mesh')),{once:true});
            source.addEventListener('model-error',reject,{once:true});
            source.setAttribute('gltf-model','url('+furnitureModels[name]+')');
        }));
    }
    furnitureTemplates.get(name).then(template=>{
        const mesh=template.clone(true);
        const box=new T.Box3().setFromObject(mesh);
        const size=box.getSize(new T.Vector3());
        if(size.y<=0)return;
        const center=box.getCenter(new T.Vector3());
        const scale=height/size.y;
        const holder=new T.Group();
        holder.add(mesh);
        mesh.position.x-=center.x;
        mesh.position.z-=center.z;
        mesh.position.y-=box.min.y;
        holder.scale.setScalar(scale);
        root.setObject3D('mesh',holder);
        if(solid)furnitureColliders.push({x,y,z,angle:angle*Math.PI/180,w:size.x*scale/2,d:size.z*scale/2,h:height});
    }).catch(()=>console.warn('Could not load furniture:',name));
    return root;
}

function furnitureBlocksMove(from,x,z){
    const feet=from.y-playerEyeHeight;
    for(const p of furnitureColliders){
        if(feet>=p.y+p.h || feet+playerEyeHeight<=p.y)continue;
        const cos=Math.cos(p.angle),sin=Math.sin(p.angle);
        function penetration(px,pz){
            const dx=px-p.x,dz=pz-p.z;
            const lx=dx*cos-dz*sin,lz=dx*sin+dz*cos;
            return Math.min(p.w+0.23-Math.abs(lx),p.d+0.23-Math.abs(lz));
        }
        const next=penetration(x,z),old=penetration(from.x,from.z);
        if(next>0 && next>old+1e-6)return true;
    }
    return false;
}

function buildInterior(){
    const put=furnitureProp;
    // Ground floor: maintenance storage.
    put('steel_frame_shelves_03_1k',7.5,0,-4.5,2.1, -55);
    put('wine_barrel_01_2k',8.2,0,2.5,1.05,20);
    put('wine_barrel_01_2k',8.9,0,0.9,0.95,95);
    put('dining_table_2k',2.2,0,-8,0.9,5);
    put('metal_stool_02_1k',2.3,0,-6.5,0.52,25);
    put('metal_jerrycan_1k',7.3,0,3.7,0.48,35);
    put('metal_jerrycan_1k',6.7,0,3.8,0.45,-20);
    // First floor: abandoned living quarters.
    put('old_bed',6.5,8,-3.8,1.1,90);
    put('treasure_chest_2k',6.4,8,2.5,0.72,-20);
    put('dining_table_2k',2.1,8,-7.8,0.82,0);
    put('folding_wooden_stool_2k',2.2,8,-6.3,0.48,30);
    // Second floor: keeper's study and a small hearth seating area.
    put('keeper_coffee_table',1.55,16,-6.65,.65,0);
    // The chair GLB has an embedded -114 degree yaw, so -66 faces the stove (-Z).
    put('keeper_armchair',.2,16,-6.45,1.15,-66);
    put('dining_table_2k',4.8,16,-5.8,0.86,0);
    put('binder_notebook_1k',4.8,16.87,-5.8,0.065,18,false);
    put('folding_wooden_stool_2k',4.8,16,-4.1,0.48,-12);
    put('steel_frame_shelves_03_1k',7.0,16,1.3,2.0,-90);
    // Third floor: equipment room.
    put('steel_frame_shelves_03_1k',6.8,24,-2.8,2.0,-90);
    put('wine_barrel_01_2k',3.0,24,-7.1,1.0,15);
    put('wine_barrel_01_2k',4.5,24,-6.7,0.95,60);
    put('treasure_chest_2k',6.2,24,2.2,0.75,12);
    // Fourth floor: machinery and fuel storage.
    put('steel_frame_shelves_03_1k',5.9,32,-3.5,2.0,-60);
    put('metal_jerrycan_1k',5.1,32,-5.3,0.53,0);
    put('metal_jerrycan_1k',4.4,32,-5.4,0.48,45);
    put('metal_stool_02_1k',6,32,2.5,0.54,10);
    put('wine_barrel_01_2k',7.1,32,0.7,1.1,90);
    // Leave the lantern room open for the final encounter.
}
