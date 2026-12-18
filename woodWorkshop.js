// Firewood timing game: six successful chops, with a smaller log and target each time.
const woodTargetWidths=[.27,.22,.18,.14,.10,.075];
const woodLogSizes=[1,.88,.76,.64,.53,.43];
const woodChopGoal=woodTargetWidths.length;
let woodWorkshop=null;
let woodWorkshopReady=false;
let woodChops=0;

function woodWorkshopActive(){return woodWorkshop!==null;}

function woodMarkerAt(elapsedMs){
    const phase=(Math.max(0,elapsedMs)*.00060)%2;
    return phase<=1?phase:2-phase;
}

function woodTargetFor(chops,random=Math.random){
    const width=woodTargetWidths[Math.min(chops,woodChopGoal-1)];
    // Keep the entire green zone away from the edges.
    return {width,center:.18+width/2+random()*(.64-width)};
}

function woodChopHits(marker,target){
    return Math.abs(marker-target.center)<=target.width/2;
}

function setupWoodWorkshop(){
    if(woodWorkshopReady)return;
    woodWorkshopReady=true;
    document.getElementById('woodClose').addEventListener('click',closeWoodWorkshop);
    document.getElementById('woodChop').addEventListener('click',tryWoodChop);
    window.addEventListener('keydown',event=>{
        if(!woodWorkshopActive())return;
        if(event.code==='Space'||event.code==='Escape'||navigationKeys.has(event.code)){
            event.preventDefault();event.stopImmediatePropagation();
            if(event.repeat)return;
            if(event.code==='Space')tryWoodChop();
            else if(event.code==='Escape')closeWoodWorkshop();
        }
    },true);
}

function openWoodWorkshop(onComplete){
    if(woodWorkshopActive() || woodChops>=woodChopGoal)return;
    setupWoodWorkshop();
    if(document.pointerLockElement && document.exitPointerLock)document.exitPointerLock();
    movementKeys.clear();
    woodWorkshop={onComplete,target:woodTargetFor(woodChops),started:millis(),marker:0,
        result:null,resultAt:0,completed:false};
    document.body.classList.add('wood-playing');
    document.getElementById('woodOverlay').hidden=false;
    renderWoodWorkshop();
}

function closeWoodWorkshop(){
    if(!woodWorkshop || woodWorkshop.completed)return;
    hideWoodWorkshop();
}

function hideWoodWorkshop(){
    document.getElementById('woodOverlay').hidden=true;
    document.body.classList.remove('wood-playing');
    movementKeys.clear();
    woodWorkshop=null;
}

function tryWoodChop(){
    const game=woodWorkshop;
    if(!game || game.result || game.completed)return;
    const now=millis();
    game.marker=woodMarkerAt(now-game.started);
    game.result=woodChopHits(game.marker,game.target)?'hit':'miss';
    game.resultAt=now;
    if(game.result==='hit'){
        if(typeof playGameVariant==='function')playGameVariant('chop',1.4,.95+Math.random()*.1);
        woodChops++;
        game.completed=woodChops===woodChopGoal;
    }
    renderWoodWorkshop();
}

function updateWoodWorkshop(){
    const game=woodWorkshop;
    if(!game)return;
    const now=millis();
    if(game.result){
        const delay=game.completed?900:450;
        if(now-game.resultAt>=delay){
            if(game.completed){
                const complete=game.onComplete;
                hideWoodWorkshop();
                if(complete)complete();
                return;
            }
            // A miss keeps the same target and log; a successful cut narrows it.
            if(game.result==='hit')game.target=woodTargetFor(woodChops);
            game.result=null;
            game.started=now;
        }
    }
    if(!game.result)game.marker=woodMarkerAt(now-game.started);
    renderWoodWorkshop();
}

function renderWoodWorkshop(){
    const game=woodWorkshop;
    if(!game)return;
    const green=document.getElementById('woodGreenZone');
    green.style.width=game.target.width*100+'%';
    green.style.left=(game.target.center-game.target.width/2)*100+'%';
    document.getElementById('woodMarker').style.left=game.marker*100+'%';
    document.getElementById('woodProgress').textContent=woodChops+' / '+woodChopGoal+' cuts';
    document.getElementById('woodChop').disabled=Boolean(game.result);
    const status=game.completed?'Firewood ready!':game.result==='hit'?'Clean split!':
        game.result==='miss'?'Missed — try again.':'Strike while the marker is in the green zone.';
    const statusElement=document.getElementById('woodStatus');
    if(statusElement.textContent!==status)statusElement.textContent=status;
    statusElement.dataset.result=game.result||'';
    drawWoodChoppingScene(game);
}

