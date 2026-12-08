// Vengeful ghost preview using Margot's original 128 x 128 sprite sheet.
// Each cell is 32 x 32. Rows are treated as independent animation sequences.
let ghosts=[];
let ghostSheet=null;

class VengefulGhost {
    constructor(scene,x,floor,z,row=0){
        this.x=x;
        this.floor=floor;
        this.z=z;
        this.row=row;
        this.phase=ghosts.length*1.7;
        this.frame=-1;
        this.encountered=false;
        this.root=storyPart(scene,'a-entity',{position:{x,y:floor+1.65,z}});
        // A flat, self-lit sprite preserves the original pixel-art colors in darkness.
        const T=AFRAME.THREE;
        this.texture=ghostSheet.clone();
        this.texture.repeat.set(0.25,0.25);
        this.texture.offset.set(0,0.75-row*0.25);
        this.texture.needsUpdate=true;
        this.material=new T.MeshBasicMaterial({
            map:this.texture,transparent:true,alphaTest:0.12,depthWrite:false,
            side:T.DoubleSide,color:0xb5ffed
        });
        this.sprite=new T.Mesh(new T.PlaneGeometry(2.7,2.7),this.material);
        this.root.setObject3D('mesh',this.sprite);
        this.root.object3D.visible=false;
        this.target=addStoryTarget(this.root,()=>this.interact(),'Click the ghost',5);
        this.target.enabled=false;
    }

    interact(){
        if(!this.target.enabled)return;
        this.encountered=true;
        storyMessage("A vengeful spirit blocks your path. It does not seem willing to talk.",4500);
        // Later, this is where the shared combat minigame will start.
    }

    update(position,time){
        const distance=Math.hypot(position.x-this.x,position.z-this.z);
        const sameFloor=Math.abs(position.y-(this.floor+1.65))<2.4;
        const visible=doorUnlocked && sameFloor && distance<15;
        this.root.object3D.visible=visible;
        this.target.enabled=visible;
        if(!visible)return false;
        let t=time+this.phase;
        // Upright billboard: rotate horizontally, not vertically.
        this.root.object3D.rotation.y=Math.atan2(position.x-this.x,position.z-this.z);
        this.root.object3D.position.y=this.floor+1.65+Math.sin(t*1.6)*0.15;
        let frame=Math.floor(t*5)%4;
        if(frame!==this.frame){
            this.texture.offset.set(frame*0.25,0.75-this.row*0.25);
            this.frame=frame;
        }
        this.material.opacity=0.86+Math.sin(t*2.1)*0.09;
        return distance<4.5;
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
    // Ground-floor preview is deliberately easy to reach after unlocking the door.
    // Two further previews occupy open space away from the side staircase.
    ghosts.push(new VengefulGhost(scene,3.8,0,0.8,0));
    ghosts.push(new VengefulGhost(scene,3,16,-2,1));
    ghosts.push(new VengefulGhost(scene,3,32,-2,2));
}

function updateGhosts(position){
    let near=false;
    const time=millis()/1000;
    for(let ghost of ghosts){
        if(ghost.update(position,time))near=true;
    }
    if(near)document.getElementById('storyPrompt').textContent='Click the vengeful ghost';
}
