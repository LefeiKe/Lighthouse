const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx=vm.createContext({Math,millis:()=>0,URLSearchParams,window:{location:{search:""}}});
for(const f of ['architecture.js','ghosts.js','friendlyGhosts.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
run('const hannah={config:friendlySpriteSheets.hannah,withScarf:true,texture:{offset:{set(x,y){this.x=x;this.y=y}}}}');
assert.deepEqual(JSON.parse(run('JSON.stringify([0,200,400,600].map(t=>ghostSpriteFrame(hannah,t)))')),
    [{x:1/3,y:1-2/3},{x:2/3,y:1-2/3},{x:0,y:0},{x:1/3,y:0}]);
run('removeKeeperScarf({sprite:hannah})');
assert(run('!hannah.withScarf && hannah.texture.offset.x===0 && hannah.texture.offset.y===1-1/3'));
assert(run('friendlySpriteSheets.seal.frames.join(",")==="0,1,2,3" && friendlySpriteSheets.orville.cols===4'));
for(const [name,cols,rows] of [['hannah',3,3],['seal',4,2],['orville',4,1],['boy',4,3]]){
    const path='images/'+name+'_ghost_spritesheet.png',png=fs.readFileSync(path);
    assert.equal(png.readUInt32BE(16)%cols,0);assert.equal(png.readUInt32BE(20)%rows,0);
    assert(fs.readFileSync('index.html','utf8').includes(path));
}
console.log('PASS: Hannah wears scarf frames 4–7 before gift, then frames 0–3; seal, Orville and boy sheets registered');
