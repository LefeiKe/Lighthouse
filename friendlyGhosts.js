// Three friendly ghosts: explore, collect, remember. All objects are in the tower.
const friendlyGhosts = [];
let friendlyAudio = null;
const friendlyEyeHeight = 1.65;
const friendlyBellColors = ['#a98247','#a5a083','#b38a52','#897c64','#bd9b65'];
const friendlyBellNotes = [294,370,440,494,554];
let bellSurfaceTextures=null;

function friendlyMaterial(color, opacity = 1) {
    return {shader: 'flat', color, transparent: opacity < 1, opacity,
        depthWrite: opacity === 1, side: 'double'};
}

function friendlyShape(parent, type, x, y, z, attrs, color, opacity = 1) {
    return storyPart(parent, type, {
        ...attrs, position: {x, y, z}, material: friendlyMaterial(color, opacity)
    });
}

function friendlySphere(parent, x, y, z, sx, sy, sz, color, opacity = 1) {
    return friendlyShape(parent, 'a-sphere', x, y, z, {
        radius: 1, scale: {x: sx, y: sy, z: sz}, segmentsWidth: 12, segmentsHeight: 8
    }, color, opacity);
}

function friendlyRoot(scene, x, y, z) {
    return storyPart(scene, 'a-entity', {position: {x, y, z}});
}

function friendlyTarget(entity, action, label, range = 3.6) {
    const target = addStoryTarget(entity, action, label, range);
    target.enabled = false;
    return target;
}

function friendlySetTarget(item, enabled) {
    item.root.setAttribute('visible', enabled);
    item.target.enabled = enabled;
}

function friendlyCharacter(scene, level, floor, name, token, x, z) {
    const ghost = {
        level, floor, name, token, x, z, stage: 'idle',
        root: friendlyRoot(scene, x, floor + 0.12, z), sprite: null, revealState:createGhostReveal()
    };
    ghost.root.object3D.visible=false;
    const body = friendlyRoot(ghost.root, 0, 0, 0);
    if (token === 'blanket') {
        // Rounded seal silhouette, with flippers and a small friendly face.
        friendlySphere(body, 0, 0.40, 0, 0.65, 0.43, 0.40, '#abc5ca', 0.72);
        friendlySphere(body, 0, 0.71, 0.24, 0.31, 0.31, 0.30, '#d1dce0', 0.78);
        friendlySphere(body, -0.58, 0.25, 0.15, 0.22, 0.10, 0.33, '#b0c4c7', 0.7);
        friendlySphere(body, 0.58, 0.25, 0.15, 0.22, 0.10, 0.33, '#b0c4c7', 0.7);
        for (const x of [-0.12, 0.12])
            friendlySphere(body, x, 0.77, 0.49, 0.035, 0.045, 0.025, '#1b3036');
        friendlySphere(body, 0, 0.66, 0.52, 0.065, 0.04, 0.025, '#253b3d');
    } else {
        const child = token === 'teddy';
        const headY = child ? 1.25 : 1.7;
        const robeY = child ? 0.57 : 0.78;
        friendlyShape(body, 'a-cone', 0, robeY, 0,
            {height: child ? 1.05 : 1.45, 'radius-bottom': child ? 0.38 : 0.44,
                'radius-top': 0.20}, '#97bdc1', 0.66);
        friendlySphere(body, 0, headY, 0, 0.29, 0.34, 0.25, '#dbe6df', 0.79);
        for (const x of [-0.105, 0.105])
            friendlySphere(body, x, headY + 0.025, 0.23, 0.037, 0.048, 0.023, '#283a43');
        if (!child) {
            // Distinct old keeper: peaked cap and a scarf around his neck.
            friendlyShape(body, 'a-cylinder', 0, headY + 0.28, 0,
                {radius: 0.31, height: 0.13}, '#526b73', 0.82);
            friendlyShape(body, 'a-box', 0, headY + 0.23, 0.23,
                {width: 0.43, height: 0.06, depth: 0.27}, '#526b73', 0.82);
            ghost.scarfModel=friendlyShape(body, 'a-torus', 0, headY - 0.35, 0,
                {radius: 0.21, radiusTubular: 0.08, rotation: '90 0 0'}, '#ba9473', 0.85);
        } else {
            // Use Margot's child sprite if the original sheet is available in the scene.
            const image = document.getElementById('boyGhostSheet');
            const useSprite = () => {
                if (!image || !image.naturalWidth || !image.naturalHeight || ghost.sprite) return;
                const T = AFRAME.THREE;
                const texture = new T.Texture(image);
                texture.magFilter = texture.minFilter = T.NearestFilter;
                texture.generateMipmaps = false;
                texture.colorSpace = T.SRGBColorSpace;
                // Original 180 × 180 image: four columns, three rows; each frame is 45 × 60.
                texture.repeat.set(0.25, 1/3);
                texture.offset.set(0, 2/3);
                texture.needsUpdate = true;
                const material = new T.MeshBasicMaterial({
                    map: texture, transparent: true, opacity: 0.9,
                    side: T.DoubleSide, depthWrite: false, alphaTest: 0.01
                });
                const mesh = new T.Mesh(new T.PlaneGeometry(1.32, 1.75), material);
                mesh.position.y = 0.89;
                ghost.root.setObject3D('friendlySprite', mesh);
                ghost.sprite = texture;
                body.setAttribute('visible', false);
            };
            if (image) {
                if (image.complete) useSprite();
                else image.addEventListener('load', useSprite, {once:true});
            }
        }
    }
    ghost.target = friendlyTarget(ghost.root, () => friendlyTalk(ghost),
        'Speak to ' + name, 4);
    friendlyGhosts.push(ghost);
    return ghost;
}

