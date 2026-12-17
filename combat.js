// Reusable 3D encounters: survive a spirit's volley, or defeat the sea monster.
let combatBattle = null;
let combatHUD = null;
const combatHalfWidth = 1.9;
const combatFront = -0.65;
const combatBack = 2.2;
const arenaDepth=2.0;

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
    return Math.abs(side)>width || depth<(battle.arena?-arenaDepth:combatFront) || depth>(battle.arena?arenaDepth:combatBack);
}

function setupCombat() {
    if (combatHUD) return;
    combatHUD = document.createElement('div');
    combatHUD.id = 'combatHUD';
    combatHUD.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:25;color:#f0e0c5;font-family:Georgia,serif;display:none;text-shadow:0 1px 5px black';
    combatHUD.innerHTML = `
        <div id="combatStatus" style="position:absolute;top:24px;left:50%;transform:translateX(-50%);text-align:center;background:rgba(8,10,13,.86);border:1px solid #776747;padding:10px 18px;width:max-content;max-width:85vw"></div>
        <div id="combatInstructions" style="position:absolute;top:105px;left:50%;transform:translateX(-50%);width:max-content;max-width:85vw;text-align:center;background:rgba(8,10,13,.7);padding:8px 12px;font-size:14px"></div>
        <div id="combatCrosshair" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:23px;display:none">+</div>
        <div id="combatHitFlash" style="position:absolute;inset:0;box-shadow:inset 0 0 120px 35px #973b25;opacity:0"></div>`;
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

function buildCombatEnemy(battle,index=0) {
    const T = AFRAME.THREE;
    const enemy = new T.Group();
    if (!battle.boss && typeof ghostSheet !== 'undefined' && ghostSheet && ghostSheet.image) {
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
        // Primitive-backed monster: ocean-dark torso, luminous eyes and swaying tentacles.
        const head = combatMesh(new T.SphereGeometry(1,24,16), battle.boss?'#28463c':'#657a72', .95);
        head.scale.set(battle.boss?1.25:.78, battle.boss?1.15:1.08, .65);
        enemy.add(head);
        for (const side of [-1,1]) {
            const eye=combatMesh(new T.SphereGeometry(.105,12,8), '#ffe1a1');
            eye.position.set(side*.36,.18,.61);
            enemy.add(eye);
        }
        enemy.userData.tentacles=[];
        for (let i=0; i<(battle.boss?7:4); i++) {
            const limb=new T.Group();
            limb.position.set((i-((battle.boss?7:4)-1)/2)*.28,-.6,0);
            for(let j=0;j<7;j++){
                const segment=combatMesh(new T.SphereGeometry(.17-j*.015,8,6),battle.boss?'#344e3b':'#708b79',.86);
                segment.position.set(Math.sin(j*.54+i)*j*.10,-j*.13,Math.sin(j*.5)*.12);
                limb.add(segment);
            }
            enemy.add(limb);
            enemy.userData.tentacles.push(limb);
        }
    }
    const offset=(index-(battle.enemyCount-1)/2)*2.35;
    const distance=battle.arena?4.6:3.3;
    enemy.position.set(battle.origin.x+battle.forward.x*distance+battle.right.x*offset,
        battle.eyeY,battle.origin.z+battle.forward.z*distance+battle.right.z*offset);
    // Billboard faces the player even during the fade, before the first combat tick.
    enemy.rotation.y=Math.atan2(battle.origin.x-enemy.position.x,battle.origin.z-enemy.position.z);
    battle.group.add(enemy);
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
    let eyeY=origin.y+1.65;
    if(arena && scene.camera){
        faceTeleportDirection({x:0,y:0,z:-1},scene);
        const eye=new T.Vector3();
        scene.camera.getWorldPosition(eye);
        if(Math.abs(eye.y-eyeY)<3)eyeY=eye.y;
    }
    const right=new T.Vector3(-forward.z,0,forward.x);
    const battle={
        level,boss,arena,enemyCount,forward,right,eyeY,halfWidth:enemyCount>1?3.5:3,origin:{...origin},onWin,onLose,
        scene,group:new T.Group(),shots:[],goo:[],
        health:4,maxHealth:4,enemyHealth:boss?7:0,
        enemyMaxHealth:boss?7:0,
        waveCount:boss?Infinity:enemyCount>1?12:late?9:7,
        launched:0,elapsed:0,nextWave:2,lastFire:-10,flashUntil:0,
        enemyHitUntil:0,spriteTexture:null
    };
    combatBattle=battle;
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
    const front=arena?-arenaDepth:combatFront,back=arena?arenaDepth:combatBack;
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
        'Goal: land 7 harpoon hits. Aim with the mouse; use the left mouse button to shoot. WASD to dodge green sea goo. You have 4 health.':
        (enemyCount>1?'Three spirits are attacking. ': '')+
        'Survive all incoming shots. WASD to dodge, aim and use the left mouse button to shoot the green goo. You have 4 health.';
    if(arena)refreshTeleportCamera(scene);
    refreshCombatHud(battle);
    return true;
}

function refreshCombatHud(battle) {
    const status=document.getElementById('combatStatus');
    const health='Health: '+ '●'.repeat(battle.health)+'○'.repeat(battle.maxHealth-battle.health);
    const goal=battle.boss?'Sea monster: '+battle.enemyHealth+' / '+battle.enemyMaxHealth:
        'Waves remaining: '+(battle.waveCount-battle.launched+battle.goo.length);
    status.textContent=health+'   |   '+goal;
}

function combatShoot(event) {
    const battle=combatBattle;
    if(guardianTransitionActive() || !battle || event.target!==battle.scene.canvas || event.button!==0 || !battle.scene.camera) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(battle.elapsed-battle.lastFire<.27) return;
    battle.lastFire=battle.elapsed;
    const T=AFRAME.THREE;
    const rect=battle.scene.canvas.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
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
    battle.shots.push({mesh,velocity:dir.multiplyScalar(13),age:0});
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
    const speed=battle.boss?4.1:battle.level>1?3.45:2.9;
    battle.goo.push({mesh,velocity:direction.multiplyScalar(speed),age:0});
    battle.launched++;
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

function updateCombat(position) {
    const battle=combatBattle;
    if(!battle) return;
    const T=AFRAME.THREE;
    const dt=Math.min(.075,Math.max(0,deltaTime/1000||.016));
    battle.elapsed+=dt;
    const time=battle.elapsed;
    battle.enemies.forEach((enemy,index)=>{
        enemy.position.y=battle.eyeY+Math.sin(time*1.6+index)*.13;
        enemy.rotation.y=Math.atan2(position.x-enemy.position.x,position.z-enemy.position.z);
        const {tentacles,spriteTexture}=enemy.userData;
        if(tentacles)tentacles.forEach((limb,i)=>limb.rotation.z=Math.sin(time*2+i)*.21);
        if(spriteTexture)spriteTexture.offset.x=(Math.floor(time*5+index)%4)*.25;
        enemy.scale.setScalar(time<battle.enemyHitUntil?0.91:1);
    });

    if(time>=battle.nextWave && battle.launched<battle.waveCount) {
        launchCombatGoo(battle,position);
        battle.nextWave=time+(battle.boss?1.25:battle.enemyCount>1?1.05:battle.level>1?1.4:1.65);
    }

    // Harpoons intercept the swept path of goo before checking impact on the player.
    for(let i=battle.shots.length-1;i>=0;i--){
        const shot=battle.shots[i], before=shot.mesh.position.clone();
        shot.mesh.position.addScaledVector(shot.velocity,dt);
        shot.age+=dt;
        let consumed=false;
        for(let j=battle.goo.length-1;j>=0;j--){
            const slime=battle.goo[j];
            const predicted=slime.mesh.position.clone().addScaledVector(slime.velocity,dt*.5);
            if(combatSegmentDistance(before,shot.mesh.position,predicted)<.41) {
                removeCombatProjectile(battle,battle.goo,j);
                consumed=true;
                break;
            }
        }
        if(!consumed && battle.boss && combatSegmentDistance(before,shot.mesh.position,battle.enemy.position)<1.2) {
            battle.enemyHealth--;
            battle.enemyHitUntil=time+.18;
            consumed=true;
        }
        if(consumed || shot.age>1.5) removeCombatProjectile(battle,battle.shots,i);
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
        }else if(slime.age>3.1){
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