// Original canvas artwork, drawn in warm wood and weathered metal colors.
function drawWoodChoppingScene(game){
    const canvas=document.getElementById('woodCanvas');
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    ctx.clearRect(0,0,w,h);
    let light=ctx.createRadialGradient(w*.5,h*.46,25,w*.5,h*.46,w*.58);
    light.addColorStop(0,'#553b25');light.addColorStop(1,'#191817');
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    const baseX=w/2,baseY=h-35;
    const stump=document.getElementById('woodStumpArt');
    // A rendered view of the same scanned model used in the 3D room.
    const blockTop=baseY-63;
    if(stump?.complete && stump.naturalWidth){
        ctx.drawImage(stump,baseX-80,blockTop-35,160,160);
    }else{
        let block=ctx.createLinearGradient(baseX-55,0,baseX+55,0);
        block.addColorStop(0,'#34271e');block.addColorStop(.4,'#71503a');block.addColorStop(1,'#36271e');
        ctx.fillStyle=block;ctx.fillRect(baseX-55,blockTop,110,100);
        ctx.fillStyle='#876744';ctx.beginPath();ctx.ellipse(baseX,blockTop,55,13,0,0,Math.PI*2);ctx.fill();
    }
    const cut=game.result==='hit';
    const size=woodLogSizes[Math.min(Math.max(0,woodChops-(cut?1:0)),woodChopGoal-1)];
    const logWidth=92*size,logHeight=82*size,top=blockTop-logHeight;
    function logPiece(x,width){
        let bark=ctx.createLinearGradient(x-width/2,0,x+width/2,0);
        bark.addColorStop(0,'#503424');bark.addColorStop(.35,'#a47547');bark.addColorStop(1,'#4c3220');
        ctx.fillStyle=bark;ctx.fillRect(x-width/2,top,width,logHeight);
        for(let i=1;i<8;i++){
            const xx=x-width/2+i*width/8;
            ctx.strokeStyle=i%2?'#2b201d99':'#d3a06a55';ctx.lineWidth=1.6;
            ctx.beginPath();ctx.moveTo(xx,top+4);ctx.lineTo(xx+Math.sin(i)*4,top+logHeight);ctx.stroke();
        }
        ctx.fillStyle='#c49b64';ctx.beginPath();ctx.ellipse(x,top,width/2,Math.max(5,width*.17),0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#8d6946';ctx.lineWidth=1.2;
        for(let i=1;i<=4;i++){
            ctx.beginPath();ctx.ellipse(x,top,width*.10*i,Math.max(2,width*.035*i),0,0,Math.PI*2);ctx.stroke();
        }
    }
    const art=document.getElementById('woodLogArt');
    if(art?.complete && art.naturalWidth){
        // Crop the transparent render to its actual silhouette; slide apart on a clean cut.
        const width=logWidth*1.18,height=logHeight, left=baseX-width/2;
        if(cut){
            ctx.drawImage(art,48,70,80,118,left-width*.07,top,width/2,height);
            ctx.drawImage(art,128,70,81,118,baseX+width*.07,top,width/2,height);
        }else ctx.drawImage(art,48,70,161,118,left,top,width,height);
    }else if(cut){
        logPiece(baseX-logWidth*.32,logWidth*.48);
        logPiece(baseX+logWidth*.32,logWidth*.48);
    }else logPiece(baseX,logWidth);
    // Axe drops on a click; reset after feedback.
    const swing=game.result?Math.min(1,(millis()-game.resultAt)/160):0;
    ctx.save();ctx.translate(baseX+9,top-37+Math.sin(swing*Math.PI/2)*32);ctx.rotate(-.44+.44*swing);
    ctx.fillStyle='#94704b';ctx.fillRect(-5,-39,10,73);
    const metal=ctx.createLinearGradient(-22,0,32,0);
    metal.addColorStop(0,'#596361');metal.addColorStop(.55,'#c2c7bc');metal.addColorStop(1,'#7d8984');
    ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(-18,-30);ctx.lineTo(29,-34);ctx.lineTo(38,-7);ctx.lineTo(-18,-10);ctx.closePath();ctx.fill();
    ctx.restore();
}