function friendlyFirewood(scene, ghost) {
    ghost.wood = [];
    ghost.count = 0;
    const positions = [[0.5, -5.7], [4.4, 2.5], [-0.25, 7.1]];
    for (const [index,[x,z]] of positions.entries()) {
        const root = friendlyRoot(scene,x,ghost.floor,z);
        makeFirewoodProp(scene,root,0,0,0,['Log_01','Log_02','Log_05'][index],.68,false,35+index*51);
        const item = {root, target: friendlyTarget(root, () => {
            if (ghost.stage !== 'collect' || millis() >= ghost.deadline) return;
            friendlySetTarget(item, false);
            ghost.count++;
            storyInstruction('Logs collected: ' + ghost.count + '/3', 1500);
            if (ghost.count === 3) {
                ghost.stage = 'chop';
                ghost.choppingBlock.target.enabled = true;
                ghost.choppingBlock.workLog.setAttribute('visible',true);
                storyInstruction('All 3 logs collected. Split them at the chopping block.', 5500);
            }
        }, 'Collect log', 3.2)};
        friendlySetTarget(item, false);
        ghost.wood.push(item);
    }
    // The scanned chopping block and cast iron stove sit between the keeper and the wall.
    const chopping=buildChoppingStation(scene,ghost.floor);
    ghost.choppingBlock={...chopping,target:friendlyTarget(chopping.root,()=>{
        if(ghost.stage!=='chop')return;
        openWoodWorkshop(()=>{
            ghost.stage='light';
            ghost.choppingBlock.target.enabled=false;
            chopping.workLog.setAttribute('visible',false);
            setKeeperHearthLogs(ghost.hearth);
            ghost.hearth.target.enabled=true;
            storyInstruction('The firewood is ready. Kindle the stove.',5500);
        });
    },'Split the logs',3.6)};
    const hearth=buildKeeperHearth(scene,ghost.floor);
    ghost.hearth={...hearth,target:friendlyTarget(hearth.root,()=>{
        if(ghost.stage!=='light')return;
        ghost.stage='return';
        ghost.hearth.target.enabled=false;
        lightKeeperHearth(ghost.hearth);
        storyInstruction('The fire is burning. Return to the old lighthouse keeper.',4500);
    },'Light the fire',3.8)};
}

