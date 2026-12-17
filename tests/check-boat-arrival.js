const fs=require('fs'),vm=require('vm'),assert=require('assert');
const boxes=[];
const ctx=vm.createContext({console,millis:()=>0,
    AFrameP5:{Box:class{constructor(opts){this.opts=opts;this.tag={}}}},
    boxes,window:{location:{search:''}},document:{},Math,lerp:(a,b,t)=>a+(b-a)*t,constrain:(x,a,b)=>Math.max(a,Math.min(b,x)),
    map:(x,a,b,c,d)=>c+(d-c)*(x-a)/(b-a)
});
for(const name of ['architecture.js','opening.js','sketch.js'])vm.runInContext(fs.readFileSync(name,'utf8'),ctx,{filename:name});
const run=code=>vm.runInContext(code,ctx);
run(`
dock={x:-3,start:40,end:50,width:3,top:-2.4,startY:-2};
arrivalBoatEntity={setAttribute(name,value){this[name]=value}};
let player={};
world={setUserPosition(x,y,z){player={x,y,z}},getUserPosition(){return player},add(box){boxes.push(box)}};
applyArchitectureMaterial=()=>{};
configureArrivalBoat(2.4,6,1);
world.setUserPosition(boatDeck.x+.25,boatDeck.y+playerEyeHeight,boatDeck.z-.5);
`);
assert(Math.abs(run('boatDeck.z')-66.15)<1e-8);
assert.equal(run('boatDeck.bridge'),null);
run('updateBoatArrival(player,10000)');
assert(Math.abs(run('boatDeck.z')-66.15)<1e-8);
run('boatArrival.started=0');
assert.equal(run('boxes.length'),0);
assert(run('boatBlocksMove(player,boatDeck.x-boatDeck.width,boatDeck.z)'));
assert(run('boatBlocksMove(player,boatDeck.x+boatDeck.width,boatDeck.z)'));
assert(run('boatBlocksMove(player,boatDeck.x,boatDeck.z+4)'));
assert(run('boatBlocksMove(player,boatDeck.x,boatDeck.z-4)'));
assert(!run('boatBlocksMove(player,boatDeck.x,boatDeck.z)'));
assert.equal(run('testTowerMove(player,boatDeck.x,boatDeck.z+4,false)'),null);
run('updateBoatArrival(player,boatArrivalDuration/2)');
assert(Math.abs(run('boatDeck.z')-57.15)<1e-8);
assert(Math.abs(run('player.z-boatDeck.z')+.5)<1e-8);
assert(Math.abs(run('player.x-boatDeck.x')-.25)<1e-8);
assert.equal(run('boatDeck.bridge'),null);
run('updateBoatArrival(player,boatArrivalDuration)');
assert.equal(run('boatArrival.docked'),true);
assert(Math.abs(run('boatDeck.z')-48.15)<1e-8);
assert.equal(boxes.length,1);
assert.equal(boxes[0].opts.opacity,undefined);
assert(run('onBoatBridge(boatDeck.bridge.left,boatDeck.z)'));
assert(!run('boatBlocksMove(player,boatDeck.bridge.left,boatDeck.z)'));
assert(run('boatBlocksMove(player,boatDeck.bridge.left,boatDeck.z+1.1) === !onBoatDeck(boatDeck.bridge.left,boatDeck.z+1.1)'));
assert(run('boatBlocksMove(player,boatDeck.x-2,boatDeck.z)'));
run('world.setUserPosition(boatDeck.bridge.right-.05,boatDeck.y+playerEyeHeight,boatDeck.z)');
assert(!run('boatBlocksMove(player,dock.x,boatDeck.z)'));
assert(run('boatBlocksMove(player,boatDeck.bridge.left-.5,boatDeck.z+3)'));
assert.equal(run('walkingSurface(boatDeck.x,boatDeck.z)'),-2.4);
run('updateBoatArrival(player,boatArrivalDuration+1000)');
assert.equal(boxes.length,1);
console.log('PASS: moving boat carries player, four safe hull boundaries, plank only after arrival and dock exit');

