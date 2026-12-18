// Original procedural soundscape: no downloaded music, voice recordings or new files.
// Reuses the weather AudioContext so it unlocks with the normal opening click.
let interiorSound=null;
const interiorClipCache=new Map();
let interiorApproachVoice=null,interiorSpeechVoice=null,interiorDetailVoice=null;
let interiorApproachKey=null,interiorNextApproach=0,interiorNextDetail=0;
let interiorSpeechConversation=null,interiorSpeechIndex=-1;

const interiorCharacterProfiles={
    child:{notes:[293.66,349.23,329.63],length:[.48,.55,.83],pitch:270,voice:.8},
    hannah:{notes:[145,132],length:[.65,.7],pitch:140,voice:.50},
    seal:{notes:[175,127],length:[.40,.62],pitch:155,voice:.65},
    guardian:{notes:[83,69],length:[.75,.8],pitch:85,voice:.55},
    orville:{notes:[146.83,220,196],length:[.55,.48,.8],pitch:118,voice:.70}
};

function interiorSpeakerKind(name){
    return ({Child:'child','Old keeper':'hannah',Hannah:'hannah',Seal:'seal','Vengeful spirit':'guardian',Orville:'orville'})[name]||null;
}

function interiorPresence(position,anchor,range=12){
    const dy=Math.abs(position.y-anchor.y);
    if(dy>2.5)return 0;
    const distance=Math.hypot(position.x-anchor.x,position.z-anchor.z,dy*1.6);
    const t=Math.max(0,1-distance/range);
    return t*t*(3-2*t);
}

// A short invented, wordless phrase. Additive harmonics, breath, pitch drift and
// small reflections make the cues softer than arcade-style text beeps.
function makeInteriorCharacterClip(context,kind,speech){
    const key=kind+(speech?':speech':':approach');
    if(interiorClipCache.has(key))return interiorClipCache.get(key);
    const profile=interiorCharacterProfiles[kind],rate=22050;
    const notes=speech?[profile.pitch,profile.pitch*.92,profile.pitch*1.04]:profile.notes;
    const lengths=speech?[.21,.24,.27]:profile.length;
    const gap=speech?.075:.17;
    const length=lengths.reduce((a,b)=>a+b,0)+gap*(notes.length-1)+.7;
    const buffer=context.createBuffer(1,Math.ceil(length*rate),rate),data=buffer.getChannelData(0);
    let offset=0;
    for(let n=0;n<notes.length;n++){
        const d=lengths[n],count=Math.floor(d*rate);
        const base=notes[n],start=Math.floor(offset*rate);
        let phase=0,air=0;
        for(let i=0;i<count;i++){
            const t=i/rate,u=t/d;
            const envelope=Math.pow(Math.sin(Math.PI*u),speech?1.1:.85);
            const pitch=base*(1+.018*Math.sin(t*29+n)+.045*Math.sin(Math.PI*u)-.045*u);
            phase+=2*Math.PI*pitch/rate;
            air=.87*air+.13*(Math.random()*2-1);
            let voice;
            if(kind==='orville'&&!speech){
                // A sparse, original felt-piano-like motif, not an existing song.
                voice=(Math.sin(phase)+.25*Math.sin(2.002*phase)+.09*Math.sin(3.008*phase))*Math.exp(-3.8*t);
            }else if(kind==='seal'){
                const glide=phase+.75*Math.sin(phase*.48);
                voice=.65*Math.sin(glide)+.46*Math.sin(2*glide)+.18*Math.sin(3*glide)+.18*air;
            }else if(kind==='hannah'){
                voice=(.42*Math.sin(phase)+.19*Math.sin(2*phase))*(.6+.4*Math.sin(2*Math.PI*8*t)**2)+.78*air;
            }else if(kind==='guardian'){
                voice=.37*Math.sin(phase)+.23*Math.sin(1.48*phase)+.75*air;
            }else{
                voice=.75*Math.sin(phase)+.23*Math.sin(2*phase)+.13*Math.sin(3*phase)+.23*air;
            }
            data[start+i]+=.48*voice*envelope;
        }
        offset+=d+gap;
    }
    // Two faint room reflections. Read the dry signal so there is no runaway delay.
    const dry=data.slice();
    for(const [delay,amount] of [[.09,.19],[.21,.105],[.37,.055]]){
        const n=Math.round(rate*delay);
        for(let i=n;i<data.length;i++)data[i]+=dry[i-n]*amount;
    }
    interiorClipCache.set(key,buffer);
    return buffer;
}