function friendlyPrepareAudio() {
    try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        if (!friendlyAudio) friendlyAudio = new Audio();
        if (friendlyAudio.state === 'suspended') friendlyAudio.resume().catch(() => {});
    } catch (_) { /* the color and glow are sufficient if sound is unavailable */ }
}

function friendlyRing(index) {
    if (!friendlyAudio || friendlyAudio.state !== 'running') return;
    try {
        const context=friendlyAudio,now=context.currentTime;
        // Several inharmonic partials give the bronze a metallic strike and a resonant tail.
        const partials=[[1,.085,1.1],[2.04,.035,.72],[2.76,.022,.42],[4.12,.014,.24]];
        for(const [ratio,volume,duration] of partials){
            const osc=context.createOscillator(),gain=context.createGain();
            osc.type='sine';osc.frequency.value=friendlyBellNotes[index]*ratio;
            gain.gain.setValueAtTime(.0001,now);
            gain.gain.linearRampToValueAtTime(volume,now+.009);
            gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
            osc.connect(gain);gain.connect(context.destination);
            osc.onended=()=>{osc.disconnect();gain.disconnect();};
            osc.start(now);osc.stop(now+duration+.02);
        }
    } catch (_) {}
}

function bellTextures(){
    if(bellSurfaceTextures)return bellSurfaceTextures;
    const T=AFRAME.THREE;
    function texture(id){
        const image=document.getElementById(id);
        if(!image)return null;
        const map=new T.Texture(image);
        if(image.complete && image.naturalWidth)map.needsUpdate=true;
        else image.addEventListener('load',()=>map.needsUpdate=true,{once:true});
        return map;
    }
    // Reuse the lighthouse's existing corroded-metal normal and roughness maps.
    return bellSurfaceTextures={normal:texture('rustNormal'),roughness:texture('rustRough')};
}

function friendlyBellGlow(bell, active) {
    if (bell.glowing === active) return;
    bell.glowing = active;
    bell.metal.emissiveIntensity=active?.85:0;
    bell.label.setAttribute('text','color',active?'#ffedb3':'#e1d2ae');
    if(active){
        bell.struckAt=millis();
        bell.rack.active=bell.index;
        bell.rack.light.setAttribute('position',{x:bell.x,y:1.52,z:.38});
        bell.rack.light.setAttribute('light','intensity',1.3);
    }else if(bell.rack.active===bell.index){
        bell.rack.active=-1;
        bell.rack.light.setAttribute('light','intensity',0);
    }
}

