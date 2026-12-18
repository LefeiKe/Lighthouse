// Original, lightweight synthesized weather ambience. No audio downloads required.
let coastalAudio=null;
let coastalAudioReady=false;
let coastalAudioTarget=0;

function coastalVolume(inside,position,hidden=false){
    return !inside && position.y<7 && !hidden?0.72:0;
}

function setupCoastalAudio(){
    if(coastalAudioReady)return;
    coastalAudioReady=true;
    // Try autoplay first, retaining an ordinary gameplay input as a fallback
    // for browsers that suspend Web Audio until an interaction.
    function unlock(){
        try{
            if(!coastalAudio)startCoastalAudio();
            if(coastalAudio?.context.state==='suspended'){
                coastalAudio.context.resume().catch(()=>{});
            }
        }catch(_){ /* Sound is optional; the game remains playable. */ }
    }
    unlock();
    window.addEventListener('pointerdown',unlock,true);
    window.addEventListener('keydown',unlock,true);
    window.addEventListener('click',event=>{
        if(typeof playClickableControlSound==='function')playClickableControlSound(event);
    },true);
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden){setCoastalVolume(0);setStoveVolume(0);if(typeof muteInteriorAudio==='function')muteInteriorAudio();}
    });
}

function makeCoastalNoise(context,seconds=5){
    const length=Math.floor(context.sampleRate*seconds);
    const buffer=context.createBuffer(2,length,context.sampleRate);
    for(let c=0;c<buffer.numberOfChannels;c++){
        const data=buffer.getChannelData(c);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    return buffer;
}

function startCoastalAudio(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    const context=new Audio();
    const master=context.createGain();
    master.gain.value=0;
    master.connect(context.destination);
    const buffer=makeCoastalNoise(context);
    // Weather gets a separate bus so the rain and wind can disappear at dawn
    // without silencing the waves.
    const weather=context.createGain();weather.gain.value=1;weather.connect(master);
    const surf=context.createGain();surf.gain.value=1;surf.connect(master);

    function noise(){
        const source=context.createBufferSource();
        source.buffer=buffer;
        source.loop=true;
        return source;
    }
    function filter(type,frequency,Q=.65){
        const node=context.createBiquadFilter();
        node.type=type;node.frequency.value=frequency;node.Q.value=Q;
        return node;
    }

    // Soft stereo patter: filtered high frequencies, without a harsh white-noise hiss.
    const rain=noise();
    const rainHigh=filter('highpass',950);
    const rainLow=filter('lowpass',6200);
    const rainGain=context.createGain();
    rainGain.gain.value=.24;
    rain.connect(rainHigh);rainHigh.connect(rainLow);rainLow.connect(rainGain);rainGain.connect(weather);
    rain.start();

    // Lower, rhythmically swelling noise suggests breaking waves and retreating surf.
    const ocean=noise();
    const oceanHigh=filter('highpass',100);
    const oceanLow=filter('lowpass',560,.55);
    const oceanGain=context.createGain();
    oceanGain.gain.value=.11;
    ocean.connect(oceanHigh);oceanHigh.connect(oceanLow);oceanLow.connect(oceanGain);oceanGain.connect(surf);
    ocean.start(0,1.7);

    // A quiet, distant wind bed, with slow changes in strength rather than sharp gusts.
    const wind=noise();
    const windHigh=filter('highpass',160,.55);
    const windLow=filter('lowpass',1050,.55);
    const windGain=context.createGain();
    windGain.gain.value=.035;
    wind.connect(windHigh);windHigh.connect(windLow);windLow.connect(windGain);windGain.connect(weather);
    wind.start(0,3.1);

    // Different slow modulations keep the weather from feeling like a fixed loop.
    function swell(frequency,amount,parameter){
        const oscillator=context.createOscillator();
        const depth=context.createGain();
        oscillator.type='sine';oscillator.frequency.value=frequency;depth.gain.value=amount;
        oscillator.connect(depth);depth.connect(parameter);oscillator.start();
        return oscillator;
    }
    const swells=[swell(.13,.045,oceanGain.gain),swell(.19,.02,oceanGain.gain),
        swell(.085,95,oceanLow.frequency),swell(.31,.025,rainGain.gain),
        swell(.068,.015,windGain.gain),swell(.097,.009,windGain.gain),
        swell(.074,115,windLow.frequency)];

    coastalAudio={context,master,weather,surf,calm:false,dawnLevel:0,rain,ocean,wind,buffer,swells,target:null,nextCreak:null,nextGull:null};
    setCoastalVolume(coastalAudioTarget);
    if(typeof loadGameAudio==='function')loadGameAudio(context);
}

function setCoastalVolume(target){
    coastalAudioTarget=target;
    if(!coastalAudio || coastalAudio.target===target)return;
    coastalAudio.target=target;
    if(target===0){coastalAudio.nextCreak=null;coastalAudio.nextGull=null;}
    const {context,master}=coastalAudio;
    // Exponential approach avoids clicks or sudden volume changes at the door.
    const now=context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target*.7,now,.65);
}

