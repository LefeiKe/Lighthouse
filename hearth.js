// Textured chopping props and state-controlled cast iron stove.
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

// Load the shared five-log asset once; clone only the chosen individual mesh.
let firewoodTemplate;
function makeFirewoodProp(scene,parent,x,y,z,name,length,upright=false,yaw=0){
    const root=storyPart(parent,'a-entity',{position:{x,y,z},rotation:{x:0,y:yaw,z:0}});
    const fallback=hearthLog(root,0,upright?length/2:.10,0,.10,length,upright?'0 0 0':'90 0 0');
    if(!firewoodTemplate){
        firewoodTemplate=new Promise((resolve,reject)=>{
            const source=storyPart(scene,'a-entity',{visible:false});
            source.addEventListener('model-loaded',()=>resolve(source.getObject3D('mesh')),{once:true});
            source.addEventListener('model-error',reject,{once:true});
            source.setAttribute('gltf-model','url(models/firewood_individual.glb)');
        });
    }
    firewoodTemplate.then(template=>{
        const T=AFRAME.THREE,original=template.getObjectByName(name);
        if(!original)return;
        const log=original.clone(true);
        log.position.set(0,0,0);
        if(upright)log.rotation.x=Math.PI/2;
        log.updateMatrixWorld(true);
        const box=new T.Box3().setFromObject(log),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
        const scale=length/Math.max(size.x,size.y,size.z);
        log.position.set(-center.x,-box.min.y,-center.z);
        const group=new T.Group();
        group.add(log);group.scale.setScalar(scale);
        root.setObject3D('mesh',group);
        fallback.setAttribute('visible',false);
    }).catch(()=>console.warn('Firewood model unavailable; using fallback.'));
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
    const workLog=makeFirewoodProp(scene,root,-.025,.77,.015,'Log_04',.32,true);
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

// The cast iron stove has independently named wood, ember and flame meshes.
function buildKeeperHearth(scene,floor){
    const root=friendlyRoot(scene,.2,floor,-9.8);
    const model=storyPart(root,'a-entity',{scale:'1.45 1.45 1.45',visible:false});
    const state={parts:null,woodReady:false,lit:false};
    const light=storyPart(root,'a-light',{position:'0 .77 .55',type:'point',
        color:'#ffad58',intensity:0,distance:7,decay:1.45});
    // State is shared with the friendly ghost even if its model loads asynchronously.
    const fire={light,last:-Infinity,state};
    model.addEventListener('model-loaded',()=>{
        const mesh=model.getObject3D('mesh');
        state.parts={logs:mesh.getObjectByName('StoveLogs'),
            embers:mesh.getObjectByName('StoveEmbers'),
            outer:mesh.getObjectByName('StoveFlameOuter'),
            inner:mesh.getObjectByName('StoveFlameInner')};
        syncKeeperStove(state);
        // Prevent the translucent smoked glass from hiding the glowing flame.
        const glass=mesh.getObjectByName('StoveGlass');
        if(glass)glass.traverse(object=>{
            if(object.isMesh){
                const mats=Array.isArray(object.material)?object.material:[object.material];
                for(const mat of mats){mat.depthWrite=false;mat.needsUpdate=true;}
                object.renderOrder=3;
            }
        });
        model.setAttribute('visible',true);
    },{once:true});
    model.addEventListener('model-error',()=>console.warn('Could not load cast iron stove.'),{once:true});
    model.setAttribute('gltf-model','url(models/cast-iron-wood-stove-separated.glb)');
    furnitureColliders.push({x:.2,y:floor,z:-9.8,angle:0,w:.725,d:.69,h:3.27},
        {x:1.05,y:floor,z:-4.5,angle:0,w:.36,d:.36,h:.78});
    return {root,model,flame:fire,lit:false,audioPosition:{x:.2,y:floor,z:-9.8}};
}
function syncKeeperStove(state){
    if(!state.parts)return;
    const {logs,embers,outer,inner}=state.parts;
    if(logs)logs.visible=state.woodReady;
    for(const part of [embers,outer,inner])if(part)part.visible=state.lit;
}
function setKeeperHearthLogs(hearth,ready=true){
    hearth.flame.state.woodReady=ready;
    syncKeeperStove(hearth.flame.state);
}
function lightKeeperHearth(hearth){
    hearth.lit=true;
    hearth.flame.state.lit=true;
    setKeeperHearthLogs(hearth,true);
    hearth.flame.light.setAttribute('light','intensity',3.6);
}
function updateKeeperHearth(hearth,now){
    const fire=hearth.flame;
    if(!hearth.lit || now-fire.last<50)return;
    fire.last=now;
    const t=now/1000;
    const {outer,inner}=fire.state.parts||{};
    // The flame meshes originate at local y=0; compensate the scale around y=.4
    // so the bases stay in the logs instead of moving up and down.
    for(const [part,phase] of [[outer,0],[inner,1.7]]){
        if(!part)continue;
        const stretch=1+.07*Math.sin(t*8.1+phase)+.04*Math.sin(t*13.2+phase);
        part.scale.y=stretch;part.position.y=.4*(1-stretch);
    }
    const light=fire.light.getObject3D('light');
    if(light)light.intensity=3.6+.45*Math.sin(t*9.2)+.28*Math.sin(t*17.5);
}
