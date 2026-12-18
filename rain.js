// Small, world-aligned rain volume that follows the player instead of filling the island.
const rainCount=720;
const rainRadius=7;
const rainHeight=8;
let coastalRain=null;

function rainWrap(value,min,max){
    const span=max-min;
    return ((value-min)%span+span)%span+min;
}

function rainNewDrop(random=Math.random){
    return {x:(random()*2-1)*rainRadius,y:random()*rainHeight,
        z:(random()*2-1)*rainRadius,speed:9+random()*5,length:.42+random()*.30};
}

function rainStepDrop(drop,dt,dx,dy,dz,random=Math.random){
    drop.x=rainWrap(drop.x-dx+.85*dt,-rainRadius,rainRadius);
    drop.z=rainWrap(drop.z-dz+.25*dt,-rainRadius,rainRadius);
    drop.y-=dy+drop.speed*dt;
    if(drop.y<0){
        // Recycle at the top, at a fresh point, rather than creating a new mesh.
        drop.y=rainHeight+drop.y;
        drop.x=(random()*2-1)*rainRadius;
        drop.z=(random()*2-1)*rainRadius;
    }
    drop.y=rainWrap(drop.y,0,rainHeight);
}

function rainOutdoors(position,inside){
    return !inside && position.y<7;
}

function setupRain(){
    if(coastalRain)return;
    const T=AFRAME.THREE;
    const scene=document.getElementById('VRScene');
    const positions=new Float32Array(rainCount*6);
    const geometry=new T.BufferGeometry();
    const attribute=new T.BufferAttribute(positions,3);
    attribute.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',attribute);
    const material=new T.LineBasicMaterial({
        color:0xa1b6c8,transparent:true,opacity:.48,depthWrite:false
    });
    // All droplets are batched in ONE draw call, not hundreds of A-Frame entities.
    const mesh=new T.LineSegments(geometry,material);
    mesh.frustumCulled=false;
    mesh.visible=false;
    scene.object3D.add(mesh);
    coastalRain={mesh,attribute,positions,drops:Array.from({length:rainCount},()=>rainNewDrop()),last:null};
}

function updateRain(position){
    if(!coastalRain)return;
    const rain=coastalRain;
    const peaceful=typeof finalBossIsPeaceful==='function' && finalBossIsPeaceful();
    const storm=peaceful?1-(typeof peacefulDawnAmount==='function'?peacefulDawnAmount():1):1;
    const outdoor=rainOutdoors(position,playerInside) && storm>.01;
    rain.mesh.material.opacity=.48*storm;
    rain.mesh.visible=outdoor;
    if(!outdoor){rain.last=null;return;}
    const floor=position.y-playerEyeHeight-.10;
    const current={x:position.x,y:floor,z:position.z};
    let dx=0,dy=0,dz=0;
    if(rain.last){
        dx=current.x-rain.last.x;dy=current.y-rain.last.y;dz=current.z-rain.last.z;
        if(Math.abs(dx)>rainRadius||Math.abs(dy)>rainHeight||Math.abs(dz)>rainRadius){
            rain.drops=Array.from({length:rainCount},()=>rainNewDrop());
            dx=dy=dz=0;
        }
    }
    rain.last=current;
    rain.mesh.position.set(current.x,current.y,current.z);
    const dt=Math.min(.05,Math.max(0,(deltaTime||16)/1000));
    for(let i=0;i<rain.drops.length;i++){
        const drop=rain.drops[i];
        rainStepDrop(drop,dt,dx,dy,dz);
        const j=i*6;
        const worldX=current.x+drop.x,worldZ=current.z+drop.z;
        // Keep drops out of the tower and away from the player's eyes.
        const inTower=worldX*worldX+worldZ*worldZ<12*12;
        const tooClose=drop.x*drop.x+drop.z*drop.z<.65*.65;
        const length=inTower||tooClose||i>=rainCount*storm?0:drop.length;
        rain.positions[j]=drop.x;
        rain.positions[j+1]=drop.y;
        rain.positions[j+2]=drop.z;
        rain.positions[j+3]=drop.x-.85*length/drop.speed;
        rain.positions[j+4]=drop.y+length;
        rain.positions[j+5]=drop.z-.25*length/drop.speed;
    }
    rain.attribute.needsUpdate=true;
}
