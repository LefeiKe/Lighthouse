// Reusable 3D encounters: survive a spirit's volley, or defeat the sea monster.
let combatBattle = null;
let combatHUD = null;
const combatHalfWidth = 1.9;
const combatFront = -0.65;
const combatBack = 2.2;
const arenaDepth=2.0;
const bossArenaHalfWidth=6;
const bossArenaFront=-3.5,bossArenaBack=5.5;
const bossMaxHealth=100,bossHarpoonDamage=5,bossFireCooldown=.60;

function combatActive() {
    return combatBattle !== null;
}

// Called by the tower movement controller before accepting a movement.
function combatBlocksMove(from, x, z) {
    if (!combatBattle) return false;
    const battle=combatBattle, o=battle.origin;
    const dx=x-o.x,dz=z-o.z;
    const side=battle.arena?dx*battle.right.x+dz*battle.right.z:dx;
    const depth=battle.arena?-(dx*battle.forward.x+dz*battle.forward.z):dz;
    const width=battle.arena?battle.halfWidth:combatHalfWidth;
    return Math.abs(side)>width || depth<(battle.arena?(battle.front??-arenaDepth):combatFront) || depth>(battle.arena?(battle.back??arenaDepth):combatBack);
}

function setupCombat() {
    if (combatHUD) return;
    combatHUD = document.createElement('div');
    combatHUD.id = 'combatHUD';
    combatHUD.style.display='none';
    combatHUD.innerHTML = `
        <div id="combatStatus">
            <div class="combat-title"><span id="combatEnemyName"></span><span id="combatEnemyValue"></span></div>
            <div id="combatEnemyTrack"><div id="combatEnemyBar"></div></div>
        </div>
        <div id="combatPlayerPips" aria-label="Player health"></div>
        <div id="combatCrosshair" aria-hidden="true"></div>
        <div id="combatReload"><div id="combatReloadTrack"><div id="combatReloadFill"></div></div><span id="combatReloadLabel"></span></div>
        <div id="combatInstructions"></div>
        <div id="combatHitFlash"></div>`;
    document.body.appendChild(combatHUD);
    // Capture the click before opening.js can trigger unrelated story targets.
    document.addEventListener('click', combatShoot, true);
}

function combatMesh(geometry, color, opacity=1) {
    const T = AFRAME.THREE;
    return new T.Mesh(geometry, new T.MeshBasicMaterial({
        color, transparent:opacity<1, opacity, depthWrite:opacity===1
    }));
}

// Build from the lantern-room anatomy rather than the old unrelated arena
// placeholder. Fit its head to the established combat target; the enemy root
// still owns the same position, hitboxes, movement and projectile origins.
function buildArenaCreature(enemy){
    const T=AFRAME.THREE;
    const visual=new T.Group();
    visual.scale.set(1.6/1.65,1.45/1.65,1.6/1.65);
    enemy.add(visual);
    function shape(parent,x,y,z,sx,sy,sz,color){
        const mesh=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({color,roughness:.65}));
        mesh.position.set(x,y,z);
        mesh.scale.set(sx,sy,sz);
        parent.add(mesh);
        return mesh;
    }
    for(const part of [...finalCreatureHeadParts,...finalCreatureEyeParts])shape(visual,...part);
    enemy.userData.tentacles=[];
    for(let i=0;i<8;i++){
        const limb=new T.Group();
        const points=finalTentaclePoints(i,true);
        const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p.x,p.y,p.z)));
        const tube=new T.TubeGeometry(curve,20,finalTentacleAwakeRadius,7,false);
        limb.add(new T.Mesh(tube,new T.MeshStandardMaterial({color:finalTentacleColor(i),roughness:.65})));
        const tip=points.at(-1);
        shape(limb,tip.x,tip.y,tip.z,finalTentacleAwakeTip,finalTentacleAwakeTip,finalTentacleAwakeTip,finalCreatureSkin);
        visual.add(limb);
        enemy.userData.tentacles.push(limb);
    }
    // Dedicated soft lighting allows the standard materials to remain visible
    // in the black arena, without illuminating its unlit background.
    enemy.add(new T.AmbientLight('#c4d4d3',.75));
    const key=new T.PointLight('#e4d4b4',16,9,2);
    key.position.set(-1.7,2.8,3.5);
    enemy.add(key);
}

