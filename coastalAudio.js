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
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden)setCoastalVolume(0);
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
    rain.connect(rainHigh);rainHigh.connect(rainLow);rainLow.connect(rainGain);rainGain.connect(master);
    rain.start();

    // Lower, rhythmically swelling noise suggests breaking waves and retreating surf.
    const ocean=noise();
    const oceanHigh=filter('highpass',100);
    const oceanLow=filter('lowpass',560,.55);
    const oceanGain=context.createGain();
    oceanGain.gain.value=.11;
    ocean.connect(oceanHigh);oceanHigh.connect(oceanLow);oceanLow.connect(oceanGain);oceanGain.connect(master);
    ocean.start(0,1.7);

    // A quiet, distant wind bed, with slow changes in strength rather than sharp gusts.
    const wind=noise();
    const windHigh=filter('highpass',160,.55);
    const windLow=filter('lowpass',1050,.55);
    const windGain=context.createGain();
    windGain.gain.value=.035;
    wind.connect(windHigh);windHigh.connect(windLow);windLow.connect(windGain);windGain.connect(master);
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

    coastalAudio={context,master,rain,ocean,wind,buffer,swells,target:null,nextCreak:null};
    setCoastalVolume(coastalAudioTarget);
}

function setCoastalVolume(target){
    coastalAudioTarget=target;
    if(!coastalAudio || coastalAudio.target===target)return;
    coastalAudio.target=target;
    if(target===0)coastalAudio.nextCreak=null;
    const {context,master}=coastalAudio;
    // Exponential approach avoids clicks or sudden volume changes at the door.
    const now=context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target,now,.65);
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

function updateCoastalAudio(position,openingVolume=1){
    // Quantize only the opening envelope; the gain node smooths each tiny step.
    const reveal=Math.round(Math.max(0,Math.min(1,openingVolume))*64)/64;
    const target=coastalVolume(playerInside,position,document.hidden)*reveal;
    setCoastalVolume(target);
    if(!coastalAudio || coastalAudio.context.state!=='running')return;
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
