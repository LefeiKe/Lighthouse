const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const sketch=fs.readFileSync('sketch.js','utf8');
const ghosts=fs.readFileSync('ghosts.js','utf8');
const progression=fs.readFileSync('progression.js','utf8');
assert(!fs.existsSync('developer.js'));
for(const source of [html,sketch,ghosts,progression]){
    assert(!/developerMode|developerStage|developerSpawn|selectedDeveloperStage|setDeveloperMode|developer\.js/.test(source));
}
assert(html.includes('Click to open your eyes.'));
const ctx=vm.createContext({Math,window:{location:{search:'?dev=1&stage=boss'}},URLSearchParams});
for(const f of ['architecture.js','opening.js','ghosts.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);
assert(run('openingStartedAt===null && !openingCinematicComplete && !hasKey && !doorUnlocked && guardianLevel===0'));
assert(run('guardianLevel=1;guardianBlocksMove({x:stairLeft,y:13.45,z:-2.6},stairLeft,-2.8,12,true)'));
assert(sketch.includes('world.setUserPosition(boatDeck.x,boatDeck.y+playerEyeHeight,boatDeck.z+(boatDeck.spawnOffsetZ||0))'));
assert(sketch.includes('updateOpeningCinematic()'));
console.log('PASS: full opening by default, no stage-jump UI or URL bypass, active staircase barriers');