function friendlyBells(scene, ghost) {
    ghost.bells = [];
    ghost.round = 0;
    ghost.sequence = [];
    ghost.answerIndex = 0;
    ghost.flashUntil = 0;
    ghost.lastFlash = -1;

    // Parallel to the stairwell’s eastern railing, facing the open room.
    const T=AFRAME.THREE,centerX=-.70,centerZ=-.35,spacing=1.08;
    const frame=friendlyRoot(scene,centerX,ghost.floor,centerZ);
    frame.setAttribute('rotation','0 90 0');
    ghost.bellCenter={x:centerX,z:centerZ};
    function beam(x,y,z,w,h,d){
        const part=storyPart(frame,'a-box',{position:{x,y,z},width:w,height:h,depth:d});
        applyArchitectureMaterial(part,'siding');
        return part;
    }
    beam(0,1.96,0,5.25,.20,.23);
    beam(0,.57,0,5.25,.12,.27);
    for(const x of [-2.52,2.52]){
        beam(x,.98,0,.19,1.96,.25);
        beam(x,.09,0,.39,.18,.78);
        const brace=storyPart(frame,'a-box',{position:{x,y:1.79,z:0},width:.25,height:.26,depth:.30});
        applyArchitectureMaterial(brace,'rust');
    }
    const rack={active:-1,light:storyPart(frame,'a-light',{type:'point',color:'#ffd69a',intensity:0,distance:3,decay:1.7})};
    const maps=bellTextures();
    // Closed lathe profile: the outer cast-metal wall rolls into a hollow inner wall.
    const profile=[[.34,0],[.355,.032],[.34,.075],[.285,.14],[.22,.25],[.17,.40],[.13,.50],[.08,.55],[.035,.57],
        [.025,.53],[.064,.515],[.108,.48],[.138,.39],[.19,.24],[.254,.135],[.302,.05],[.315,0],[.34,0]];
    const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32);
    for(let i=0;i<friendlyBellNotes.length;i++){
        const x=(i-(friendlyBellNotes.length-1)/2)*spacing;
        const root=friendlyRoot(scene,centerX,ghost.floor,centerZ-x);
        root.setAttribute('rotation','0 90 0');
        const pivot=friendlyRoot(root,0,1.82,0);
        const shell=friendlyRoot(pivot,0,-.66,0);
        const metal=new T.MeshStandardMaterial({color:friendlyBellColors[i],metalness:.48,roughness:.72,
            normalMap:maps.normal,normalScale:new T.Vector2(.35,.35),roughnessMap:maps.roughness,
            emissive:0xc79442,emissiveIntensity:0});
        shell.setObject3D('mesh',new T.Mesh(geometry,metal));
        // A cast lip and clapper make the bell recognizable from every angle.
        const lip=storyPart(pivot,'a-torus',{position:'0 -.64 0',rotation:'90 0 0',radius:.337,'radius-tubular':.017,
            material:{color:friendlyBellColors[i],metalness:.45,roughness:.6}});
        storyPart(pivot,'a-cylinder',{position:'0 -.44 0',radius:.025,height:.43,material:{color:'#433e32',metalness:.5,roughness:.9}});
        storyPart(pivot,'a-sphere',{position:'0 -.66 0',radius:.065,material:{color:'#6e5b3f',metalness:.55,roughness:.6}});
        storyPart(root,'a-torus',{position:'0 1.86 0',radius:.08,'radius-tubular':.022,material:{color:'#524735',metalness:.55,roughness:.7}});
        const plaque=storyPart(root,'a-box',{position:'0 .57 .155',width:.31,height:.16,depth:.035,
            material:{color:'#40372a',roughness:.83,metalness:.25}});
        const label=storyPart(root,'a-text',{value:String(i+1),color:'#e1d2ae',align:'center',width:1.35,position:'0 .57 .18'});
        const bell={root,pivot,shell,metal,label,rack,x,index:i,glowing:false,struckAt:-Infinity,
            target:friendlyTarget(root,()=>friendlyBellAnswer(ghost,i),'Ring bell '+(i+1),5.6)};
        ghost.bells.push(bell);
    }
    // Keep the rack solid while leaving room to walk around either side.
    furnitureColliders.push({x:centerX,y:ghost.floor,z:centerZ,angle:Math.PI/2,w:2.65,d:.20,h:2.06});
    for(const x of [-2.52,2.52])furnitureColliders.push({x:centerX,y:ghost.floor,z:centerZ-x,angle:Math.PI/2,w:.20,d:.40,h:2.06});
}

function updateBellMotion(ghost,now){
    for(const bell of ghost.bells||[]){
        const t=(now-bell.struckAt)/1000;
        bell.pivot.object3D.rotation.z=t<2?Math.sin(t*12)*Math.exp(-t*2.5)*.18:0;
    }
}

// A sequence can be replayed if an answer is wrong. Only correctly memorized rounds count.
function friendlyStartBellRound(ghost, reuse = false) {
    if (!reuse) {
        ghost.sequence = [];
        for (let i = 0; i < ghost.round + 3; i++) {
            let value = Math.floor(Math.random() * ghost.bells.length);
            if (ghost.sequence[i-1] === value) value = (value + 1) % ghost.bells.length;
            ghost.sequence.push(value);
        }
    }
    ghost.stage = 'watch';
    ghost.sequenceStart = millis() + 1800;
    ghost.answerIndex = 0;
    ghost.lastFlash = -1;
    ghost.watchStep = -1;
    for (const bell of ghost.bells) {
        bell.target.enabled = false;
        friendlyBellGlow(bell, false);
    }
    storyInstruction(reuse ? 'Not quite. Watch the same sequence again.' :
        'Round ' + (ghost.round+1) + '/3. Watch and listen to the bells.', 1500);
}

