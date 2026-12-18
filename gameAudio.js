// Recorded effects, decoded once through the existing weather AudioContext.
// All source recordings and transformations are documented in AUDIO_CREDITS.md.
const gameAudioBuffers=new Map();
const gameAudioNames=['key-insert','door-push','page-turn','goo-whoosh','monster-growl','monster-breath','distant-snore',
    ...['stairs','floor','sand','chop'].flatMap(name=>Array.from({length:6},(_,i)=>name+'-'+(i+1)))];
let gameAudioLoading=false,monsterBreathVoice=null,monsterSnoreVoice=null,nextMonsterSnore=null;
let walkingSoundDistance=0,lastWalkingSoundTime=-Infinity,lastWalkingSoundSurface=null;
const lastGameVariant=new Map();

function loadGameAudio(context){
    if(gameAudioLoading)return;
    gameAudioLoading=true;
    for(const name of gameAudioNames){
        fetch('audio/'+name+'.mp3').then(response=>{
            if(!response.ok)throw new Error('Audio unavailable: '+name);
            return response.arrayBuffer();
        }).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>gameAudioBuffers.set(name,buffer)).catch(()=>{});
    }
}

function playGameSound(name,volume=1,rate=1,loop=false){
    const context=coastalAudio?.context,buffer=gameAudioBuffers.get(name);
    if(!context || context.state!=='running' || !buffer || document.hidden)return null;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;
    gain.gain.value=volume;
    source.connect(gain);gain.connect(context.destination);
    const voice={source,gain,context};
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start();
    return voice;
}

function stopGameVoice(voice,fade=.25){
    if(!voice)return;
    const {context,source,gain}=voice,now=context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,Math.max(.01,fade/4));
    try{source.stop(now+fade);}catch(_){}
}

function playGameVariant(group,volume=1,rate=1){
    const previous=lastGameVariant.get(group);
    let i=1+Math.floor(Math.random()*6);
    if(i===previous)i=i%6+1;
    lastGameVariant.set(group,i);
    return playGameSound(group+'-'+i,volume,rate);
}

function walkingAudioSurface(position,onStairs,inside){
    if(onStairs)return 'stairs';
    if(inside || onBoatDeck(position.x,position.z) || onBoatBridge(position.x,position.z) || onDockDeck(position.x,position.z))return 'floor';
    return 'sand';
}

function updateWalkingAudio(distance,position,onStairs,inside){
    if(distance<=.0005 || document.hidden)return;
    const surface=walkingAudioSurface(position,onStairs,inside),now=millis();
    // Same 2.6-unit stride as the walking animation, using actual accepted
    // displacement rather than keys; hitting a wall or teleporting is silent.
    if(now-lastWalkingSoundTime>850 || surface!==lastWalkingSoundSurface)walkingSoundDistance=2.6;
    walkingSoundDistance+=distance;
    if(walkingSoundDistance<2.6 || now-lastWalkingSoundTime<180)return;
    walkingSoundDistance%=2.6;
    lastWalkingSoundTime=now;lastWalkingSoundSurface=surface;
    const volume=surface==='sand'?.7:1.15;
    playGameVariant(surface,volume,(surface==='stairs'?1.18:1.38)+Math.random()*.12);
}

function monsterAudioMode(state,position,inside,bossFight,blocked=false){
    if(blocked)return 'none';
    if(['creatureWaiting','creatureDialogue','choice','fight','retry'].includes(state)){
        if(bossFight || Math.abs(position.y-playerEyeHeight-finalRoomY)<2.2 && Math.hypot(position.x,position.z)<13)return 'awake';
    }
    if(['waiting','orvilleDialogue','orvilleDeparting'].includes(state) && inside &&
        position.y-playerEyeHeight>=8 && position.y-playerEyeHeight<finalRoomY+1)return 'distant';
    return 'none';
}

function updateMonsterAudio(position){
    const context=coastalAudio?.context;
    if(!context)return;
    if(!gameAudioLoading)loadGameAudio(context);
    const blocked=document.hidden || context.state!=='running' || !openingCinematicComplete ||
        guardianTransitionActive() || (combatActive() && !combatBattle?.boss);
    const mode=monsterAudioMode(finalBossState,position,playerInside,Boolean(combatBattle?.boss),blocked);
    const now=context.currentTime;
    if(mode==='awake'){
        if(!monsterBreathVoice)monsterBreathVoice=playGameSound('monster-breath',.65,1,true);
        if(monsterBreathVoice)monsterBreathVoice.gain.gain.setTargetAtTime(combatBattle?.boss ? .52 : .65,now,.2);
    }else if(monsterBreathVoice){
        stopGameVoice(monsterBreathVoice,.35);monsterBreathVoice=null;
    }
    if(mode==='distant'){
        // Slowly grows louder upstairs; long random gaps keep the source ambiguous.
        const presence=Math.max(.12,Math.min(1,(position.y-playerEyeHeight-6)/30));
        if(nextMonsterSnore===null)nextMonsterSnore=now+3+Math.random()*5;
        if(now>=nextMonsterSnore){
            monsterSnoreVoice=playGameSound('distant-snore',.24*presence,.95+Math.random()*.07);
            nextMonsterSnore=now+20+Math.random()*22;
        }
    }else{
        if(monsterSnoreVoice)stopGameVoice(monsterSnoreVoice,.3);
        monsterSnoreVoice=null;nextMonsterSnore=null;
    }
}
