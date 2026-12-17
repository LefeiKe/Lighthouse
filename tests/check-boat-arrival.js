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
boatArrival.started=0;
world.setUserPosition(boatDeck.x+.25,boatDeck.y+playerEyeHeight,boatDeck.z-.5);
`);
assert.equal(run('boatDeck.z'),65.3);
assert.equal(run('boatDeck.bridge'),null);
assert.equal(run('boxes.length'),0);
assert(run('boatBlocksMove(player,boatDeck.x-boatDeck.width,boatDeck.z)'));
assert(run('boatBlocksMove(player,boatDeck.x+boatDeck.width,boatDeck.z)'));
assert(run('boatBlocksMove(player,boatDeck.x,boatDeck.z+4)'));
assert(run('boatBlocksMove(player,boatDeck.x,boatDeck.z-4)'));
assert(!run('boatBlocksMove(player,boatDeck.x,boatDeck.z)'));
assert.equal(run('testTowerMove(player,boatDeck.x,boatDeck.z+4,false)'),null);
run('updateBoatArrival(player,boatArrivalDuration/2)');
assert(Math.abs(run('boatDeck.z')-56.3)<1e-8);
assert(Math.abs(run('player.z-boatDeck.z')+.5)<1e-8);
assert(Math.abs(run('player.x-boatDeck.x')-.25)<1e-8);
assert.equal(run('boatDeck.bridge'),null);
run('updateBoatArrival(player,boatArrivalDuration)');
assert.equal(run('boatArrival.docked'),true);
assert.equal(run('boatDeck.z'),47.3);
assert.equal(boxes.length,2);
assert(run('onBoatBridge(boatDeck.bridge.left,boatDeck.z)'));
assert(!run('boatBlocksMove(player,boatDeck.bridge.left,boatDeck.z)'));
assert(run('boatBlocksMove(player,boatDeck.bridge.left,boatDeck.z+1.1) === !onBoatDeck(boatDeck.bridge.left,boatDeck.z+1.1)'));
assert(run('boatBlocksMove(player,boatDeck.x-2,boatDeck.z)'));
run('world.setUserPosition(boatDeck.bridge.right-.05,boatDeck.y+playerEyeHeight,boatDeck.z)');
assert(!run('boatBlocksMove(player,dock.x,boatDeck.z)'));
assert(run('boatBlocksMove(player,boatDeck.bridge.left-.5,boatDeck.z+3)'));
assert.equal(run('walkingSurface(boatDeck.x,boatDeck.z)'),-2.4);
run('updateBoatArrival(player,boatArrivalDuration+1000)');
assert.equal(boxes.length,2);
console.log('PASS: moving boat carries player, four safe hull boundaries, plank only after arrival and dock exit');
