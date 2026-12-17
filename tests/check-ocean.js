const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx=vm.createContext({Math,millis:()=>2000});
vm.runInContext(fs.readFileSync('sketch.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
const {vertices,uv,indices,segments,stride,repeats}=run('oceanMeshData()');
assert.equal(vertices.length,(segments+1)*stride*3);
assert.equal(indices.length,segments*(stride-1)*6);
assert(Number.isInteger(repeats));
const point=(i,j)=>vertices.slice((i*stride+j)*3,(i*stride+j)*3+3);
const tex=(i,j)=>uv.slice((i*stride+j)*2,(i*stride+j)*2+2);
// A full revolution joins at matching positions and whole texture repeats.
for(let j=0;j<stride;j++){
    assert.deepStrictEqual(point(0,j),point(segments,j));
    assert.equal(tex(segments,j)[0]-tex(0,j)[0],repeats);
    assert.equal(tex(segments,j)[1],tex(0,j)[1]);
}
// Constant V traces the real, irregular shoreline, not a straight plane.
for(let i=0;i<segments;i++){
    const angle=2*Math.PI*i/segments;
    const shore=run('islandRadius*coastScale('+angle+')');
    for(const [j,distance] of [[0,-4],[1,0],[2,8],[3,18]]){
        const [x,y,z]=point(i,j);
        assert(Math.abs(Math.hypot(x,z)-shore-distance)<1e-9);
        assert.equal(tex(i,j)[1],distance/8);
        assert.equal(y,run('oceanY+.01'));
    }
    assert(Math.abs(Math.hypot(point(i,stride-1)[0],point(i,stride-1)[2])-460)<1e-9);
}
// The geometry faces upward and wave lines travel inward when time changes.
const a=point(0,1),b=point(1,1),c=point(0,2);
assert((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0);
run('let offsets=[];ocean={getObject3D(){return {material:{map:{offset:{set(u,v){offsets.push([u,v])}}},normalMap:{offset:{set(u,v){offsets.push([u,v])}}}}}}};updateOcean()');
assert.deepStrictEqual(Array.from(run('offsets'),x=>Array.from(x)),[[.008,.024],[-.012,.036]]);
console.log('PASS: coastline-aligned water, seamless full circle, upward faces and shoreward animation');
