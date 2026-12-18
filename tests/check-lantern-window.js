const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx=vm.createContext({Math});
vm.runInContext(fs.readFileSync('architecture.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
assert(run('Math.abs(Math.atan2(-17,8)-((lanternBrokenBay+.5)*Math.PI/4-2*Math.PI))<Math.PI/8'));
for(let i=0;i<8;i++){
    const angle=(i+.5)*Math.PI/4,r=8*Math.cos(Math.PI/8);
    const x=Math.cos(angle),z=Math.sin(angle);
    const from={x:x*(r-.28),z:z*(r-.28),y:42.15};
    const to={x:x*(r-.20),z:z*(r-.20)};
    assert.equal(run(`lanternWindowBlocksMove(${JSON.stringify(from)},${to.x},${to.z})`),i!==6);
    const back={x:x*(r+.28),z:z*(r+.28),y:42.15};
    assert.equal(run(`lanternWindowBlocksMove(${JSON.stringify(back)},${x*(r+.20)},${z*(r+.20)})`),i!==6);
}
console.log('PASS: seven solid glass bays, one passable shattered window facing the body, in both directions');