function buildCombatEnemy(battle,index=0) {
    const T = AFRAME.THREE;
    const enemy = new T.Group();
    if (battle.boss) {
        buildArenaCreature(enemy);
    } else if (typeof ghostSheet !== 'undefined' && ghostSheet && ghostSheet.image) {
        // Reuse Margot's existing spritesheet; animate a different row per ghost.
        const texture=ghostSheet.clone();
        texture.repeat.set(.25,.25);
        texture.offset.set(0,.75-((battle.level+index)%4)*.25);
        texture.needsUpdate=true;
        const mesh = new T.Mesh(new T.PlaneGeometry(2.5,2.5), new T.MeshBasicMaterial({
            map:texture, transparent:true, alphaTest:.02, opacity:.9, side:T.DoubleSide, depthWrite:false
        }));
        enemy.add(mesh);
        enemy.userData.spriteTexture=texture;
    } else {
        // Primitive fallback for a guardian with an unavailable sprite.
        const head = combatMesh(new T.SphereGeometry(1,24,16), '#657a72', .95);
        head.scale.set(.78,1.08,.65);
        enemy.add(head);
        for (const side of [-1,1]) {
            const eye=combatMesh(new T.SphereGeometry(.105,12,8), '#ffe1a1');
            eye.position.set(side*.36,.18,.61);
            enemy.add(eye);
        }
        enemy.userData.tentacles=[];
        for (let i=0; i<4; i++) {
            const limb=new T.Group();
            limb.position.set((i-(4-1)/2)*.28,-.6,0);
            for(let j=0;j<7;j++){
                const segment=combatMesh(new T.SphereGeometry(.17-j*.015,8,6),'#708b79',.86);
                segment.position.set(Math.sin(j*.54+i)*j*.10,-j*.13,Math.sin(j*.5)*.12);
                limb.add(segment);
            }
            enemy.add(limb);
            enemy.userData.tentacles.push(limb);
        }
    }
    const offset=(index-(battle.enemyCount-1)/2)*2.35;
    const distance=battle.boss&&battle.arena?7.6:battle.arena?4.6:3.3;
    enemy.position.set(battle.origin.x+battle.forward.x*distance+battle.right.x*offset,
        battle.eyeY,battle.origin.z+battle.forward.z*distance+battle.right.z*offset);
    // Billboard faces the player even during the fade, before the first combat tick.
    enemy.rotation.y=Math.atan2(battle.origin.x-enemy.position.x,battle.origin.z-enemy.position.z);
    battle.group.add(enemy);
    enemy.traverse?.(node=>node.frustumCulled=false);
    enemy.updateMatrixWorld?.(true);
    return enemy;
}

// The arena must be black even if the first camera render after teleporting
// sees the old position (or the sky is outside the view). Isolate the arena
// from the lighthouse scene and restore it on exit, while the screen is black.
function enterDarkArena(battle){
    const T=AFRAME.THREE;
    const scene=battle.scene;
    const root=scene.object3D;
    const camera=scene.camera;
    const renderer=scene.renderer;
    const cameraPath=new Set();
    for(let node=camera;node;node=node.parent)cameraPath.add(node);
    const previous={background:root.background,fog:root.fog,visibility:[]};
    battle.previousArenaView=previous;
    for(const child of root.children){
        if(child===battle.group || cameraPath.has(child))continue;
        previous.visibility.push([child,child.visible]);
        child.visible=false;
    }
    root.background=new T.Color(0x000000);
    root.fog=null;
    if(renderer && renderer.getClearColor && renderer.getClearAlpha && renderer.setClearColor){
        previous.clearColor=renderer.getClearColor(new T.Color()).clone();
        previous.clearAlpha=renderer.getClearAlpha();
        renderer.setClearColor(0x000000,1);
    }
    document.body.classList.add('combat-arena');
    refreshTeleportCamera(scene);
}