// The uploaded boat has a narrower bow and stern, and a raised gangway.
run('boatDeck=null;boatArrival=null;configureArrivalBoat(34.845/77.616*6,6,22.164/77.616*6,scannedBoatOptions);boatArrival.started=0;world.setUserPosition(boatDeck.x,boatDeck.y+playerEyeHeight,boatDeck.z+boatDeck.spawnOffsetZ)');
assert(run('onBoatDeck(boatDeck.x,boatDeck.z+boatDeck.spawnOffsetZ)'));
assert(!run('onBoatDeck(boatDeck.x+boatDeck.width*.49,boatDeck.z+boatDeck.length*.49)'));
assert(run('boatBlocksMove(player,boatDeck.x+boatDeck.width*.49,boatDeck.z+boatDeck.length*.49)'));
run('updateBoatArrival(player,boatArrivalDuration)');
assert(Math.abs(run('boatDeck.bridge.z-boatDeck.z')+1.5)<1e-9);
assert(run('boatDeck.bridge.z+boatDeck.bridge.halfDepth<=dock.end'));
assert(Math.abs(run('boatDeck.z-(dock.end-.15)'))<1e-9);
// Rotated model's front bench occupies z=-.90 to -.50; keep the gangway clear.
assert(run('boatDeck.bridge.z+boatDeck.bridge.halfDepth<boatDeck.z-.90'));
assert(run('boatDeck.bridge.z-boatDeck.bridge.halfDepth>boatDeck.z-2.0'));
assert(Math.abs(run('player.z-boatDeck.z')-1)<1e-9);
assert(run('onBoatDeck(boatDeck.bridge.left,boatDeck.bridge.z)'));
assert(!run('boatBlocksMove(player,boatDeck.bridge.left,boatDeck.bridge.z)'));
assert(Math.abs(run('walkingSurface(boatDeck.bridge.left,boatDeck.bridge.z)-boatDeck.y'))<1e-9);
assert(Math.abs(run('boatDeck.y-dock.top')-.04)<1e-9);
assert(run('onBoatBridge(boatDeck.bridge.left,boatDeck.bridge.z+.37)'));
assert(!run('onBoatBridge(boatDeck.bridge.left,boatDeck.bridge.z+.39)'));
assert.equal(boxes.length,4);
assert(boxes[1].opts.rotationZ>0 && boxes[2].opts.rotationZ===0 && boxes[3].opts.rotationZ<0);
assert(boxes.slice(1).every(box=>box.opts.solid===false));
assert(run('walkingSurface(boatDeck.x+boatDeck.hullWidth*.45,boatDeck.bridge.z)>boatDeck.y+.85'));
assert(Math.abs(run('walkingSurface(boatDeck.bridge.right,boatDeck.bridge.z)-dock.top'))<1e-9);
// At every small movement step across the plank, the support must follow the gentle slope.
assert(run('(()=>{const z=boatDeck.bridge.z;let x=boatDeck.x;while(x<dock.x){const next=Math.min(x+.06,dock.x);const y=walkingSurface(x,z);if(boatBlocksMove({x,y:y+playerEyeHeight,z},next,z)||Math.abs(walkingSurface(next,z)-y)>.05)return false;x=next;}return true;})()'));
assert(run('boatBlocksMove(player,boatDeck.x-boatDeck.width,boatDeck.z+1)'));
run('world.setUserPosition(boatDeck.bridge.right-.05,walkingSurface(boatDeck.bridge.right-.05,boatDeck.bridge.z)+playerEyeHeight,boatDeck.bridge.z)');
assert(!run('boatBlocksMove(player,dock.x,boatDeck.bridge.z)'));
console.log('PASS: hull-specific taper, raised gangway over gunwale and unobstructed dock-side exit');

// The uploaded model shares a BLEND material across its hull and seats.
// Test alpha-cutout depth settings without replacing original texture maps.
run("let sharedWood={transparent:true,depthWrite:false,opacity:1,map:{wood:true},normalMap:{detail:true}};let otherWood={transparent:true,depthWrite:false};let originalTexture=sharedWood.map;let originalNormal=sharedWood.normalMap;fixBoatDepthRendering({traverse(cb){cb({isMesh:true,material:sharedWood});cb({isMesh:true,material:[sharedWood,otherWood]});}})");
assert(run('!sharedWood.transparent && sharedWood.depthTest && sharedWood.depthWrite && sharedWood.alphaTest===.5 && sharedWood.needsUpdate'));
assert(run('!otherWood.transparent && otherWood.depthWrite'));
assert(run('sharedWood.map===originalTexture && sharedWood.normalMap===originalNormal'));
console.log('PASS: opaque boat depth ordering with alpha cutouts and original texture maps');
