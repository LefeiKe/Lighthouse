// Run with: node tests/check-background-music.js
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
let now=0;
const media=[];
class MockAudio{
    constructor(file){this.file=file;this.paused=true;this.currentTime=0;this.volume=0;media.push(this);}
    play(){this.paused=false;return Promise.resolve();}
    pause(){this.paused=true;}
}
const context=vm.createContext({Audio:MockAudio,performance:{now:()=>now},document:{hidden:false},
    openingStartedAt:0,openingCinematicComplete:false,boatArrival:{docked:false},
    finalBossState:'waiting',finalOrvilleSeen:false,world:null,combatBattle:null});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../backgroundMusic.js'),'utf8'),context);
const run=code=>vm.runInContext(code,context);
for(const file of run('Object.values(backgroundMusicTracks).map(t=>t.file)')){
    assert(file.startsWith('audio/'));
    assert(fs.existsSync(path.join(__dirname,'..',file)),file+' must exist');
}
async function tick(count){
    for(let i=0;i<count;i++){now+=50;run('updateBackgroundMusic()');await Promise.resolve();}
}
(async()=>{
    await tick(65);
    assert.equal(media.length,1);
    assert.equal(media[0].volume,.24);
    run('openingCinematicComplete=true;boatArrival.docked=true');
    await tick(50);
    assert.equal(media[0].volume,0);
    assert.equal(media[0].paused,true);
    run("finalBossState='orvilleDialogue'");
    await tick(65);
    assert.equal(media.length,1);
    assert.equal(media[0].volume,.24);
    run("finalBossState='orvilleDeparting'");
    await tick(50);
    assert.equal(media[0].paused,true);
    run("finalBossState='fight'");
    await tick(65);
    assert.match(media[1].file,/buccaneer/);
    assert.equal(media[1].volume,.38);
    run("finalBossState='fall'");
    await tick(65);
    assert.equal(media[1].paused,true);
    assert.match(media[2].file,/tim_kulig/);
    assert.equal(media[2].volume,.45);
    run("finalBossState='fallComic'");
    await tick(3);
    assert.equal(media.length,3);
    run("finalBossState='ghostEnding'");
    await tick(3);
    assert.equal(media.length,3);
    run("finalBossState='reason'");
    await tick(65);
    assert.match(media[3].file,/lux-aeterna/);
    assert.equal(media[3].volume,.30);
    assert.equal(media[2].paused,true);
    run('document.hidden=true;updateBackgroundMusic()');
    assert.equal(media[3].paused,true);
    assert.equal(media[3].volume,0);
    run('document.hidden=false');
    await tick(65);
    assert.equal(media[3].volume,.30);
    assert.equal(run("chooseBackgroundMusic('waiting',false,true)"),'piano');
    assert.equal(run("chooseBackgroundMusic('retry',false,false)"),null);
    run("finalBossState='waiting';combatBattle={arena:true,boss:false}");
    await tick(65);
    assert.match(media[4].file,/buccaneer/);
    assert.equal(media[4].volume,.19);
    run('combatBattle=null');
    await tick(50);
    assert.equal(media[4].paused,true);
    assert.equal(run("chooseBackgroundMusic('fight',false,false,true)"),'battle');
    console.log('Background music scene selection, fades, and tab visibility passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