function leaveDarkArena(battle){
    const previous=battle.previousArenaView;
    if(!previous)return;
    const scene=battle.scene;
    for(const [child,visible] of previous.visibility)child.visible=visible;
    scene.object3D.background=previous.background;
    scene.object3D.fog=previous.fog;
    if(previous.clearColor && scene.renderer?.setClearColor){
        scene.renderer.setClearColor(previous.clearColor,previous.clearAlpha);
    }
    document.body.classList.remove('combat-arena');
    battle.previousArenaView=null;
}

function startCombat({level=1, boss=false, origin, arena=false, enemyCount=1, onWin, onLose}) {
    if (combatBattle || !origin) return false;
    setupCombat();
    const T=AFRAME.THREE;
    const scene=document.getElementById('VRScene');
    const late=level>1;
    // Guardian arenas always open at the center, facing the fixed -Z direction.
    // Do not inherit a staircase yaw or a camera that was looking up the stairs.
    const forward=new T.Vector3(0,0,-1);
    const eyeY=origin.y+playerEyeHeight;
    if(arena){
        syncTeleportCameraPosition({x:origin.x,y:eyeY,z:origin.z},scene);
        faceTeleportDirection({x:0,y:0,z:-1},scene);
    }
    const right=new T.Vector3(-forward.z,0,forward.x);
    const battle={
        level,boss,arena,enemyCount,forward,right,eyeY,halfWidth:boss?bossArenaHalfWidth:enemyCount>1?3.5:3,front:boss?bossArenaFront:-arenaDepth,back:boss?bossArenaBack:arenaDepth,origin:{...origin},onWin,onLose,
        scene,group:new T.Group(),shots:[],goo:[],lastPlayerPosition:{x:origin.x,y:eyeY,z:origin.z},
        health:4,maxHealth:4,enemyHealth:boss?bossMaxHealth:0,
        enemyMaxHealth:boss?bossMaxHealth:0,fireCooldown:boss?bossFireCooldown:.27,
        waveCount:boss?Infinity:enemyCount>1?12:late?9:7,
        launched:0,elapsed:0,nextWave:2,lastFire:-10,flashUntil:0,
        enemyHitUntil:0,spriteTexture:null
    };
    combatBattle=battle;
    // The final-choice button is hidden now. Put keyboard focus back on the game.
    if(scene.canvas){
        scene.canvas.setAttribute('tabindex','-1');
        scene.canvas.focus({preventScroll:true});
    }
    scene.object3D.add(battle.group);
    if(arena){
        enterDarkArena(battle);
        // Opaque black interior hides the sky, ocean, and architecture in every direction.
        const darkness=new T.Mesh(new T.SphereGeometry(32,24,16),new T.MeshBasicMaterial({
            color:0x000000,side:T.BackSide,fog:false
        }));
        darkness.position.set(origin.x,origin.y+2,origin.z);
        battle.group.add(darkness);
    }
    battle.enemies=Array.from({length:enemyCount},(_,i)=>buildCombatEnemy(battle,i));
    battle.enemy=battle.enemies[0];

    // Thin glowing boundary conveys the actual movement bounds.
    const x=origin.x, y=origin.y+.04, z=origin.z;
    const width=arena?battle.halfWidth:combatHalfWidth;
    const front=arena?battle.front:combatFront,back=arena?battle.back:combatBack;
    const points=[
        [-width,front],[width,front],
        [width,back],[-width,back],
        [-width,front]
    ].map(([side,depth])=>new T.Vector3(x+right.x*side-forward.x*depth,y,z+right.z*side-forward.z*depth));
    battle.group.add(new T.Line(new T.BufferGeometry().setFromPoints(points),
        new T.LineBasicMaterial({color:0x88b69c,transparent:true,opacity:arena?.22:.65})));

    document.body.classList.add('combat-playing');
    document.getElementById('storyMessage').hidden=true;
    combatHUD.style.display='block';
    document.getElementById('combatInstructions').textContent=boss?
        'WASD to dodge · Left mouse button to fire · Aim for the creature’s body':
        'WASD to dodge · Left mouse button to intercept sea goo';
    if(arena){
        syncTeleportCameraPosition({x:origin.x,y:eyeY,z:origin.z},scene);
        faceTeleportDirection({x:0,y:0,z:-1},scene);
        battle.group.updateMatrixWorld?.(true);
        refreshTeleportCamera(scene);
    }
    refreshCombatHud(battle);
    return true;
}