function friendlyBellAnswer(ghost, i) {
    if (ghost.stage !== 'answer') return;
    friendlyPrepareAudio();
    // Even an incorrect strike is heard and shown before replaying the sequence.
    friendlyRing(i);
    if (ghost.lastFlash >= 0) friendlyBellGlow(ghost.bells[ghost.lastFlash], false);
    ghost.lastFlash = i;
    friendlyBellGlow(ghost.bells[i], true);
    ghost.flashUntil = millis() + 350;
    if(ghost.sequence[ghost.answerIndex]!==i){
        ghost.stage='retry';
        ghost.bellNextAt=millis()+850;
        for(const bell of ghost.bells)bell.target.enabled=false;
        storyInstruction('Not quite. Listen again.',850);
        return;
    }
    ghost.answerIndex++;
    if (ghost.answerIndex < ghost.sequence.length) return;
    ghost.round++;
    ghost.stage='between';
    ghost.bellNextAt=millis()+850;
    for(const bell of ghost.bells)bell.target.enabled=false;
}

function removeKeeperScarf(ghost){
    if(ghost.scarfModel)ghost.scarfModel.setAttribute('visible',false);
}

function friendlyTalk(ghost) {
    if(npcDialogueActive())return;
    if (ghost.stage === 'done') {
        showNPCDialogue(ghost.token==='scarf'?
            [['Old keeper','','Keep it close. The air grows colder upstairs.']]:
            [friendlyFarewells[ghost.token].at(-1)]);
        return;
    }
    if (ghost.stage === 'return') {
        if(ghost.token==='scarf'){
            // The gift happens after the keeper has actually finished offering it.
            showNPCDialogue(friendlyFarewells.scarf,()=>{
                if(ghost.stage!=='return')return;
                const source=ghost.scarfModel?inventoryWorldSource(ghost.scarfModel):inventoryWorldSource(ghost.root,1);
                ghost.stage='done';
                removeKeeperScarf(ghost);
                grantToken('scarf',friendlyCheckpoint(ghost),source);
            },{
                id:'keeper-scarf-gift',
                anchor:{x:ghost.x,y:ghost.floor+friendlyEyeHeight,z:ghost.z},
                range:5.25,resumeRange:4.25,valid:()=>ghost.stage==='return'
            });
        }else{
            showNPCDialogue(friendlyFarewells[ghost.token],()=>{
                if(ghost.stage!=='return')return;
                ghost.stage='done';
                grantToken(ghost.token,friendlyCheckpoint(ghost),inventoryWorldSource(ghost.root,.55));
            },{
                id:'friendly-'+ghost.token+'-gift',
                anchor:{x:ghost.x,y:ghost.floor+friendlyEyeHeight,z:ghost.z},
                range:5.25,resumeRange:4.25,valid:()=>ghost.stage==='return'
            });
        }
        return;
    }
    if(!ghost.introduced){
        showNPCDialogue(friendlyIntroductions[ghost.token],()=>{
            ghost.introduced=true;
            friendlyTalk(ghost);
        },{
            id:'friendly-'+ghost.token,
            anchor:{x:ghost.x,y:ghost.floor+friendlyEyeHeight,z:ghost.z},
            range:5.25,resumeRange:4.25,
            valid:()=>!ghost.introduced && ghost.stage!=='done'
        });
        return;
    }
    if (ghost.token === 'teddy') {
        ghost.stage='sewing';
        openTeddyWorkshop(source=>{
            ghost.stage='done';
            grantToken('teddy',friendlyCheckpoint(ghost),source);
            setTimeout(()=>showNPCDialogue(friendlyFarewells.teddy),1000);
        });
    } else if (ghost.token === 'scarf') {
        if (ghost.stage === 'idle') {
            ghost.stage = 'collect';
            ghost.count = 0;
            ghost.deadline = millis() + 45000;
            for (const item of ghost.wood) friendlySetTarget(item, true);
            storyInstruction("Gather 3 logs within 45 seconds, then split them at the chopping block.", 7000);
        } else if (ghost.stage === 'chop') {
            storyInstruction('Split the collected logs at the chopping block.', 5000);
        } else if (ghost.stage === 'light') {
            storyInstruction('Kindle the stove.', 4000);
        } else {
            storyInstruction('Gather 3 logs before the timer runs out.', 4000);
        }
    } else if (ghost.stage === 'idle') {
        friendlyPrepareAudio();
        ghost.stage = 'ready';
        storyInstruction("Find the five bells. Click one to begin; watch and listen, then repeat the sequence. Complete 3 rounds.", 7500);
        // The player can start the sequence at the bells instead of missing it while walking.
        for (const bell of ghost.bells) {
            bell.target.enabled = true;
            bell.target.action = () => {
                if (ghost.stage !== 'ready') return;
                friendlyPrepareAudio();
                for (const b of ghost.bells) b.target.action = () => friendlyBellAnswer(ghost, b.index);
                friendlyStartBellRound(ghost);
            };
        }
    } else if (ghost.stage === 'ready') {
        storyInstruction('Click any of the five bells to begin.', 3500);
    } else {
        storyInstruction('Watch the bells, then repeat their call.', 3000);
    }
}

