// Vengeful ghost preview using Margot's original 128 x 128 sprite sheet.
// Each cell is 32 x 32. Rows are treated as independent animation sequences.
let ghosts=[];
let ghostSheet=null;
// Development-only bypass, off by default unless explicitly requested.
let developerMode=new URLSearchParams(window.location.search).get('dev')==='1';

function setDeveloperMode(enabled){
    developerMode=Boolean(enabled);
    document.getElementById('developerModeHUD').hidden=!developerMode;
    storyInstruction(developerMode?'Developer mode: staircase barriers disabled.':'Developer mode off: staircase barriers restored.',2200);
}
let guardianLevel=0;
let guardian=null;
let guardianDepartureDialogue=null;
const guardianFloorCount=4;
const guardianGateZ=stairEnd+0.65;
const guardianLandingZ=stairEnd-landingDepth/2;
function guardianLandingHeight(level){return level*8+(level===4?4.25:4);}
const guardianFadeSeconds=1.6;

// Only upward progress through the active staircase is blocked.
function guardianBlocksMove(from,x,z,support,inside){
    if(developerMode || !inside || guardianLevel>=guardianFloorCount)return false;
    const base=guardianLevel*8;
    const landing=guardianLandingHeight(guardianLevel);
    const feet=from.y-playerEyeHeight;
    if(feet<base-0.65 || feet>landing+0.55)return false;
    // Block the last few steps of the ascending flight, including sideways approaches.
    const inFlight=Math.abs(x-stairLeft)<=stairWidth/2+0.15;
    const atGate=z<guardianGateZ && z>=stairwellBack-0.1;
    const approaching=z<from.z-1e-6 || Math.abs(x-stairLeft)<Math.abs(from.x-stairLeft)-1e-6;
    return inFlight && atGate && approaching && support>=landing-0.65 && support<=landing+0.55;
}

// Call this only when the current floor's actual minigame reports a win.
function completeFloorMinigame(level){
    if(!guardian || level!==guardianLevel || guardian.departure!==null || guardianLevel>=guardianFloorCount)return false;
    guardian.departure=millis()/1000;
    guardian.departureOpacity=guardian.material.opacity;
    // The spirit's last words are heard as it retreats, not as a player thought.
    if(level<guardianDepartureLines.length)guardianDepartureDialogue=guardianDepartureLines[level];
    return true;
}

// Shared by hostile sprites and friendly ghost models. Use exactly the same
// lantern distance falloff and viewing cone, with temporal smoothing.
function ghostLanternExposure(scene,root,state,centerHeight=0){
    const camera=scene.camera;
    if(!camera || !lanternGlow || !lanternGlow.object3D)return 0;
    root.object3D.getWorldPosition(state.ghostPosition);
    state.ghostPosition.y+=centerHeight;
    camera.getWorldPosition(state.cameraPosition);
    camera.getWorldDirection(state.forward);
    lanternGlow.object3D.getWorldPosition(state.lightPosition);
    const facing=state.toGhost.copy(state.ghostPosition).sub(state.cameraPosition).normalize().dot(state.forward);
    const distance=state.ghostPosition.distanceTo(state.lightPosition);
    const light=lanternGlow.getAttribute('light');
    const range=light.distance || lanternRange;
    const falloff=Math.max(0,1-Math.pow(distance/range,2));
    const edge=Math.max(0,Math.min(1,(facing-.25)/.65));
    return falloff*edge*edge*(3-2*edge)*Math.min(1,light.intensity/lanternIntensity);
}

function createGhostReveal(){
    const T=AFRAME.THREE;
    return {
        reveal:0,lastTime:null,arrival:null,materials:new WeakMap(),
        ghostPosition:new T.Vector3(),cameraPosition:new T.Vector3(),forward:new T.Vector3(),
        lightPosition:new T.Vector3(),toGhost:new T.Vector3(),
        darkColor:new T.Color(0x283b36),lightColor:new T.Color(0xd9e4cf),tint:new T.Color()
    };
}