function refreshCombatHud(battle) {
    const id=name=>document.getElementById(name);
    const waves=Math.max(0,battle.waveCount-battle.launched+battle.goo.length);
    id('combatEnemyName').textContent=battle.boss?'Sea creature':battle.enemyCount>1?'Vengeful spirits':'Vengeful spirit';
    id('combatEnemyValue').textContent=battle.boss?battle.enemyHealth+' / '+battle.enemyMaxHealth:waves+' remaining';
    id('combatEnemyTrack').style.display=battle.boss?'block':'none';
    id('combatEnemyBar').style.width=(battle.boss?100*battle.enemyHealth/battle.enemyMaxHealth:0)+'%';
    id('combatEnemyBar').classList?.toggle('combat-damaged',battle.elapsed<battle.enemyHitUntil);
    id('combatPlayerPips').textContent='◆ '.repeat(battle.health)+'◇ '.repeat(battle.maxHealth-battle.health);
    const charge=Math.min(1,Math.max(0,(battle.elapsed-battle.lastFire)/battle.fireCooldown));
    id('combatReloadFill').style.width=charge*100+'%';
    id('combatReloadLabel').textContent=charge<1?'Reloading':'Harpoon ready';
}

function combatArenaPlayerPosition(battle,position){
    // The arena controller owns its position. The A-Frame P5 rig may report an
    // earlier position (or the tower floor) while its camera catches up.
    return battle.arena?battle.lastPlayerPosition:position;
}

function updateCombatMovement(battle){
    const position=battle.lastPlayerPosition;
    if(guardianTransitionActive())return position;
    const forward=Number(movementKeys.has('KeyW')||movementKeys.has('ArrowUp'))-
        Number(movementKeys.has('KeyS')||movementKeys.has('ArrowDown'));
    const right=Number(movementKeys.has('KeyD')||movementKeys.has('ArrowRight'))-
        Number(movementKeys.has('KeyA')||movementKeys.has('ArrowLeft'));
    if(!forward && !right)return position;

    const heading=new AFRAME.THREE.Vector3(battle.forward.x,0,battle.forward.z);
    battle.scene?.camera?.getWorldDirection(heading);
    const horizontal=Math.hypot(heading.x,heading.z);
    const fx=horizontal>.001?heading.x/horizontal:battle.forward.x;
    const fz=horizontal>.001?heading.z/horizontal:battle.forward.z;
    const step=walkSpeed*Math.min(Math.max(0,deltaTime||0),100)/1000/Math.hypot(forward,right);
    const dx=(fx*forward-fz*right)*step,dz=(fz*forward+fx*right)*step;
    const x=position.x+dx-battle.origin.x,z=position.z+dz-battle.origin.z;

    // Clip to the actual rectangular arena, including sliding along its edges.
    const side=Math.max(-battle.halfWidth,Math.min(battle.halfWidth,x*battle.right.x+z*battle.right.z));
    const depth=Math.max(battle.front,Math.min(battle.back,-(x*battle.forward.x+z*battle.forward.z)));
    const next={
        x:battle.origin.x+battle.right.x*side-battle.forward.x*depth,
        y:battle.eyeY,
        z:battle.origin.z+battle.right.z*side-battle.forward.z*depth
    };
    // Publish before touching the camera/rig, so render and projectile updates
    // never snap back to an old position from getUserPosition().
    battle.lastPlayerPosition=next;
    world.setUserPosition(next.x,next.y,next.z);
    syncTeleportCameraPosition(next,battle.scene);
    return next;
}
function combatCanFire(battle){
    return battle.elapsed-battle.lastFire>=battle.fireCooldown;
}
function combatBossDamage(battle){
    battle.enemyHealth=Math.max(0,battle.enemyHealth-bossHarpoonDamage);
    battle.enemyHitUntil=battle.elapsed+.18;
}
function combatWaveDelay(battle){
    // Three individually aimed shots, then a longer breathing/reload window.
    if(battle.boss)return battle.launched%3===0?2.05:.42;
    return battle.enemyCount>1?1.05:battle.level>1?1.4:1.65;
}

