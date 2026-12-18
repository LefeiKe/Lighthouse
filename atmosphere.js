// Coastal weather: one scene fog, a few soft ground-level wisps, and distant sheet lightning.
const coastalFogColor=0x0c141e;
let coastalAtmosphere=null;

function stormLightning(time,flashAt){
    const phase=(time-flashAt)/1.8;
    return phase>=0 && phase<=1 ? Math.pow(Math.sin(Math.PI*phase),2) : 0;
}

function coastalAtmosphereBlend(current,outdoors,dt){
    return current+((outdoors?1:0)-current)*(1-Math.exp(-dt*3));
}

function coastalFogDistances(strength,time){
    const drift=Math.sin(time*.19)*3;
    return {near:(12+drift*.5)/strength,far:(88+drift)/strength};
}

function setupCoastalAtmosphere(){
    if(coastalAtmosphere)return;
    const T=AFRAME.THREE;
    const root=document.getElementById('VRScene').object3D;
    const fog=new T.Fog(coastalFogColor,12,88);
    root.fog=fog;

    // A shared, tiny procedural texture avoids extra downloads. Only eight
    // soft wisps are drawn; they drift above the rock/beach, not in the tower.
    const canvas=document.createElement('canvas');
    canvas.width=128;canvas.height=64;
    const ctx=canvas.getContext('2d');
    ctx.save();ctx.translate(64,32);ctx.scale(1,.5);
    const gradient=ctx.createRadialGradient(0,0,0,0,0,64);
    gradient.addColorStop(0,'rgba(255,255,255,0.85)');
    gradient.addColorStop(.45,'rgba(255,255,255,0.45)');
    gradient.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gradient;ctx.fillRect(-64,-64,128,128);ctx.restore();
    const texture=new T.CanvasTexture(canvas);
    const group=new T.Group();
    const wisps=[];
    for(let i=0;i<8;i++){
        const material=new T.SpriteMaterial({map:texture,color:0x657889,transparent:true,
            opacity:0,depthWrite:false,fog:true});
        const sprite=new T.Sprite(material);
        const angle=i*Math.PI/4+.3;
        const radius=25+(i%3)*4;
        sprite.scale.set(13+(i%3)*3,2.1+(i%2)*.7,1);
        group.add(sprite);
        wisps.push({sprite,angle,radius});
    }
    root.add(group);
    coastalAtmosphere={root,fog,group,wisps,strength:1,last:null,flashAt:null,lightning:0};
    if(T.Color){
        coastalAtmosphere.skyBase=new T.Color(0x131c28);
        coastalAtmosphere.skyFlash=new T.Color(0x4b6177);
    }
}

function updateCoastalAtmosphere(position,time=millis()/1000){
    if(!coastalAtmosphere)return 0;
    const state=coastalAtmosphere;
    const peaceful=typeof finalBossIsPeaceful==='function' && finalBossIsPeaceful();
    const dawn=peaceful?(typeof peacefulDawnAmount==='function'?peacefulDawnAmount():1):0;
    const outdoors=!playerInside && position.y<7;
    const dt=state.last===null?.016:Math.max(0,Math.min(.1,time-state.last));
    state.last=time;
    state.strength=peaceful?(outdoors?1-dawn:0):coastalAtmosphereBlend(state.strength,outdoors,dt);
    if(state.strength>.02){
        const d=coastalFogDistances(state.strength,time);
        state.fog.near=d.near;state.fog.far=d.far;
        state.root.fog=state.fog;
    }else if(state.root.fog===state.fog)state.root.fog=null;
    state.group.visible=state.strength>.02;
    for(const {sprite,angle,radius} of state.wisps){
        const a=angle+Math.sin(time*.08+angle)*.10;
        const x=Math.cos(a)*radius,z=Math.sin(a)*radius;
        sprite.position.set(x,groundHeight(x,z)+.65+Math.sin(time*.3+angle)*.20,z);
        const distance=Math.hypot(position.x-x,position.z-z);
        // Fade near the viewer to avoid milky sprites crossing the camera.
        const near=Math.max(0,Math.min(1,(distance-3)/6));
        sprite.material.opacity=.115*state.strength*near;
    }
    if(!outdoors || peaceful){
        state.flashAt=null;state.lightning=0;
    }else{
        if(state.flashAt===null || time>state.flashAt+1.8)
            state.flashAt=time+15+Math.random()*24;
        state.lightning=stormLightning(time,state.flashAt);
    }
    const sky=document.getElementById('gameSky')?.getObject3D?.('mesh');
    if(peaceful && sky?.material?.color){
        sky.material.color.set(coastalColorBlend(0x131c28,0xffffff,dawn));
    }else if(state.skyBase && sky?.material?.color){
        sky.material.color.copy(state.skyBase).lerp(state.skyFlash,state.lightning*.48);
    }
    return state.lightning;
}

// Keep the indoor lantern behavior; outdoor wind produces slightly deeper,
// irregular fluctuations without ever turning the light off.
function coastalLanternFlicker(time,interior,noiseFn){
    const calm=.92+noiseFn(time*4)*.16;
    const wind=.84+noiseFn(time*5.2)*.23-Math.pow(1-noiseFn(time*.75+11),3)*.15;
    return wind+(calm-wind)*interior;
}

// Blend sRGB sky and light tints without mutating their original textures.
function coastalColorBlend(from,to,t){
    let result=0;
    for(const shift of [16,8,0]){
        const a=(from>>shift)&255,b=(to>>shift)&255;
        result|=Math.round(a+(b-a)*t)<<shift;
    }
    return result;
}