// Mesh materials retain their original colors and relative opacity while
// their visibility is modulated by the lantern, including multi-part ghosts.
function updateGhostReveal(root,state,scene,time,visible,centerHeight=0,minimumReveal=0){
    root.object3D.visible=visible;
    if(!visible){
        state.reveal=0;state.lastTime=null;state.arrival=null;
        return 0;
    }
    if(state.arrival===null)state.arrival=time;
    const illumination=ghostLanternExposure(scene,root,state,centerHeight);
    const dt=state.lastTime===null?.016:Math.min(.1,Math.max(0,time-state.lastTime));
    state.lastTime=time;
    state.reveal+=(illumination-state.reveal)*(1-Math.exp(-dt*(illumination>state.reveal?5:2.8)));
    const fade=Math.min(1,(time-state.arrival)/1.2);
    // Orville is the required final interaction: retain a faint readable
    // silhouette in the dark while still allowing the lantern to brighten him.
    const reveal=Math.max(minimumReveal,state.reveal);
    const opacity=fade*(.035+reveal*.80);
    state.tint.copy(state.darkColor).lerp(state.lightColor,reveal);
    root.object3D.traverse(mesh=>{
        if(!mesh.isMesh || !mesh.material)return;
        let record=state.materials.get(mesh);
        if(!record || record.material!==mesh.material){
            // Isolate the NPC material from identical materials on other scene props.
            const material=Array.isArray(mesh.material)?mesh.material.map(m=>m.clone()):mesh.material.clone();
            mesh.material=material;
            const layers=(Array.isArray(material)?material:[material]).map(m=>({
                material:m,color:m.color?.clone(),opacity:m.opacity
            }));
            record={material,layers};
            state.materials.set(mesh,record);
        }
        for(const layer of record.layers){
            const m=layer.material;
            if(!m.transparent){m.transparent=true;m.needsUpdate=true;}
            m.depthWrite=false;
            m.opacity=layer.opacity*opacity;
            if(layer.color && m.color)m.color.copy(layer.color).multiply(state.tint);
        }
    });
    return opacity;
}

class VengefulGhost {
    constructor(scene,x,floor,z,row=0){
        this.x=x;
        this.floor=floor;
        this.z=z;
        this.row=row;
        this.phase=ghosts.length*1.7;
        this.frame=-1;
        this.encountered=false;
        this.departure=null;
        this.departureOpacity=0;
        this.arrival=null;
        this.finished=false;
        this.reveal=0;
        this.lastTime=null;
        this.scene=scene;
        const T=AFRAME.THREE;
        this.darkColor=new T.Color(0x283b36);
        this.lightColor=new T.Color(0xd9e4cf);
        this.lightPosition=new T.Vector3();
        this.cameraPosition=new T.Vector3();
        this.forward=new T.Vector3();
        this.toGhost=new T.Vector3();
        this.ghostPosition=new T.Vector3();
        this.root=storyPart(scene,'a-entity',{position:{x,y:floor+1.65,z}});
        // Modulate the sprite with the handheld lantern rather than constant brightness.
        this.texture=ghostSheet.clone();
        this.texture.repeat.set(0.25,0.25);
        this.texture.offset.set(0,0.75-row*0.25);
        this.texture.needsUpdate=true;
        this.material=new T.MeshBasicMaterial({
            map:this.texture,transparent:true,alphaTest:0.003,depthWrite:false,
            side:T.DoubleSide,color:0x283b36,opacity:0.035
        });
        this.sprite=new T.Mesh(new T.PlaneGeometry(2.7,2.7),this.material);
        this.root.setObject3D('mesh',this.sprite);
        this.root.object3D.visible=false;
    }

    update(position,time){
        if(this.finished)return false;
        if(this.departure!==null){
            let t=Math.min(1,(time-this.departure)/guardianFadeSeconds);
            let ease=t*t*(3-2*t);
            this.root.object3D.visible=true;
            this.root.object3D.rotation.y=Math.atan2(position.x-this.x,position.z-this.z);
            this.root.object3D.position.y=this.floor+1.65+ease*0.65;
            this.material.opacity=this.departureOpacity*(1-ease);
            if(t>=1){
                this.root.object3D.visible=false;
                guardianLevel++;
                this.departure=null;
                this.reveal=0;
                this.lastTime=null;
                this.arrival=null;
                if(guardianLevel>=guardianFloorCount){this.finished=true;return false;}
                this.floor=guardianLandingHeight(guardianLevel);
                this.root.object3D.position.set(this.x,this.floor+1.65,this.z);
            }
            return false;
        }
        const distance=Math.hypot(position.x-this.x,position.z-this.z);
        const relativeHeight=position.y-playerEyeHeight-guardianLevel*8;
        const sameFloor=relativeHeight>=-0.7 && relativeHeight<=5.2;
        const visible=doorUnlocked && sameFloor && distance<15;
        this.root.object3D.visible=visible;
        if(!visible){
            this.reveal=0;
            this.lastTime=null;
            this.arrival=null;
            return false;
        }
        if(this.arrival===null)this.arrival=time;
        let t=time+this.phase;
        // Upright billboard: rotate horizontally, not vertically.
        this.root.object3D.rotation.y=Math.atan2(position.x-this.x,position.z-this.z);
        this.root.object3D.position.y=this.floor+1.65+Math.sin(t*1.6)*0.15;
        let frame=Math.floor(t*5)%4;
        if(frame!==this.frame){
            this.texture.offset.set(frame*0.25,0.75-this.row*0.25);
            this.frame=frame;
        }
        const illumination=ghostLanternExposure(this.scene,this.root,this);
        const dt=this.lastTime===null?0.016:Math.min(0.1,Math.max(0,time-this.lastTime));
        this.lastTime=time;
        this.reveal+=(illumination-this.reveal)*(1-Math.exp(-dt*(illumination>this.reveal?5:2.8)));
        this.material.color.copy(this.darkColor).lerp(this.lightColor,this.reveal);
        const arrivalFade=Math.min(1,(time-this.arrival)/1.2);
        this.material.opacity=arrivalFade*(0.035+this.reveal*(0.76+Math.sin(t*2.1)*0.035));
        return distance<3.2 && Math.abs(position.y-(this.floor+1.65))<2.5;
    }
}