function friendlyCheckpoint(ghost){
    return {x:ghost.x-1.5,y:ghost.floor+friendlyEyeHeight,z:ghost.z+1};
}

function setupFriendlyGhosts() {
    const scene = document.getElementById('VRScene');
    // Child near the bed, keeper near the hearth, seal beside the bell area.
    friendlyCharacter(scene, 1, 8, 'the child', 'teddy', 4.2, -2.8);
    friendlyFirewood(scene, friendlyCharacter(scene, 2, 16, 'the old keeper', 'scarf', 2.8, -2.6));
    friendlyBells(scene, friendlyCharacter(scene, 3, 24, 'the seal', 'blanket', 4.3, -1.3));
}

function friendlyGhostsReady(level) {
    const ghost = friendlyGhosts.find(g => g.level === level);
    return !ghost || ghost.stage === 'done';
}

function resetFriendlyGhostChallenge() {
    const keeper = friendlyGhosts.find(g => g.token === 'scarf');
    if (keeper && keeper.stage === 'collect') {
        keeper.stage = 'idle';
        keeper.count = 0;
        for (const item of keeper.wood) friendlySetTarget(item, false);
    }
}

// Visuals continue during conversations, even when puzzle logic is paused.
function updateFriendlyGhostVisuals(position){
    const time=millis();
    const scene=document.getElementById('VRScene');
    for(const ghost of friendlyGhosts){
        const onFloor=Math.abs(position.y-friendlyEyeHeight-ghost.floor)<1.25;
        const distance=Math.hypot(position.x-ghost.x,position.z-ghost.z);
        if(onFloor && ghost.hearth?.lit)updateKeeperHearth(ghost.hearth,time);
        if(onFloor && ghost.bells)updateBellMotion(ghost,time);
        ghost.root.object3D.rotation.y=Math.atan2(position.x-ghost.x,position.z-ghost.z);
        ghost.root.object3D.position.y=ghost.floor+.14+Math.sin(time*.002+ghost.level)*.07;
        if(ghost.sprite)ghost.sprite.offset.x=Math.floor(time/200)%4*.25;
        const opacity=updateGhostReveal(ghost.root,ghost.revealState,scene,time/1000,
            onFloor && distance<15,ghost.token==='blanket'?.55:.95);
        ghost.target.enabled=onFloor && opacity>.085;
    }
}