function combatShoot(event) {
    const battle=combatBattle;
    if(guardianTransitionActive() || !battle || (event.target!==battle.scene.canvas && document.pointerLockElement!==battle.scene.canvas) || event.button!==0 || !battle.scene.camera) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(!combatCanFire(battle)) return;
    const T=AFRAME.THREE;
    const rect=battle.scene.canvas.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
    if(battle.arena)syncTeleportCameraPosition(combatArenaPlayerPosition(battle),battle.scene);
    refreshTeleportCamera(battle.scene);
    battle.lastFire=battle.elapsed;
    if(typeof playInteractionClick==='function')playInteractionClick();
    const pointer=document.pointerLockElement ? new T.Vector2(0,0) :
        new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    const ray=new T.Raycaster();
    ray.setFromCamera(pointer,battle.scene.camera);

    const dir=ray.ray.direction.clone().normalize();
    const mesh=new T.Group();
    const shaft=combatMesh(new T.CylinderGeometry(.025,.025,.48,6),'#c9baa6');
    const tip=combatMesh(new T.ConeGeometry(.07,.18,7),'#fbe4af');
    tip.position.y=.31;
    mesh.add(shaft,tip);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);
    mesh.position.copy(ray.ray.origin).addScaledVector(dir,.34);
    battle.group.add(mesh);
    battle.shots.push({mesh,velocity:dir.multiplyScalar(battle.boss?23:13),age:0});
}

function launchCombatGoo(battle,position) {
    const T=AFRAME.THREE;
    const mesh=new T.Group();
    mesh.add(combatMesh(new T.SphereGeometry(.22,12,10),'#68cb92'));
    mesh.add(combatMesh(new T.SphereGeometry(.33,12,10),'#75ddb0',.23));
    const attacker=battle.enemies[battle.launched % battle.enemies.length];
    mesh.position.copy(attacker.position);
    mesh.position.y+=.02;
    const target=new T.Vector3(position.x,position.y-.1,position.z);
    const direction=target.sub(mesh.position).normalize();
    mesh.position.addScaledVector(direction,.65);
    battle.group.add(mesh);
    const speed=battle.boss?5.2:battle.level>1?3.45:2.9;
    battle.goo.push({mesh,velocity:direction.multiplyScalar(speed),age:0});
    battle.launched++;
    if(typeof playGameSound==='function')playGameSound('goo-whoosh',.72,.94+Math.random()*.14);
}

function removeCombatProjectile(battle, list, index) {
    const item = list[index];
    if(!item) return;
    battle.group.remove(item.mesh);
    item.mesh.traverse(object=>{
        if(object.geometry) object.geometry.dispose();
        if(object.material) object.material.dispose();
    });
    list.splice(index,1);
}

// Closest distance from a point to a projectile's swept segment this frame.
function combatSegmentDistance(a,b,point) {
    const segment=b.clone().sub(a);
    const t=Math.max(0,Math.min(1,point.clone().sub(a).dot(segment)/(segment.lengthSq()||1)));
    return a.clone().addScaledVector(segment,t).distanceTo(point);
}

function combatBossHit(before,after,enemy){
    if(combatSegmentDistance(before,after,enemy.position)<1.55)return true;
    const lower=enemy.position.clone();
    lower.y-=1.2;
    return combatSegmentDistance(before,after,lower)<1.15;
}

