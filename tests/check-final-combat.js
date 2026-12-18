const fs=require('fs'),vm=require('vm'),assert=require('assert');
class V{
    constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}
    clone(){return new V(this.x,this.y,this.z)}
    copy(v){Object.assign(this,v);return this}
    add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this}
    sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this}
    addScaledVector(v,k){this.x+=v.x*k;this.y+=v.y*k;this.z+=v.z*k;return this}
    dot(v){return this.x*v.x+this.y*v.y+this.z*v.z}
    lengthSq(){return this.dot(this)}
    distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}
}
const ids={},doc={getElementById:id=>ids[id]??={style:{},textContent:'',classList:{toggle(){}}}};
const ctx=vm.createContext({lanternBrokenBay:6,Math,console,AFRAME:{THREE:{Vector3:V}},document:doc,deltaTime:50,playerEyeHeight:1.65,millis:()=>0});
for(const f of ['progression.js','combat.js','finalBoss.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);
run(`
    let wins=[];
    finishCombat=won=>wins.push(won);
    syncTeleportCameraPosition=()=>{};
    let enemy={position:new AFRAME.THREE.Vector3(0,1001.65,-7.6),rotation:{},scale:{setScalar(){}},userData:{}};
    combatBattle={boss:true,arena:true,enemyCount:1,origin:{x:0,y:1000,z:0},eyeY:1001.65,
        forward:{x:0,z:-1},right:{x:1,z:0},halfWidth:bossArenaHalfWidth,front:bossArenaFront,back:bossArenaBack,
        lastPlayerPosition:{x:0,y:1001.65,z:0},enemy,enemies:[enemy],shots:[],goo:[],
        group:{remove(){}},elapsed:0,nextWave:Infinity,launched:0,waveCount:Infinity,health:4,maxHealth:4,
        enemyHealth:bossMaxHealth,enemyMaxHealth:bossMaxHealth,fireCooldown:bossFireCooldown,lastFire:-10,enemyHitUntil:0};
    let b=combatBattle;
    let player={x:0,y:1001.65,z:0};
    const movementKeys=new Set();
    const walkSpeed=6.5;
    // Simulate the library repeatedly returning the pre-arena position.
    let written=[],cameraAt;
    const world={setUserPosition(x,y,z){written.push({x,y,z})},getUserPosition(){return {x:3.1,y:42.15,z:4.4}}};
    syncTeleportCameraPosition=p=>{cameraAt={...p}};
    b.scene={camera:{getWorldDirection(v){v.x=0;v.y=0;v.z=-1}}};
    function testShot(x=0){b.shots.push({mesh:{position:new AFRAME.THREE.Vector3(x,1001.65,-6.9),traverse(){}},velocity:new AFRAME.THREE.Vector3(0,0,-23),age:0})}
`);
assert(run('!combatBlocksMove(player,5.9,5.4) && combatBlocksMove(player,6.1,0) && combatBlocksMove(player,0,-3.6)'));
assert(run('combatArenaPlayerPosition(b,{x:30,y:41,z:5}).y===1001.65'));
// Movement must update both the render camera and collision/projectile position,
// even when the library's own position never changes.
run("movementKeys.add('KeyD');updateCombatMovement(b);updateCombat(world.getUserPosition())");
assert.equal(run('b.lastPlayerPosition.x'),.325);
assert.equal(run('cameraAt.x'),.325);
assert.equal(run('written.at(-1).x'),.325);
assert.equal(run('b.lastPlayerPosition.y'),1001.65);
run("for(let i=0;i<50;i++)updateCombatMovement(b)");
assert.equal(run('b.lastPlayerPosition.x'),6);
run("movementKeys.add('KeyW');updateCombatMovement(b)");
assert.equal(run('b.lastPlayerPosition.x'),6);
assert(run('b.lastPlayerPosition.z<0'));
run("movementKeys.clear();movementKeys.add('KeyA');updateCombatMovement(b)");
assert(run('b.lastPlayerPosition.x<6'));
run("movementKeys.clear();movementKeys.add('KeyS');for(let i=0;i<50;i++)updateCombatMovement(b)");
assert.equal(run('b.lastPlayerPosition.z'),5.5);
run("movementKeys.clear();movementKeys.add('KeyW');for(let i=0;i<50;i++)updateCombatMovement(b)");
assert.equal(run('b.lastPlayerPosition.z'),-3.5);
run("movementKeys.clear();b.lastPlayerPosition={...player}");
console.log('PASS: all four movement directions, arena edges, and persistent movement with stale library coordinates');

run('testShot(4);updateCombat(player)');
assert.equal(run('b.enemyHealth'),100);
run('b.shots=[];testShot();updateCombat(player)');
assert.equal(run('b.enemyHealth'),95);
assert.equal(ids.combatEnemyValue.textContent,'95 / 100');
assert.equal(ids.combatEnemyBar.style.width,'95%');
assert.equal(run('b.shots.length'),0);
run('b.lastFire=b.elapsed');
assert(!run('combatCanFire(b)'));
run('b.elapsed+=.59');assert(!run('combatCanFire(b)'));
run('b.elapsed+=.02');assert(run('combatCanFire(b)'));
assert.equal(run('b.launched=1;combatWaveDelay(b)'),.42);
assert.equal(run('b.launched=2;combatWaveDelay(b)'),.42);
assert.equal(run('b.launched=3;combatWaveDelay(b)'),2.05);
run('for(let i=0;i<19;i++){testShot();updateCombat(player)}');
assert.equal(run('b.enemyHealth'),0);
assert(run('wins.length===1 && wins[0]===true'));
assert.equal(ids.combatEnemyValue.textContent,'0 / 100');
run(`
    combatBattle=null;finalBossState='choice';finalPanel={hidden:false};finalMonster=finalOrville=finalGoo={setAttribute(){}};
    let blackout,afterReveal,combatOptions,locations=[];
    finalBeacon={setAttribute(){}};
    guardianTransitionActive=()=>false; startGuardianTransition=cb=>{blackout=cb;return true};
    moveInsideLighthouse=p=>locations.push(p);aimGuardianTransition=()=>{};
    afterGuardianReveal=cb=>{afterReveal=cb};
    startCombat=opts=>{combatOptions=opts;return true};
    fightFinalMonster();
`);
assert(run('finalPanel.hidden && finalBossState==="fight" && !combatOptions'));
run('blackout()');
assert(run('combatOptions.boss && combatOptions.arena && locations[0].y===1001.65'));
run('combatOptions.onWin()');
assert(run('locations[1].y===42.15 && afterReveal===beginFinalFall && !finalBeaconLit'));
console.log('PASS: real swept harpoon damage, 100 HP/20 hits, misses, cooldown, triple volley pacing, enlarged bounds and return before ending');

// The arena uses the tower's actual creature anatomy, without growing the
// gameplay target, changing the spawn point or modifying the arena bounds.
V.prototype.set=function(x,y,z){Object.assign(this,{x,y,z});return this};
class Group{
    constructor(){this.children=[];this.position=new V();this.scale=new V();this.rotation={};this.userData={}}
    add(...children){this.children.push(...children)}
    traverse(fn){fn(this);for(const child of this.children)child.traverse(fn)}
}
class Mesh extends Group{constructor(geometry,material){super();Object.assign(this,{geometry,material})}}
class Geometry{constructor(...args){this.args=args}}
class Material{constructor(options){Object.assign(this,options)}}
class Light extends Group{}
Object.assign(ctx.AFRAME.THREE,{Group,Mesh,SphereGeometry:Geometry,TubeGeometry:Geometry,
    CatmullRomCurve3:Geometry,MeshStandardMaterial:Material,AmbientLight:Light,PointLight:Light});
run(`
    let visualBattle={boss:true,arena:true,enemyCount:1,origin:{x:0,y:1000,z:0},
        forward:{x:0,z:-1},right:{x:1,z:0},eyeY:1001.65,group:new AFRAME.THREE.Group()};
    let visualEnemy=buildCombatEnemy(visualBattle),visualModel=visualEnemy.children[0];
`);
assert(run('visualEnemy.position.z===-7.6 && visualEnemy.position.y===1001.65'));
assert(run('visualModel.children.length===14 && visualEnemy.userData.tentacles.length===8'));
assert(run('visualModel.children[0].material.color===finalCreatureSkin && visualModel.children[0].scale.x===1.65'));
assert(run('Math.abs(visualModel.children[0].scale.x*visualModel.scale.x-1.6)<1e-8'));
assert(run('visualEnemy.userData.tentacles.every((limb,i)=>limb.children[0].geometry.args[2]===finalTentacleAwakeRadius && limb.children[0].material.color===finalTentacleColor(i))'));
assert(run('visualEnemy.userData.tentacles.every((limb,i)=>Math.abs(limb.children[1].position.x-finalTentaclePoints(i,true).at(-1).x)<1e-8)'));
assert(run('combatBossHit(new AFRAME.THREE.Vector3(0,1001.65,-6),new AFRAME.THREE.Vector3(0,1001.65,-8),visualEnemy)'));
assert(run('!combatBossHit(new AFRAME.THREE.Vector3(2.5,1001.65,-6),new AFRAME.THREE.Vector3(2.5,1001.65,-8),visualEnemy)'));
console.log('PASS: shared lantern-room creature anatomy and eight thick curled arms, fixed combat spawn and unchanged body hitbox');
