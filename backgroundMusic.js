// Scene-driven background music. Independent from positional effects and dialogue.
const backgroundMusicTracks = {
    piano: {file:'sounds/leberch-background-piano-loop-589657.mp3', volume:.24},
    battle: {file:'sounds/melodyayresgriffiths-buccaneer-swashbuckler-pirate-instrumental-high-seas-adventure-132858.mp3', volume:.38},
    guardian: {file:'sounds/melodyayresgriffiths-buccaneer-swashbuckler-pirate-instrumental-high-seas-adventure-132858.mp3', volume:.19},
    peace: {file:'sounds/lux-aeterna-ghost-ambient-music-567683.mp3', volume:.30},
    ghost: {file:'sounds/tim_kulig_free_music-ancient-basement-136671.mp3', volume:.45}
};
const backgroundMusicVoices = new Map();
let backgroundMusicReady=false, backgroundMusicLastTick=0;

// Keep the music linked to the story, rather than restarting it every frame.
function chooseBackgroundMusic(state, opening, orvilleNearby, guardianBattle=false){
    if(['reason','peaceComic','peacefulEnding'].includes(state))return 'peace';
    if(['fall','fallComic','ghostWake','ghostEnding'].includes(state))return 'ghost';
    if(state==='fight')return 'battle';
    if(guardianBattle)return 'guardian';
    if(state==='orvilleDialogue' || (state==='waiting' && orvilleNearby))return 'piano';
    if(state==='waiting' && opening)return 'piano';
    return null;
}

function currentBackgroundMusic(){
    const opening=openingStartedAt!==null &&
        (!openingCinematicComplete || (boatArrival && !boatArrival.docked));
    let nearby=false;
    if(finalBossState==='waiting' && finalOrvilleSeen && world){
        const p=world.getUserPosition();
        nearby=Math.abs(p.y-playerEyeHeight-finalRoomY)<1.5 &&
            Math.hypot(p.x-finalOrvilleAnchor.x,p.z-finalOrvilleAnchor.z)<12;
    }
    const guardianBattle=Boolean(combatBattle?.arena && !combatBattle.boss);
    return chooseBackgroundMusic(finalBossState,opening,nearby,guardianBattle);
}

function startBackgroundMusicVoice(voice, retry=false){
    if(voice.pending || !voice.media.paused || (voice.blocked && !retry))return;
    voice.pending=true;
    voice.blocked=false;
    try{
        Promise.resolve(voice.media.play()).then(()=>{
            voice.pending=false;
            if(document.hidden)voice.media.pause();
        }).catch(error=>{
            voice.pending=false;
            voice.blocked=true;
            console.warn('Background music playback failed:', voice.media.src, error);
        });
    }catch(_){
        voice.pending=false;
        voice.blocked=true;
    }
}

function updateBackgroundMusic(retry=false){
    const now=performance.now();
    const dt=Math.min(.15,Math.max(0,(now-backgroundMusicLastTick)/1000));
    backgroundMusicLastTick=now;
    const selected=document.hidden?null:currentBackgroundMusic();
    // Load only tracks that are actually needed in a given playthrough.
    if(selected && !backgroundMusicVoices.has(selected)){
        const track=backgroundMusicTracks[selected];
        const media=new Audio(track.file);
        media.preload='auto';
        media.loop=true;
        media.volume=0;
        backgroundMusicVoices.set(selected,{media,level:0,pending:false,blocked:false,resume:false});
    }
    for(const [name,voice] of backgroundMusicVoices){
        if(document.hidden){
            voice.resume=voice.resume || !voice.media.paused || voice.pending;
            voice.media.pause();
            voice.media.volume=0;
            voice.level=0;
            continue;
        }
        const track=backgroundMusicTracks[name];
        const active=name===selected;
        const target=active?track.volume:0;
        if(active)startBackgroundMusicVoice(voice,retry || voice.resume);
        voice.resume=false;
        // Linear ramps of 2.8 seconds in and 2.2 seconds out, independent
        // of frame rate (including the comic and ending panels).
        const step=track.volume*dt/(active?2.8:2.2);
        if(active && (voice.pending || voice.media.paused))voice.level=0;
        else if(voice.level<target)voice.level=Math.min(target,voice.level+step);
        else voice.level=Math.max(target,voice.level-step);
        voice.media.volume=voice.level;
        if(!active && voice.level===0 && !voice.pending){
            voice.media.pause();
            // Re-entering a scene starts its theme at the beginning.
            if(voice.media.currentTime)voice.media.currentTime=0;
        }
    }
}

function setupBackgroundMusic(){
    if(backgroundMusicReady)return;
    backgroundMusicReady=true;
    backgroundMusicLastTick=performance.now();
    // Browser autoplay rules can block the opening until gameplay input.
    // Retry directly inside the existing click/key gesture, without a new UI.
    const unlock=()=>updateBackgroundMusic(true);
    window.addEventListener('pointerdown',unlock,true);
    window.addEventListener('keydown',unlock,true);
    window.addEventListener('click',unlock,true);
    document.addEventListener('visibilitychange',()=>updateBackgroundMusic(!document.hidden));
    setInterval(updateBackgroundMusic,50);
}