function makeInteriorDetail(context,kind){
    if(interiorClipCache.has(kind))return interiorClipCache.get(kind);
    const rate=22050,d=kind==='drip'?.75:1.1;
    const buffer=context.createBuffer(1,Math.floor(rate*d),rate),data=buffer.getChannelData(0);
    let phase=0,noise=0;
    for(let i=0;i<data.length;i++){
        const t=i/rate;
        noise=.88*noise+.12*(Math.random()*2-1);
        if(kind==='drip'){
            phase+=2*Math.PI*(730+380*Math.exp(-t*30))/rate;
            data[i]=.55*Math.sin(phase)*Math.exp(-t*18)*(1-Math.exp(-t*150));
        }else{
            phase+=2*Math.PI*(120+80*Math.sin(t*4))/rate;
            data[i]=.5*(noise+.22*Math.sin(phase)) * Math.sin(Math.PI*t/d)**2;
        }
    }
    const dry=data.slice(),delay=Math.floor(.15*rate);
    for(let i=delay;i<data.length;i++)data[i]+=.16*dry[i-delay];
    interiorClipCache.set(kind,buffer);return buffer;
}

function startInteriorSound(context){
    const master=context.createGain();master.gain.value=0;master.connect(context.destination);
    const noise=coastalAudio.buffer;
    const makeLayer=(lo,hi,amount,offset)=>{
        const source=context.createBufferSource();source.buffer=noise;source.loop=true;
        const high=context.createBiquadFilter(),low=context.createBiquadFilter(),gain=context.createGain();
        high.type='highpass';high.frequency.value=lo;high.Q.value=.6;
        low.type='lowpass';low.frequency.value=hi;low.Q.value=.65;
        gain.gain.value=amount;source.connect(high);high.connect(low);low.connect(gain);gain.connect(master);
        source.start(0,offset);return gain;
    };
    const wind=makeLayer(105,740,.24,1.1);
    // Only the exposed lantern room has a wind bed; use slow, irregular gusts.
    const lfo=context.createOscillator(),depth=context.createGain();
    lfo.frequency.value=.13;depth.gain.value=.075;
    lfo.connect(depth);depth.connect(wind.gain);lfo.start();
    interiorSound={context,master,wind,lfo,depth,level:0};
}

function setInteriorRoomLevel(level){
    if(!interiorSound || Math.abs(level-interiorSound.level)<.012)return;
    interiorSound.level=level;
    interiorSound.master.gain.setTargetAtTime(level,interiorSound.context.currentTime,.4);
}

function interiorPan(position,anchor){
    if(!anchor)return 0;
    const camera=document.getElementById('VRScene')?.camera;
    if(!camera || typeof AFRAME==='undefined')return 0;
    const heading=camera.getWorldDirection(new AFRAME.THREE.Vector3());
    const dx=anchor.x-position.x,dz=anchor.z-position.z;
    const length=Math.hypot(dx,dz)*Math.hypot(heading.x,heading.z);
    return length>.001?Math.max(-.8,Math.min(.8,(-heading.z*dx+heading.x*dz)/length)):0;
}

