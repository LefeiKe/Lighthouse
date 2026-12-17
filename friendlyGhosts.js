// Three friendly ghosts: explore, collect, remember. All objects are in the tower.
const friendlyGhosts = [];
let friendlyAudio = null;
const friendlyEyeHeight = 1.65;
const friendlyBellColors = ['#b67e54', '#7caaa0', '#a89761', '#9b83a1'];
const friendlyBellNotes = [294, 370, 440, 554];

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
        const osc = friendlyAudio.createOscillator();
        const gain = friendlyAudio.createGain();
        const now = friendlyAudio.currentTime;
        osc.type = 'sine';
        osc.frequency.value = friendlyBellNotes[index];
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.connect(gain);
        gain.connect(friendlyAudio.destination);
        osc.start(now);
        osc.stop(now + 0.5);
    } catch (_) {}
}

function friendlyBellGlow(bell, active) {
    if (bell.glowing === active) return;
    bell.glowing = active;
    bell.shell.setAttribute('material', friendlyMaterial(active ? '#fff2bc' : friendlyBellColors[bell.index]));
    bell.halo.setAttribute('visible', active);
}

function friendlyBells(scene, ghost) {
    ghost.bells = [];
    ghost.round = 0;
    ghost.sequence = [];
    ghost.answerIndex = 0;
    ghost.flashUntil = 0;
    ghost.lastFlash = -1;
    for (let i = 0; i < 4; i++) {
        const root = friendlyRoot(scene, -0.40 + i * 1.15, ghost.floor, -3.8);
        // A pedestal and numbered, clickable bell (colors are not the only cue).
        friendlyShape(root, 'a-cylinder', 0, 0.36, 0,
            {radius: 0.33, height: 0.72}, '#544a42');
        const shell = friendlyShape(root, 'a-cone', 0, 1.10, 0,
            {height: 0.55, 'radius-bottom': 0.31, 'radius-top': 0.09}, friendlyBellColors[i]);
        friendlySphere(root, 0, 0.81, 0, 0.07, 0.075, 0.07, '#d7c2a1');
        const halo = friendlyShape(root, 'a-ring', 0, 1.10, 0.04,
            {'radius-inner': 0.38, 'radius-outer':0.44}, '#fff4d0');
        halo.setAttribute('visible', false);
        storyPart(root, 'a-text', {value: String(i+1), color:'#efe5cd', align:'center',
            width:2, position:{x:0,y:0.49,z:0.34}});
        const bell = {root, shell, halo, index: i, target: friendlyTarget(root,
            () => friendlyBellAnswer(ghost, i), 'Ring bell ' + (i + 1), 4.2)};
        ghost.bells.push(bell);
    }
}

// A sequence can be replayed if an answer is wrong. Only correctly memorized rounds count.
function friendlyStartBellRound(ghost, reuse = false) {
    if (!reuse) {
        ghost.sequence = [];
        for (let i = 0; i < ghost.round + 3; i++) {
            let value = Math.floor(Math.random() * 4);
            if (ghost.sequence[i-1] === value) value = (value + 1) % 4;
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
    if (ghost.sequence[ghost.answerIndex] !== i) {
        friendlyStartBellRound(ghost, true);
        return;
    }
    friendlyRing(i);
    if (ghost.lastFlash >= 0) friendlyBellGlow(ghost.bells[ghost.lastFlash], false);
    ghost.lastFlash = i;
    friendlyBellGlow(ghost.bells[i], true);
    ghost.flashUntil = millis() + 350;
    ghost.answerIndex++;
    if (ghost.answerIndex < ghost.sequence.length) return;
    ghost.round++;
    if (ghost.round === 3) {
        ghost.stage = 'return';
        for (const bell of ghost.bells) {
            bell.target.enabled = false;
            friendlyBellGlow(bell, false);
        }
        storyInstruction('All 3 rounds complete. Return to the seal to collect your blanket.', 5000);
    } else {
        friendlyStartBellRound(ghost);
    }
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
            ghost.stage='done';
            grantToken(ghost.token,friendlyCheckpoint(ghost),inventoryWorldSource(ghost.root,.55));
            showNPCDialogue(friendlyFarewells[ghost.token]);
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
        storyInstruction("Find the four bells. Ring one to begin; watch the sequence, then repeat it. Complete 3 rounds.", 7500);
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
        storyInstruction('Ring any of the four bells to begin.', 3500);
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
        if (ghost.token === 'blanket' && ghost.stage === 'watch') {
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
        } else if (ghost.stage === 'ready') {
            prompt.textContent = 'Ring any bell to begin.';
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
