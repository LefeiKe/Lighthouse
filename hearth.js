// Textured hearth and chopping props. All fire animation uses one tiny reusable canvas.
function hearthStone(root,x,y,z,w,h,d,tint='#8b8174',rotation=0){
    return storyPart(root,'a-box',{position:{x,y,z},width:w,height:h,depth:d,
        rotation:{x:0,y:0,z:rotation},material:{shader:'standard',src:'#stoneWall',
            normalMap:'#stoneNormal',roughnessMap:'#stoneRoughness',normalScale:{x:.6,y:.6},
            roughness:1,color:tint}});
}

function hearthLog(parent,x,y,z,radius,length,rotation='0 0 90',charred=false){
    const root=storyPart(parent,'a-entity',{position:{x,y,z},rotation});
    storyPart(root,'a-cylinder',{radius,height:length,'segments-radial':14,
        material:{shader:'standard',src:'#sidingWood',normalMap:'#sidingNormal',
            color:charred?'#392820':'#87613e',roughness:1}});
    for(const side of [-1,1]){
        const end=storyPart(root,'a-circle',{radius:radius*.99,position:{x:0,y:side*(length/2+.002),z:0},
            rotation:{x:-90*side,y:0,z:0},material:{shader:'standard',color:charred?'#604333':'#bf9966',roughness:1,side:'double'}});
        for(const ratio of [.42,.76])storyPart(end,'a-ring',{'radius-inner':radius*(ratio-.035),'radius-outer':radius*ratio,
            position:{x:0,y:0,z:.002},material:{shader:'flat',color:charred?'#3b2920':'#8b6542',side:'double'}});
    }
    return root;
}

function buildChoppingStation(scene,floor){
    const root=friendlyRoot(scene,1.05,floor,-4.5);
    const fallback=storyPart(root,'a-cylinder',{position:'0 .39 0',radius:.29,height:.78,
        material:{src:'#sidingWood',color:'#82664b',roughness:1}});
    const model=storyPart(root,'a-entity',{scale:'1.42 1.42 1.42'});
    model.addEventListener('model-loaded',()=>fallback.setAttribute('visible',false),{once:true});
    model.addEventListener('model-error',()=>model.setAttribute('visible',false),{once:true});
    model.setAttribute('gltf-model','url(models/TreeStump024_lite.glb)');
    // The scanned stump's high point is .77 m after scaling.
    const workLog=hearthLog(root,-.025,.89,.015,.115,.26,'0 0 0');
    workLog.setAttribute('visible',false);
    const axe=storyPart(root,'a-entity',{position:'.33 .36 .13',rotation:'0 0 -22'});
    const handle=storyPart(axe,'a-cylinder',{position:'0 0 0',radius:.021,height:.74});
    applyArchitectureMaterial(handle,'siding');
    const blade=storyPart(axe,'a-box',{position:'-.072 .32 0',width:.22,height:.15,depth:.046});
    applyArchitectureMaterial(blade,'steel');
    // A few wood chips around the work area communicate its purpose.
    for(let i=0;i<8;i++){
        storyPart(root,'a-box',{position:{x:Math.cos(i*2.4)*(.37+i%3*.06),y:.025,z:Math.sin(i*2.4)*(.37+i%3*.06)},
            rotation:{x:0,y:i*43,z:0},width:.065+i%3*.018,height:.033,depth:.035,
            material:{color:'#9f784d',roughness:1}});
    }
    return {root,workLog};
}

function buildKeeperHearth(scene,floor){
    const root=friendlyRoot(scene,.2,floor,-9.8);
    // Raised stone apron, three-sided firebox, arch voussoirs and a broad mantel.
    hearthStone(root,0,.11,.13,2.65,.22,1.46,'#77736b');
    hearthStone(root,0,.82,-.56,2.30,1.33,.23,'#3e3b36');
    for(const side of [-1,1]){
        for(let row=0;row<3;row++)
            hearthStone(root,side*.98,.40+row*.33,-.11,.48,.31,.94,row%2?'#8b8170':'#766d61');
        hearthStone(root,side*.70,.65,-.27,.13,.95,.68,'#49413a');
    }
    // Dark arch backing fills the wall above the opening without blocking the fire.
    hearthStone(root,0,1.62,-.56,2.25,.64,.25,'#554a40');
    for(let i=0;i<9;i++){
        const a=(i+.5)*Math.PI/9;
        hearthStone(root,.87*Math.cos(a),1.10+.87*Math.sin(a),.01,.30,.36,.65,
            i%2?'#968b7a':'#81796c',a*180/Math.PI-90);
    }
    hearthStone(root,0,2.08,-.10,2.63,.22,1.14,'#958977');
    hearthStone(root,0,2.66,-.46,1.65,.94,.61,'#756b5e');
    hearthStone(root,0,3.20,-.46,1.82,.16,.72,'#766f65');
    // Iron grate and black ash bed rest in the recessed hearth.
    storyPart(root,'a-box',{position:'0 .25 -.05',width:1.34,height:.12,depth:.77,
        material:{color:'#201c19',roughness:1}});
    for(let i=0;i<7;i++){
        const bar=storyPart(root,'a-box',{position:{x:(i-3)*.17,y:.35,z:-.07},width:.032,height:.045,depth:.66});
        applyArchitectureMaterial(bar,'rust');
    }
    for(const side of [-1,1]){
        const bar=storyPart(root,'a-box',{position:{x:0,y:.35,z:side*.3-.07},width:1.12,height:.045,depth:.035});
        applyArchitectureMaterial(bar,'rust');
    }
    const logs=friendlyRoot(root,0,.39,-.06);
    hearthLog(logs,-.22,.06,0,.115,.75,'0 18 90',true);
    hearthLog(logs,.21,.15,.05,.10,.66,'20 -24 90',true);
    hearthLog(logs,0,.15,-.12,.09,.61,'-15 10 75',true);
    logs.setAttribute('visible',false);
    const flame=makeHearthFlame(root);
    // Simple collision footprints keep the player from walking through the masonry.
    furnitureColliders.push({x:.2,y:floor,z:-9.8,angle:0,w:1.29,d:.66,h:3.28},
        {x:1.05,y:floor,z:-4.5,angle:0,w:.36,d:.36,h:.78});
    return {root,logs,flame,lit:false};
}