// Infrequent wooden creaks suggest an old mooring shifting with the waves.
function coastalDockPresence(position,platform){
    if(!platform || !Number.isFinite(position.x) || !Number.isFinite(position.z))return 0;
    const dx=Math.max(0,Math.abs(position.x-platform.x)-platform.width/2);
    const dz=Math.max(0,platform.start-position.z,position.z-platform.end);
    const distance=Math.hypot(dx,dz);
    return Math.max(0,1-distance/23);
}

function playCoastalCreak(audio,presence){
    const {context,master,buffer}=audio;
    const now=context.currentTime;
    const duration=.65+Math.random()*.35;
    const source=context.createBufferSource();
    source.buffer=buffer;
    // Grainy resonances rather than a clear musical pitch.
    const squeak=context.createBiquadFilter(),body=context.createBiquadFilter();
    squeak.type=body.type='bandpass';squeak.Q.value=7.5;body.Q.value=2.3;
    const frequency=260+Math.random()*130;
    squeak.frequency.setValueAtTime(frequency,now);
    squeak.frequency.linearRampToValueAtTime(frequency*1.55,now+duration*.42);
    squeak.frequency.linearRampToValueAtTime(frequency*.79,now+duration);
    body.frequency.value=150+Math.random()*45;
    const envelope=context.createGain();
    const strength=.12*presence;
    envelope.gain.setValueAtTime(.0001,now);
    envelope.gain.linearRampToValueAtTime(strength,now+duration*.24);
    envelope.gain.linearRampToValueAtTime(strength*.40,now+duration*.52);
    envelope.gain.linearRampToValueAtTime(strength*.64,now+duration*.65);
    envelope.gain.exponentialRampToValueAtTime(.0001,now+duration);
    source.connect(squeak);source.connect(body);
    squeak.connect(envelope);body.connect(envelope);envelope.connect(master);
    // Free the temporary graph once its short, non-looped buffer segment ends.
    source.onended=()=>[source,squeak,body,envelope].forEach(node=>node.disconnect());
    source.start(now,Math.random()*2);
    source.stop(now+duration);
}

// A few quiet, distant gull-like calls at dawn, using a short pitched
// two-part envelope rather than another continuously looping sound.
function playCoastalGull(audio){
    const {context,master}=audio,now=context.currentTime;
    for(let i=0;i<2;i++){
        const start=now+i*.42,duration=.28+Math.random()*.12;
        const voice=context.createOscillator(),filter=context.createBiquadFilter(),envelope=context.createGain();
        voice.type='triangle';
        const pitch=620+Math.random()*180;
        voice.frequency.setValueAtTime(pitch*.8,start);
        voice.frequency.linearRampToValueAtTime(pitch*1.35,start+duration*.36);
        voice.frequency.linearRampToValueAtTime(pitch*.76,start+duration);
        filter.type='lowpass';filter.frequency.value=1700;filter.Q.value=.65;
        envelope.gain.setValueAtTime(.0001,start);
        envelope.gain.linearRampToValueAtTime(.028,start+duration*.13);
        envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
        voice.connect(filter);filter.connect(envelope);envelope.connect(master);
        voice.onended=()=>[voice,filter,envelope].forEach(node=>node.disconnect());
        voice.start(start);voice.stop(start+duration);
    }
}