function playInteriorClip(buffer,volume,position,anchor=null){
    const context=interiorSound.context;
    if(context.state!=='running'||document.hidden)return null;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;gain.gain.value=0;source.connect(gain);
    const pan=typeof context.createStereoPanner==='function'?context.createStereoPanner():null;
    if(pan){gain.connect(pan);pan.connect(context.destination);pan.pan.value=interiorPan(position,anchor);}
    else gain.connect(context.destination);
    const voice={source,gain,pan,volume:0,end:context.currentTime+buffer.duration,anchor,stopped:false};
    source.onended=()=>{voice.stopped=true;source.disconnect();gain.disconnect();if(pan)pan.disconnect();};
    source.start();
    setInteriorVoice(voice,volume,position);
    return voice;
}

function setInteriorVoice(voice,volume,position){
    if(!voice||voice.stopped)return;
    const now=interiorSound.context.currentTime;
    if(Math.abs(voice.volume-volume)>.008){voice.volume=volume;voice.gain.gain.setTargetAtTime(volume,now,.20);}
    if(voice.pan&&voice.anchor)voice.pan.pan.setTargetAtTime(interiorPan(position,voice.anchor),now,.18);
}

function stopInteriorVoice(voice){
    if(!voice||voice.stopped)return;
    voice.stopped=true;
    const now=interiorSound.context.currentTime;
    voice.gain.gain.setTargetAtTime(0,now,.08);
    try{voice.source.stop(now+.32);}catch(_){}
}

function interiorCharacterAnchor(kind){
    const token={child:'teddy',hannah:'scarf',seal:'blanket'}[kind];
    if(token){
        const ghost=friendlyGhosts.find(g=>g.token===token);
        if(ghost)return {x:ghost.x,y:ghost.floor+friendlyEyeHeight,z:ghost.z};
    }
    if(kind==='guardian'&&guardian)return {x:guardian.x,y:guardian.floor+playerEyeHeight,z:guardian.z};
    if(kind==='orville')return {...finalOrvilleAnchor,y:finalRoomY+playerEyeHeight};
    return null;
}

function nearestInteriorCharacter(position){
    const candidates=[];
    for(const ghost of friendlyGhosts){
        // Do not spoil the bell puzzle, or keep humming while a puzzle is under way.
        if(!['idle','return','done'].includes(ghost.stage))continue;
        const kind={teddy:'child',scarf:'hannah',blanket:'seal'}[ghost.token];
        const anchor=interiorCharacterAnchor(kind);
        if(anchor)candidates.push({kind,anchor,range:13});
    }
    if(guardian && !guardian.finished && guardian.departure===null && doorUnlocked &&
        position.y-playerEyeHeight>=guardianLevel*8-.7 && position.y-playerEyeHeight<=guardianLevel*8+5.2){
        candidates.push({kind:'guardian',anchor:interiorCharacterAnchor('guardian'),range:11});
    }
    if(finalBossState==='waiting')candidates.push({kind:'orville',anchor:interiorCharacterAnchor('orville'),range:13});
    return candidates.map(c=>({...c,presence:interiorPresence(position,c.anchor,c.range)}))
        .filter(c=>c.presence>.035).sort((a,b)=>b.presence-a.presence)[0]||null;
}

function stopInteriorCharacterAudio(){
    stopInteriorVoice(interiorApproachVoice);stopInteriorVoice(interiorSpeechVoice);
    interiorApproachVoice=null;interiorSpeechVoice=null;interiorApproachKey=null;
    interiorSpeechConversation=null;interiorSpeechIndex=-1;
}