function setupGhosts(){
    const scene=document.getElementById('VRScene');
    const image=document.getElementById('vengefulGhostSheet');
    if(!image)return;
    const T=AFRAME.THREE;
    ghostSheet=new T.Texture(image);
    ghostSheet.magFilter=T.NearestFilter;
    ghostSheet.minFilter=T.NearestFilter;
    ghostSheet.generateMipmaps=false;
    ghostSheet.colorSpace=T.SRGBColorSpace;
    ghostSheet.needsUpdate=true;
    // Stand on the turning landing, directly ahead of the ascending flight.
    guardian=new VengefulGhost(scene,stairLeft,guardianLandingHeight(0),guardianLandingZ,0);
    ghosts.push(guardian);
    document.getElementById('developerModeHUD').hidden=!developerMode;
    window.addEventListener('keydown',event=>{
        if(event.code!=='KeyG' || !event.shiftKey || event.repeat || event.ctrlKey || event.metaKey || event.altKey)return;
        if(document.querySelector('dialog[open]') || event.target.isContentEditable || ['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
        event.preventDefault();
        setDeveloperMode(!developerMode);
    });
}

function updateGhosts(position){
    if(combatActive()){
        if(guardian)guardian.root.object3D.visible=false;
        return;
    }
    if(guardianDepartureDialogue && !npcDialogueActive() && !guardianTransitionActive()){
        const line=guardianDepartureDialogue;
        if(showNPCDialogue([line]))guardianDepartureDialogue=null;
    }
    let near=false;
    const time=millis()/1000;
    for(let ghost of ghosts){
        if(ghost.update(position,time))near=true;
    }
    if(near && !developerMode && !combatActive()){
        const unfinished=guardianLevel>0 && !friendlyGhostsReady(guardianLevel);
        document.getElementById('storyPrompt').textContent=unfinished?
            guardianFloorObjective(guardianLevel):
            'The vengeful ghost blocks your way.';
        handleGuardianEncounter(position);
    }
}



// Margot's pixel-art sheets use separate cells, not separate image downloads.
// Keep a per-character texture so the scarf and animation can change independently.
const friendlySpriteSheets={
    child:{id:'boyGhostSheet',cols:4,rows:3,width:1.32,height:1.75,frames:[0,1,2,3]},
    hannah:{id:'hannahGhostSheet',cols:3,rows:3,width:2.25,height:2.25,frames:[0,1,2,3],scarf:[4,5,6,7]},
    seal:{id:'sealGhostSheet',cols:4,rows:2,width:1.65,height:1.65,frames:[0,1,2,3]},
    orville:{id:'orvilleGhostSheet',cols:4,rows:1,width:2.45,height:2.45,frames:[0,1,2,3]}
};
function ghostSpriteFrame(sprite,time){
    const {config}=sprite,frames=sprite.withScarf && config.scarf?config.scarf:config.frames;
    const frame=frames[Math.floor(time/200)%frames.length];
    return {x:(frame%config.cols)/config.cols,y:1-(Math.floor(frame/config.cols)+1)/config.rows};
}
function updateGhostSprite(sprite,time){
    if(!sprite?.texture)return;
    const {x,y}=ghostSpriteFrame(sprite,time);
    sprite.texture.offset.set(x,y);
}
function attachGhostSprite(root,kind,withScarf=false,fallback=null){
    const config=friendlySpriteSheets[kind],sprite={config,withScarf,texture:null,mesh:null};
    const image=document.getElementById(config.id);
    function load(){
        if(!image?.naturalWidth || sprite.texture)return;
        const T=AFRAME.THREE,texture=new T.Texture(image);
        texture.magFilter=texture.minFilter=T.NearestFilter;
        texture.generateMipmaps=false;texture.colorSpace=T.SRGBColorSpace;
        texture.repeat.set(1/config.cols,1/config.rows);
        const material=new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.9,
            side:T.DoubleSide,depthWrite:false,alphaTest:.01});
        const mesh=new T.Mesh(new T.PlaneGeometry(config.width,config.height),material);
        mesh.position.y=config.height/2;
        root.setObject3D('friendlySprite',mesh);
        sprite.texture=texture;sprite.mesh=mesh;
        updateGhostSprite(sprite,millis());texture.needsUpdate=true;
        if(fallback)fallback.setAttribute('visible',false);
    }
    if(image?.complete)load();
    else image?.addEventListener('load',load,{once:true});
    return sprite;
}