function updateCombat(position) {
    const battle=combatBattle;
    if(!battle) return;
    if(battle.arena){
        position=combatArenaPlayerPosition(battle,position);
        syncTeleportCameraPosition(position,battle.scene);
    }
    const T=AFRAME.THREE;
    const dt=Math.min(.075,Math.max(0,deltaTime/1000||.016));
    battle.elapsed+=dt;
    const time=battle.elapsed;
    battle.enemies.forEach((enemy,index)=>{
        enemy.position.y=battle.eyeY+Math.sin(time*1.6+index)*.13;
        enemy.rotation.y=Math.atan2(position.x-enemy.position.x,position.z-enemy.position.z);
        const {tentacles,spriteTexture}=enemy.userData;
        if(tentacles)tentacles.forEach((limb,i)=>{
            if(battle.boss){
                limb.rotation.y=Math.sin(time*1.4+i)*.08;
                limb.rotation.z=Math.sin(time*1.6+i)*.045;
            }else limb.rotation.z=Math.sin(time*2+i)*.21;
        });
        if(spriteTexture)spriteTexture.offset.x=(Math.floor(time*5+index)%4)*.25;
        enemy.scale.setScalar(time<battle.enemyHitUntil?0.91:1);
    });

    if(time>=battle.nextWave && battle.launched<battle.waveCount) {
        launchCombatGoo(battle,position);
        battle.nextWave=time+combatWaveDelay(battle);
    }

    // Guardian shots intercept goo. During the boss fight, harpoons penetrate goo
    // and damage the monster, so incoming volleys cannot absorb every shot.
    for(let i=battle.shots.length-1;i>=0;i--){
        const shot=battle.shots[i], before=shot.mesh.position.clone();
        shot.mesh.position.addScaledVector(shot.velocity,dt);
        shot.age+=dt;
        let consumed=false;
        for(let j=battle.boss?-1:battle.goo.length-1;j>=0;j--){
            const slime=battle.goo[j];
            const predicted=slime.mesh.position.clone().addScaledVector(slime.velocity,dt*.5);
            if(combatSegmentDistance(before,shot.mesh.position,predicted)<.41) {
                removeCombatProjectile(battle,battle.goo,j);
                consumed=true;
                break;
            }
        }
        if(!consumed && battle.boss && combatBossHit(before,shot.mesh.position,battle.enemy)) {
            combatBossDamage(battle);
            consumed=true;
        }
        if(consumed || shot.age>(battle.boss?2.2:1.5)) removeCombatProjectile(battle,battle.shots,i);
    }

    const player=new T.Vector3(position.x,position.y-.16,position.z);
    for(let i=battle.goo.length-1;i>=0;i--){
        const slime=battle.goo[i], before=slime.mesh.position.clone();
        slime.mesh.position.addScaledVector(slime.velocity,dt);
        slime.age+=dt;
        if(combatSegmentDistance(before,slime.mesh.position,player)<.55){
            battle.health--;
            battle.flashUntil=time+.24;
            removeCombatProjectile(battle,battle.goo,i);
        }else if(slime.age>(battle.boss?4.5:3.1)){
            removeCombatProjectile(battle,battle.goo,i);
        }
    }
    battle.health=Math.max(0,battle.health);
    document.getElementById('combatHitFlash').style.opacity=time<battle.flashUntil?'.9':'0';
    document.getElementById('combatCrosshair').style.display=document.pointerLockElement?'block':'none';
    refreshCombatHud(battle);

    if(battle.health<=0) finishCombat(false);
    else if(battle.boss?battle.enemyHealth<=0:battle.launched>=battle.waveCount && !battle.goo.length) finishCombat(true);
}

function finishCombat(won) {
    if(!combatBattle || guardianTransitionActive())return;
    // Keep the arena in place until the screen is fully black.
    if(combatBattle.arena){
        startGuardianTransition(()=>finishCombatNow(won));
        return;
    }
    finishCombatNow(won);
}

function finishCombatNow(won) {
    const battle=combatBattle;
    if(!battle) return;
    combatBattle=null;
    leaveDarkArena(battle);
    battle.scene.object3D.remove(battle.group);
    battle.group.traverse(object=>{
        if(object.geometry) object.geometry.dispose();
        if(object.material) object.material.dispose();
    });
    for(const enemy of battle.enemies)if(enemy.userData.spriteTexture)enemy.userData.spriteTexture.dispose();
    combatHUD.style.display='none';
    document.body.classList.remove('combat-playing');
    const callback=won?battle.onWin:battle.onLose;
    if(typeof callback==='function') callback();
}
