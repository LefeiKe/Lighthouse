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
    // Browsers generally require a click or key press before playing sound.
    function unlock(){
        try{
            if(!coastalAudio)startCoastalAudio();
            if(coastalAudio?.context.state==='suspended'){
                coastalAudio.context.resume().catch(()=>{});
            }
        }catch(_){ /* Sound is optional; the game remains playable. */ }
    }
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

    // Two different slow modulations keep the waves from feeling like a fixed loop.
    function swell(frequency,amount,parameter){
        const oscillator=context.createOscillator();
        const depth=context.createGain();
        oscillator.type='sine';oscillator.frequency.value=frequency;depth.gain.value=amount;
        oscillator.connect(depth);depth.connect(parameter);oscillator.start();
        return oscillator;
    }
    const swells=[swell(.13,.045,oceanGain.gain),swell(.19,.02,oceanGain.gain),
        swell(.085,95,oceanLow.frequency),swell(.31,.025,rainGain.gain)];

    coastalAudio={context,master,rain,ocean,swells,target:null};
    setCoastalVolume(coastalAudioTarget);
}

function setCoastalVolume(target){
    coastalAudioTarget=target;
    if(!coastalAudio || coastalAudio.target===target)return;
    coastalAudio.target=target;
    const {context,master}=coastalAudio;
    // Exponential approach avoids clicks or sudden volume changes at the door.
    const now=context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target,now,.65);
}

function updateCoastalAudio(position){
    setCoastalVolume(coastalVolume(playerInside,position,document.hidden));
}