function updateInteriorAudio(position){
    const context=coastalAudio?.context;
    if(!context||context.state!=='running')return;
    const blocked=document.hidden||!openingCinematicComplete||guardianTransitionActive()||combatActive()||finalBossCinematicActive();
    const height=position.y-playerEyeHeight;
    const inside=(playerInside||height>finalRoomY-1.5&&height<finalRoomY+2&&Math.hypot(position.x,position.z)<13)&&height<43;
    if(!interiorSound){
        if(!inside||blocked)return;
        startInteriorSound(context);
    }
    const puzzle=teddyWorkshopActive()||woodWorkshopActive()||friendlyGhosts.some(g=>g.token==='blanket'&&
        ['watch','answer','between','retry'].includes(g.stage)&&Math.abs(height-g.floor)<2);
    const peaceful=finalBossIsPeaceful(),speaking=Boolean(npcConversation);
    const now=context.currentTime;
    // No continuous rain or wind on lower floors. Only the exposed lantern
    // floor gets this wind bed; the isolated character cues and room creaks stay.
    const onLanternFloor=Math.abs(height-finalRoomY)<1.4&&Math.hypot(position.x,position.z)<13;
    const level=blocked||!inside||!onLanternFloor?0:.80*(peaceful?.27:puzzle?.48:speaking?.82:1);
    setInteriorRoomLevel(level);
    if(blocked||!inside||puzzle||peaceful){
        stopInteriorCharacterAudio();stopInteriorVoice(interiorDetailVoice);interiorDetailVoice=null;interiorNextDetail=0;
        return;
    }

    if(speaking){
        // The approach cue recedes as the character starts talking. One
        // quiet, wordless utterance per line, never a beep per character.
        stopInteriorVoice(interiorApproachVoice);interiorApproachVoice=null;interiorApproachKey=null;
        const conversation=npcConversation;
        const kind=interiorSpeakerKind(conversation.lines[conversation.index][0]);
        const anchor=conversation.proximity?.anchor||interiorCharacterAnchor(kind);
        const presence=anchor?interiorPresence(position,anchor,conversation.proximity?.range||12):1;
        if(interiorSpeechConversation!==conversation||interiorSpeechIndex!==conversation.index){
            stopInteriorVoice(interiorSpeechVoice);interiorSpeechVoice=null;
            interiorSpeechConversation=conversation;interiorSpeechIndex=conversation.index;
            // The creature already has its own continuous breathing recording.
            if(kind)interiorSpeechVoice=playInteriorClip(makeInteriorCharacterClip(context,kind,true),.19*presence,position,anchor);
        }
        setInteriorVoice(interiorSpeechVoice,.19*presence,position);
    }else{
        stopInteriorVoice(interiorSpeechVoice);interiorSpeechVoice=null;interiorSpeechConversation=null;interiorSpeechIndex=-1;
        const near=nearestInteriorCharacter(position);
        if(near?.kind!==interiorApproachKey){
            stopInteriorVoice(interiorApproachVoice);interiorApproachVoice=null;interiorApproachKey=near?.kind||null;
            interiorNextApproach=now+.4;
        }
        if(near){
            const volume=(near.kind==='guardian'?.23:.24)*near.presence;
            if(now>=interiorNextApproach){
                interiorApproachVoice=playInteriorClip(makeInteriorCharacterClip(context,near.kind,false),volume,position,near.anchor);
                interiorNextApproach=now+8+Math.random()*9;
            }
            setInteriorVoice(interiorApproachVoice,volume,position);
        }
    }
    // Small room details are rare and never compete with a character's line.
    if(!interiorNextDetail)interiorNextDetail=now+4+Math.random()*7;
    if(now>=interiorNextDetail&&!speaking){
        interiorDetailVoice=playInteriorClip(makeInteriorDetail(context,Math.random()<.52?'drip':'wood-creak'),.12,position);
        interiorNextDetail=now+8+Math.random()*15;
    }
}

// A hidden preview may stop draw() entirely, so silence these buses immediately
// in the existing visibility handler instead of depending on another frame.
function muteInteriorAudio(){
    if(!interiorSound)return;
    setInteriorRoomLevel(0);
    stopInteriorCharacterAudio();
    stopInteriorVoice(interiorDetailVoice);interiorDetailVoice=null;interiorNextDetail=0;
}