function makeHearthFlame(root){
    const T=AFRAME.THREE,canvas=document.createElement('canvas');
    canvas.width=160;canvas.height=192;
    const context=canvas.getContext('2d');
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    const group=new T.Group();
    const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,
        depthWrite:false,blending:T.AdditiveBlending}));
    sprite.position.set(0,.88,.12);sprite.scale.set(1.48,1.30,1);
    group.add(sprite);
    const holder=friendlyRoot(root,0,0,0);
    holder.setObject3D('fireSprites',group);
    const light=storyPart(holder,'a-light',{position:'0 .78 .63',type:'point',
        color:'#ffad58',intensity:4.8,distance:8,decay:1.45});
    holder.setAttribute('visible',false);
    // Explicitly zero intensity: invisible parent does not always suppress light
    // consistently in older renderers.
    light.setAttribute('light','intensity',0);
    return {holder,light,canvas,context,texture,last:-Infinity};
}

function paintHearthFire(fire,time){
    const ctx=fire.context,w=fire.canvas.width,h=fire.canvas.height;
    ctx.clearRect(0,0,w,h);
    // A soft halo behind several sweeping tongues; no opaque cone geometry.
    const glow=ctx.createRadialGradient(w/2,h*.76,4,w/2,h*.68,w*.48);
    glow.addColorStop(0,'rgba(255,112,26,.38)');glow.addColorStop(1,'rgba(255,75,8,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<8;i++){
        const center=34+i*13+Math.sin(time*3.5+i*1.7)*7;
        const bottom=h-13+Math.sin(i*3)*3;
        const length=65+43*Math.sin(i*Math.PI/7)+28*Math.sin(time*4.3+i*2.1);
        const tip=bottom-length,lean=Math.sin(time*5.8+i)*19,wide=13+5*Math.cos(i*2);
        const gradient=ctx.createLinearGradient(0,tip,0,bottom);
        gradient.addColorStop(0,'rgba(226,55,4,0)');
        gradient.addColorStop(.27,'rgba(255,101,16,.53)');
        gradient.addColorStop(.69,'rgba(255,157,35,.78)');
        gradient.addColorStop(1,'rgba(255,233,150,.91)');
        ctx.fillStyle=gradient;
        ctx.beginPath();ctx.moveTo(center-wide,bottom);
        ctx.bezierCurveTo(center-wide*1.4,tip+length*.58,center+lean-wide,tip+length*.3,center+lean,tip);
        ctx.bezierCurveTo(center+lean+wide*.4,tip+length*.48,center+wide*1.7,tip+length*.7,center+wide,bottom);
        ctx.closePath();ctx.fill();
    }
    for(let i=0;i<14;i++){
        const phase=(time*(.30+i%3*.055)+i*.137)%1;
        const x=w/2+Math.sin(i*7+phase*3)*(17+phase*30);
        const y=h-18-phase*142;
        ctx.fillStyle='rgba(255,177,63,'+((1-phase)*.85)+')';
        ctx.beginPath();ctx.arc(x,y,1.5*(1-phase)+.35,0,Math.PI*2);ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';
    fire.texture.needsUpdate=true;
}

function lightKeeperHearth(hearth){
    hearth.lit=true;
    hearth.logs.setAttribute('visible',true);
    hearth.flame.holder.setAttribute('visible',true);
    hearth.flame.light.setAttribute('light','intensity',4.8);
    paintHearthFire(hearth.flame,millis()/1000);
}
function updateKeeperHearth(hearth,now){
    const fire=hearth.flame;
    if(!hearth.lit || now-fire.last<50)return;
    fire.last=now;
    const time=now/1000;
    paintHearthFire(fire,time);
    // Flickering light illuminates the actual surrounding textures.
    const intensity=4.8+.64*Math.sin(time*9.2)+.38*Math.sin(time*17.5);
    const light=fire.light.getObject3D('light');
    if(light)light.intensity=intensity;
}
