const fs=require('fs'), vm=require('vm'), assert=require('assert');
const ctx=vm.createContext({Math,Array});
vm.runInContext(fs.readFileSync('teddyWorkshop.js','utf8'),ctx);
function evaluate(expr){return JSON.parse(vm.runInContext('JSON.stringify('+expr+')',ctx));}
const row=(values,dir)=>evaluate('sewingSlide('+JSON.stringify([...values,...Array(20).fill(0)])+','+JSON.stringify(dir)+').slice(0,5)');
assert.deepStrictEqual(row([1,1,1,1,0],'left'),[2,2,0,0,0]);
assert.deepStrictEqual(row([1,1,2,0,0],'left'),[2,2,0,0,0]); // merged tiles cannot immediately merge again
assert.deepStrictEqual(row([5,5,0,0,0],'right'),[0,0,0,0,6]);
assert.strictEqual(evaluate('sewingCanMove(Array.from({length:25},(_,i)=>(i%2)+1))'),false);
assert.deepStrictEqual(evaluate('sewingSlide([1,...Array(4).fill(0),1,...Array(19).fill(0)],"up").slice(0,5)'),[2,0,0,0,0]);
console.log('PASS: directional merge, no double merges, final stage, stuck board and vertical movement');
