// Recorded effects, decoded once through the existing weather AudioContext.
// All source recordings and transformations are documented in AUDIO_CREDITS.md.
const gameAudioBuffers=new Map();
const gameAudioNames=['key-insert','door-push','bookflip','wooden-click','goo-whoosh','monster-growl','monster-breath','distant-snore',
    ...['stairs','floor','sand','chop'].flatMap(name=>Array.from({length:6},(_,i)=>name+'-'+(i+1)))];
let gameAudioLoading=false,monsterBreathVoice=null,monsterSnoreVoice=null,nextMonsterSnore=null;
let walkingSoundDistance=0,lastWalkingSoundTime=-Infinity,lastWalkingSoundSurface=null;
const lastGameVariant=new Map();
const footstepFallbacks=new Map();
let lastFootstepAttempt=-Infinity;

function loadGameAudio(context){
    if(gameAudioLoading)return;
    gameAudioLoading=true;
    for(const name of gameAudioNames){
        fetch('audio/'+name+'.mp3').then(response=>{
            if(!response.ok)throw new Error('Audio unavailable: '+name);
            return response.arrayBuffer();
        }).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>gameAudioBuffers.set(name,buffer)).catch(error=>console.warn('Could not decode game audio:',name,error));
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

// Keep interaction feedback quiet and separate from physical sound effects.
const interactionMedia=new Map();
function playInteractionSound(name,volume){
    if(document.hidden)return;
    if(playGameSound(name,volume))return;
    if(typeof Audio==='undefined')return;
    if(!interactionMedia.has(name)){
        const media=new Audio('audio/'+name+'.mp3');
        media.preload='auto';interactionMedia.set(name,media);
    }
    const media=interactionMedia.get(name);
    media.volume=Math.min(1,volume);
    try{media.currentTime=0;media.play().catch(()=>{});}catch(_){}
}
function playInteractionClick(){playInteractionSound('wooden-click',.18);}
function playClickableControlSound(event){
    if(event.button!==undefined && event.button!==0)return;
    const control=event.target?.closest?.('button:not([disabled]), a[href], [role="button"]:not([aria-disabled="true"])');
    if(control && control.id!=='arrivalWake')playInteractionClick();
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
    const choices=Array.from({length:6},(_,i)=>i+1);
    const ready=choices.filter(i=>gameAudioBuffers.has(group+'-'+i));
    const pool=ready.length?ready:choices;
    const variations=pool.filter(i=>i!==previous);
    const options=variations.length?variations:pool;
    const i=options[Math.floor(Math.random()*options.length)];
    lastGameVariant.set(group,i);
    const name=group+'-'+i;
    const voice=playGameSound(name,volume,rate);
    if(voice || group==='chop' || typeof Audio==='undefined' || document.hidden)return voice;
    // Some embedded previews restrict fetch/decode but still allow local media.
    // Use the same recorded step through a reusable media element in that case.
    if(!footstepFallbacks.has(name)){
        const media=new Audio('audio/'+name+'.mp3');
        media.preload='auto';
        footstepFallbacks.set(name,media);
    }
    const media=footstepFallbacks.get(name);
    media.volume=Math.min(1,volume);
    media.playbackRate=rate;
    try{media.currentTime=0;media.play().catch(()=>{});return media;}catch(_){return null;}
}

function walkingAudioSurface(position,onStairs,inside){
    if(onStairs)return 'stairs';
    // Outdoor recording also covers the boat, dock and ground floor.
    if(inside && position.y-playerEyeHeight>=7.5)return 'floor';
    return 'sand';
}

function walkingAudioVolume(surface,position,inside){
    const base=(surface==='stairs'?.76:.91)*.7;
    if(inside || position.y>=7)return base;
    const peaceful=typeof finalBossIsPeaceful==='function' && finalBossIsPeaceful();
    const storm=peaceful?1-(typeof peacefulDawnAmount==='function'?peacefulDawnAmount():1):1;
    return base*(1-.2*Math.max(0,Math.min(1,storm)));
}

function updateWalkingAudio(distance,position,onStairs,inside){
    if(distance<=.0005 || document.hidden)return;
    const surface=walkingAudioSurface(position,onStairs,inside),now=millis();
    // Normal walking matches the animation; stairs use shorter steps.
    const stride=surface==='stairs'?1.8:2.6;
    if(now-lastWalkingSoundTime>850 || surface!==lastWalkingSoundSurface)walkingSoundDistance=stride;
    walkingSoundDistance+=distance;
    if(walkingSoundDistance<stride || now-lastWalkingSoundTime<180 || now-lastFootstepAttempt<120)return;
    lastFootstepAttempt=now;
    const volume=walkingAudioVolume(surface,position,inside);
    const voice=playGameVariant(surface,volume,(surface==='stairs'?1.18:1.38)+Math.random()*.12);
    // If audio is still loading, leave the stride ready for the next attempt.
    if(!voice)return;
    walkingSoundDistance%=stride;
    lastWalkingSoundTime=now;lastWalkingSoundSurface=surface;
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