function updateFriendlyGhosts(position) {
    const time = millis();
    const prompt = document.getElementById('storyPrompt');
    for (const ghost of friendlyGhosts) {
        const onFloor = Math.abs(position.y - friendlyEyeHeight - ghost.floor) < 1.25;
        const near = ghost.target.enabled && Math.hypot(position.x - ghost.x, position.z - ghost.z) < 4;
        if (ghost.token === 'scarf' && ghost.stage === 'collect' && time >= ghost.deadline) {
            resetFriendlyGhostChallenge();
            if (onFloor) storyInstruction('Return to the keeper to try again.', 4500);
        }
        if (ghost.token==='blanket' && ['between','retry'].includes(ghost.stage)){
            if(time>=ghost.flashUntil && ghost.lastFlash>=0){
                friendlyBellGlow(ghost.bells[ghost.lastFlash],false);ghost.lastFlash=-1;
            }
            if(time>=ghost.bellNextAt){
                if(ghost.stage==='retry')friendlyStartBellRound(ghost,true);
                else if(ghost.round===3){
                    ghost.stage='return';
                    if(onFloor)storyInstruction('All three rounds complete. Return to the seal.',3000);
                }else friendlyStartBellRound(ghost);
            }
        }
        if (ghost.token === 'blanket' && ghost.stage === 'watch') {
            if(!onFloor || Math.hypot(position.x-ghost.bellCenter.x,position.z-ghost.bellCenter.z)>6.5){
                ghost.sequenceStart=time+1800;ghost.watchStep=-1;
                for(const bell of ghost.bells)friendlyBellGlow(bell,false);
                continue;
            }
            const elapsed = time - ghost.sequenceStart;
            const step = Math.floor(elapsed / 900);
            if (elapsed >= 0 && step >= ghost.sequence.length) {
                ghost.stage = 'answer';
                ghost.lastFlash = -1;
                for (const bell of ghost.bells) {
                    friendlyBellGlow(bell, false);
                    bell.target.enabled = true;
                }
                if (onFloor) storyInstruction('Ring the bells in the same order.', 3500);
            } else if (elapsed >= 0) {
                if (step !== ghost.watchStep) {
                    ghost.watchStep = step;
                    friendlyRing(ghost.sequence[step]);
                }
                for (const bell of ghost.bells)
                    friendlyBellGlow(bell, bell.index === ghost.sequence[step] && elapsed % 900 < 470);
            }
        } else if (ghost.token === 'blanket' && ghost.stage === 'answer' &&
            ghost.lastFlash >= 0 && time >= ghost.flashUntil) {
            friendlyBellGlow(ghost.bells[ghost.lastFlash], false);
            ghost.lastFlash = -1;
        }
        if (!onFloor) continue;
        if (ghost.stage === 'collect') {
            prompt.textContent = 'Gather logs · ' + ghost.count + '/3 · ' +
                Math.max(0, Math.ceil((ghost.deadline - time) / 1000)) + ' seconds remaining';
        } else if (ghost.stage === 'watch') {
            prompt.textContent = 'Bell round ' + (ghost.round + 1) + '/3 · Watch the sequence';
        } else if (ghost.stage === 'answer') {
            prompt.textContent = 'Bell round ' + (ghost.round + 1) + '/3 · Repeat ' +
                (ghost.answerIndex + 1) + '/' + ghost.sequence.length;
        } else if(ghost.stage==='retry'){
            prompt.textContent='Listen again…';
        } else if(ghost.stage==='between'){
            prompt.textContent='Round '+ghost.round+'/3 complete';
        } else if (ghost.stage === 'ready') {
            prompt.textContent = 'Click any bell to begin.';
        } else if (ghost.stage === 'chop') {
            prompt.textContent = 'Split the logs at the chopping block.';
        } else if (ghost.stage === 'light') {
            prompt.textContent = 'Kindle the stove.';
        } else if (ghost.stage === 'return') {
            prompt.textContent = near ? 'Click to interact' : 'Return to ' + ghost.name + '.';
        } else if (ghost.stage === 'sewing' && near && !teddyWorkshopActive()) {
            prompt.textContent = 'Return to the child to continue sewing.';
        } else if (near && ghost.stage === 'idle') {
            prompt.textContent = 'Click to interact';
        }
    }
}