function updateCoastalAudio(position,openingVolume=1){
    // Quantize only the opening envelope; the gain node smooths each tiny step.
    const reveal=Math.round(Math.max(0,Math.min(1,openingVolume))*64)/64;
    const calm=typeof finalBossIsPeaceful==='function' && finalBossIsPeaceful();
    const dawn=calm?(typeof peacefulDawnAmount==='function'?peacefulDawnAmount():1):0;
    const balcony=calm && position.y>40.5 && position.y<48 && !document.hidden;
    const target=Math.max(coastalVolume(playerInside,position,document.hidden),balcony?.24:0)*reveal;
    setCoastalVolume(target);
    if(!coastalAudio || coastalAudio.context.state!=='running')return;
    coastalAudio.calm=calm;
    const level=Math.round(dawn*32)/32;
    if(coastalAudio.dawnLevel!==level){
        coastalAudio.dawnLevel=level;
        const now=coastalAudio.context.currentTime;
        coastalAudio.surf.gain.setTargetAtTime(1-.45*level,now,.45);
        coastalAudio.weather.gain.setTargetAtTime(1-level,now,.45);
    }
    if(calm && target && dawn>.45){
        const now=coastalAudio.context.currentTime;
        if(coastalAudio.nextGull===null)coastalAudio.nextGull=now+1+Math.random()*2;
        else if(now>=coastalAudio.nextGull){
            playCoastalGull(coastalAudio);
            coastalAudio.nextGull=now+10+Math.random()*15;
        }
    }else coastalAudio.nextGull=null;
    const presence=coastalDockPresence(position,typeof dock!=='undefined'?dock:null);
    if(!target || reveal<1 || presence<.08){
        coastalAudio.nextCreak=null;
        return;
    }
    // Schedule by audio clock; do not construct nodes or queue timers on every frame.
    const now=coastalAudio.context.currentTime;
    if(coastalAudio.nextCreak===null){
        coastalAudio.nextCreak=now+2+Math.random()*4;
    }else if(now>=coastalAudio.nextCreak){
        playCoastalCreak(coastalAudio,presence);
        coastalAudio.nextCreak=now+13+Math.random()*12;
    }
}

// Fire ambience is a separate, indoor sound bus: it does not share the
// outdoor master gain (which fades to zero when entering the lighthouse).
let stoveAudio=null;
function stovePresence(position,source,lit,inside,muted=false){
    if(!lit || !inside || muted || !source)return 0;
    // Smooth falloff through the room; stair height attenuates the sound too.
    const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
    const distance=Math.hypot(position.x-source.x,position.z-source.z);
    const height=Math.abs(position.y-playerEyeHeight-source.y);
    return (1-smooth((distance-1.5)/7.5))*(1-smooth((height-1)/2.5));
}

