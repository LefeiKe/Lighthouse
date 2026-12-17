const fs=require('fs'),vm=require('vm'),assert=require('assert');
const elements={},flights=[];
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('sewing.css','utf8');
assert(/id="inventoryHUD" hidden/.test(html));
assert(css.includes('#inventoryHUD[hidden], .inventory-slot[hidden] {display:none}'));
function el(id){
    const classes=new Set();
    return elements[id]??={
        hidden:true,dataset:{},style:{},attrs:{},
        classList:{contains:c=>classes.has(c),add:(...cs)=>cs.forEach(c=>classes.add(c)),remove:c=>classes.delete(c)},
        setAttribute(k,v){this.attrs[k]=v},
        getBoundingClientRect(){return {left:20,top:20,width:this.hidden?0:52,height:52}}
    };
}
const ctx=vm.createContext({document:{getElementById:el,documentElement:{clientWidth:1000,clientHeight:800},
    createElement(){let finish;const finished=new Promise(resolve=>finish=resolve);return {
        style:{},animate(){return {finished}},finish,remove(){this.removed=true}
    }},body:{appendChild(f){flights.push(f)}}
},setTimeout:()=>{}});
vm.runInContext(fs.readFileSync('teddyWorkshop.js','utf8'),ctx);
const run=code=>vm.runInContext(code,ctx);
(async()=>{
    for(const item of ['key','teddy','scarf','blanket'])assert(new RegExp('id="inventory-'+item+'" class="inventory-slot" hidden').test(html));
    assert(el('inventoryHUD').hidden);
    run("inventoryAcquire('key',{left:400,top:300,width:72,height:72})");
    assert(!el('inventoryHUD').hidden);
    assert(!el('inventory-key').hidden);
    assert(el('inventory-key').classList.contains('arriving'));
    assert(!el('inventory-key').classList.contains('owned'));
    assert(el('inventory-teddy').hidden && el('inventory-scarf').hidden && el('inventory-blanket').hidden);
    assert(flights[0].className.includes('inventory-object'));
    assert.equal(flights[0].style.backgroundPosition,'0 0');
    run("inventoryAcquire('key');inventoryMarkKeyUsed()");
    assert.equal(flights.length,1);
    flights[0].finish();await Promise.resolve();
    assert(el('inventory-key').classList.contains('owned'));
    assert(!el('inventory-key').classList.contains('arriving'));
    assert.equal(el('inventory-key').attrs['aria-label'],'Lighthouse key (used)');
    for(const [i,item,pos] of [[1,'teddy','100% 100%'],[2,'scarf','50% 0'],[3,'blanket','100% 0']]){
        run("inventoryAcquire('"+item+"')");
        assert(!el('inventory-'+item).hidden);
        assert.equal(flights[i].style.backgroundPosition,pos);
        assert.equal(flights[i].className.includes('teddy-sprite'),item==='teddy');
        flights[i].finish();await Promise.resolve();
        assert(el('inventory-'+item).classList.contains('owned'));
    }
    console.log('PASS: no initial HUD, reveal one slot per acquisition, all four item flights, duplicate prevention and used-key state');
})().catch(e=>{console.error(e);process.exitCode=1});