function makeStoveCrackle(context){
    const rate=context.sampleRate,duration=23;
    const buffer=context.createBuffer(1,Math.floor(rate*duration),rate);
    const data=buffer.getChannelData(0);
    // The body of the fire is soft colored noise, not a constant loud hiss.
    let low=0,mid=0;
    const lowBlend=1-Math.exp(-2*Math.PI*180/rate);
    const midBlend=1-Math.exp(-2*Math.PI*1800/rate);
    for(let i=0;i<data.length;i++){
        const noise=Math.random()*2-1;
        low+=(noise-low)*lowBlend;
        mid+=(noise-mid)*midBlend;
        data[i]=low*.12+mid*.035;
    }
    // Irregular wood pops with fast attacks, woody resonances and short tails.
    for(let t=.15;t<duration-.15;t+=.08+Math.random()*.62){
        const offset=Math.floor(t*rate);
        const length=Math.floor((.022+Math.random()*.095)*rate);
        const strength=.13+Math.random()*.38;
        const pitch=115+Math.random()*185;
        let grain=0;
        for(let i=0;i<length&&offset+i<data.length;i++){
            const progress=i/Math.max(1,length);
            const envelope=Math.min(1,progress*28)*Math.exp(-progress*6)*(1-progress);
            grain=.34*grain+.66*(Math.random()*2-1);
            const body=Math.sin(i/rate*pitch*2*Math.PI)*Math.exp(-progress*12);
            data[offset+i]+=strength*envelope*(grain*.82+body*.18);
        }
    }
    // Quiet loop seam avoids an artificial click each time it repeats.
    const seam=Math.floor(rate*.025);
    for(let i=0;i<seam;i++){
        const fade=i/Math.max(1,seam);
        data[i]*=fade;
        data[data.length-1-i]*=fade;
    }
    return buffer;
}
function startStoveAudio(context){
    const source=context.createBufferSource();
    source.buffer=makeStoveCrackle(context);
    source.loop=true;
    const gain=context.createGain();gain.gain.value=0;
    source.connect(gain);gain.connect(context.destination);
    source.start();
    stoveAudio={source,gain,context,target:0};
}
function setStoveVolume(target){
    if(!stoveAudio || stoveAudio.target===target)return;
    stoveAudio.target=target;
    const {context,gain}=stoveAudio,now=context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(target,now,.42);
}
function updateStoveAudio(position,muted=false){
    const keeper=friendlyGhosts.find(ghost=>ghost.hearth);
    const hearth=keeper?.hearth;
    const presence=stovePresence(position,hearth?.audioPosition,hearth?.lit,playerInside,muted||document.hidden);
    // Start the single reusable loop only once the fire is audible.
    if(presence && !stoveAudio && coastalAudio?.context.state==='running'){
        try{startStoveAudio(coastalAudio.context);}catch(_){return;}
    }
    // Stronger crackling close to the fire without extending its audible range.
    const target=Math.round(presence*64)/64*.82;
    setStoveVolume(target);
}

// A one-shot throat-like rumble, independent of the muted indoor weather mix.
// Reuse the unlocked Web Audio context: no large audio asset or new permission.
function playFinalCreatureGrowl(){
    if(typeof playGameSound==='function' && playGameSound('monster-growl',1.1))return;
    if(!coastalAudio || coastalAudio.context.state!=='running' || document.hidden)return;
    const {context,buffer}=coastalAudio,now=context.currentTime,duration=1.8;
    const voice=context.createOscillator(),overtone=context.createOscillator();
    const noise=context.createBufferSource(),filter=context.createBiquadFilter();
    const body=context.createGain(),grit=context.createGain(),envelope=context.createGain();
    const tremor=context.createOscillator(),depth=context.createGain();
    voice.type='triangle';overtone.type='sawtooth';
    voice.frequency.setValueAtTime(82,now);
    voice.frequency.linearRampToValueAtTime(105,now+.32);
    voice.frequency.exponentialRampToValueAtTime(45,now+duration);
    overtone.frequency.setValueAtTime(164,now);
    overtone.frequency.linearRampToValueAtTime(208,now+.32);
    overtone.frequency.exponentialRampToValueAtTime(90,now+duration);
    body.gain.value=.45;grit.gain.value=.22;
    noise.buffer=buffer;
    filter.type='lowpass';filter.Q.value=2.1;
    filter.frequency.setValueAtTime(460,now);
    filter.frequency.exponentialRampToValueAtTime(170,now+duration);
    envelope.gain.setValueAtTime(.0001,now);
    envelope.gain.linearRampToValueAtTime(.28,now+.26);
    envelope.gain.linearRampToValueAtTime(.18,now+.95);
    envelope.gain.exponentialRampToValueAtTime(.0001,now+duration);
    tremor.frequency.value=28;depth.gain.value=.045;
    tremor.connect(depth);depth.connect(envelope.gain);
    voice.connect(body);overtone.connect(grit);noise.connect(grit);
    body.connect(filter);grit.connect(filter);filter.connect(envelope);
    envelope.connect(context.destination);
    const nodes=[voice,overtone,noise,tremor,depth,body,grit,filter,envelope];
    voice.onended=()=>nodes.forEach(node=>node.disconnect());
    for(const source of [voice,overtone,noise,tremor]){source.start(now);source.stop(now+duration);}
}
