// A sewing-themed directional merge puzzle and shared visual inventory.
const sewingSize = 5;
const sewingGoal = 6;
const inventoryNames = {key:'Lighthouse key', teddy:'Teddy bear', scarf:'Scarf', blanket:'Blanket'};
const sewingDirections = {ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
let sewingBoard = [], sewingMoves = 0, sewingOpen = false, sewingFinished = false, sewingCallback = null;
let sewingReady = false;

// Convert a 3D object to a screen-space reward origin before hiding it.
function inventoryWorldSource(entity,offsetY=0){
    const scene=document.getElementById('VRScene');
    if(!scene?.camera || !scene.canvas || !entity?.object3D)return null;
    const point=new AFRAME.THREE.Vector3();
    entity.object3D.getWorldPosition(point);
    point.y+=offsetY;
    scene.camera.updateWorldMatrix(true,false);
    point.project(scene.camera);
    if(!Number.isFinite(point.x) || !Number.isFinite(point.y) ||
        Math.abs(point.x)>1 || Math.abs(point.y)>1 || point.z < -1 || point.z>1)return null;
    const canvas=scene.canvas.getBoundingClientRect();
    const size=72;
    return {left:canvas.left+(point.x+1)*canvas.width/2-size/2,
        top:canvas.top+(1-point.y)*canvas.height/2-size/2,width:size,height:size};
}

function inventoryAcquire(item, source=null) {
    const slot=document.getElementById('inventory-'+item);
    const hud=document.getElementById('inventoryHUD');
    if(!slot || !hud || slot.classList.contains('owned') || slot.classList.contains('arriving'))return;
    // The destination appears at the moment the item begins flying.
    hud.hidden=false;
    slot.hidden=false;
    slot.classList.add('arriving');
    const reveal=()=>{
        slot.classList.remove('arriving');
        slot.classList.add('owned','inventory-pop');
        slot.setAttribute('aria-label',inventoryNames[item]+(slot.dataset.used?' (used)':' acquired'));
        setTimeout(()=>slot.classList.remove('inventory-pop'),350);
    };
    let from=source?.getBoundingClientRect ? source.getBoundingClientRect() : source;
    if(!from?.width || !from?.height){
        const viewport=document.documentElement;
        from={left:viewport.clientWidth/2-36,top:viewport.clientHeight/2-36,width:72,height:72};
    }
    const to=slot.getBoundingClientRect();
    if(!to.width || !from.width){reveal();return;}
    const flight=document.createElement('span');
    flight.className='item-sprite '+(item==='teddy'?'teddy-sprite':'inventory-object')+' inventory-flight';
    flight.style.cssText='left:'+from.left+'px;top:'+from.top+'px;width:'+from.width+'px;height:'+from.height+'px';
    flight.style.backgroundPosition={key:'0 0',teddy:'100% 100%',scarf:'50% 0',blanket:'100% 0'}[item];
    if(typeof flight.animate!=='function'){reveal();return;}
    document.body.appendChild(flight);
    const dx=to.left+to.width/2-from.left-from.width/2;
    const dy=to.top+to.height/2-from.top-from.height/2;
    const scale=to.width/from.width*0.86;
    const animation=flight.animate([
        {transform:'translate(0,0) scale(1)',opacity:1},
        {transform:'translate('+dx*.35+'px,'+dy*.35+'px) scale(1.12)',opacity:1,offset:.32},
        {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:1}
    ],{duration:760,easing:'cubic-bezier(.32,.12,.25,1)',fill:'forwards'});
    animation.finished.then(()=>{flight.remove();reveal();},()=>{flight.remove();reveal();});
}

function inventoryMarkKeyUsed(){
    const slot=document.getElementById('inventory-key');
    if(slot){slot.dataset.used='true';slot.setAttribute('aria-label','Lighthouse key (used)');}
}

// Pure directional movement: equal stages combine once per move.
function sewingSlide(board,direction,size=sewingSize){
    const next=board.slice();
    for(let line=0;line<size;line++){
        const indices=Array.from({length:size},(_,i)=>{
            if(direction==='left')return line*size+i;
            if(direction==='right')return line*size+size-1-i;
            if(direction==='up')return i*size+line;
            return (size-1-i)*size+line;
        });
        const values=indices.map(i=>board[i]).filter(Boolean);
        const merged=[];
        for(let i=0;i<values.length;i++){
            if(values[i]===values[i+1] && values[i]<sewingGoal){
                merged.push(values[i]+1);i++;
            }else merged.push(values[i]);
        }
        indices.forEach((index,i)=>next[index]=merged[i]||0);
    }
    return next;
}

function sewingSpawn(board,rng=Math.random){
    const empty=board.flatMap((v,i)=>v===0?[i]:[]);
    if(!empty.length)return;
    const r=rng();
    // Only raw materials spawn. Stages 3–6 must be crafted by merging.
    const level=r<.65?1:2;
    board[empty[Math.floor(rng()*empty.length)]]=level;
}

function sewingCanMove(board){
    return ['left','right','up','down'].some(d=>sewingSlide(board,d).some((v,i)=>v!==board[i]));
}

function sewingReset(){
    sewingBoard=Array(sewingSize*sewingSize).fill(0);
    sewingMoves=0;sewingFinished=false;
    for(let i=0;i<4;i++)sewingSpawn(sewingBoard);
    renderSewingBoard();
}

function teddyWorkshopActive(){return sewingOpen;}

function setupTeddyWorkshop(){
    if(sewingReady)return;
    sewingReady=true;
    document.getElementById('sewingClose').addEventListener('click',closeTeddyWorkshop);
    document.getElementById('sewingRestart').addEventListener('click',()=>{
        if(!sewingFinished)sewingReset();
    });
    for(const button of document.querySelectorAll('[data-sew-direction]')){
        button.addEventListener('click',()=>sewingMove(button.dataset.sewDirection));
    }
    window.addEventListener('keydown',event=>{
        if(!sewingOpen)return;
        if(event.code==='Escape'){
            event.preventDefault();event.stopImmediatePropagation();closeTeddyWorkshop();return;
        }
        const direction=sewingDirections[event.code];
        if(direction){
            event.preventDefault();event.stopImmediatePropagation();
            if(!event.repeat)sewingMove(direction);
        }
    },true);
}

function openTeddyWorkshop(onComplete){
    setupTeddyWorkshop();
    if(sewingOpen || sewingFinished)return;
    sewingOpen=true;sewingCallback=onComplete;
    if(document.pointerLockElement && document.exitPointerLock)document.exitPointerLock();
    movementKeys.clear();
    document.getElementById('sewingOverlay').hidden=false;
    document.getElementById('sewingClose').focus();
    if(!sewingBoard.length)sewingReset();else renderSewingBoard();
}

function closeTeddyWorkshop(){
    if(sewingFinished && sewingOpen)return; // Let the reward animation finish.
    sewingOpen=false;
    document.getElementById('sewingOverlay').hidden=true;
    movementKeys.clear();
}

function renderSewingBoard(){
    const grid=document.getElementById('sewingGrid');
    grid.replaceChildren();
    sewingBoard.forEach((stage,i)=>{
        const tile=document.createElement('div');
        tile.className='sewing-tile'+(stage?' sewing-level-'+stage:'');
        tile.dataset.index=i;
        tile.setAttribute('aria-label',stage?'Bear stage '+stage:'Empty');
        if(stage){
            const sprite=document.createElement('span');
            sprite.className='item-sprite teddy-sprite sewing-art';
            sprite.style.backgroundPosition=((stage-1)%3*50)+'% '+(stage>3?100:0)+'%';
            const number=document.createElement('span');
            number.className='sewing-number';number.textContent=stage;
            tile.append(sprite,number);
        }
        grid.appendChild(tile);
    });
    document.getElementById('sewingMoves').textContent='Moves: '+sewingMoves;
    document.getElementById('sewingStatus').textContent=sewingFinished?'The teddy bear is finished!':
        sewingCanMove(sewingBoard)?'Merge matching stages to make the bear.':'No moves left. Restart to try again.';
}

function sewingMove(direction){
    if(!sewingOpen || sewingFinished || !['left','right','up','down'].includes(direction))return;
    const moved=sewingSlide(sewingBoard,direction);
    if(moved.every((v,i)=>v===sewingBoard[i]))return;
    sewingBoard=moved;sewingMoves++;
    if(typeof playInteractionSound==='function')playInteractionSound('bookflip',.38);
    const winningIndex=sewingBoard.indexOf(sewingGoal);
    if(winningIndex<0){sewingSpawn(sewingBoard);renderSewingBoard();return;}
    sewingFinished=true;
    renderSewingBoard();
    const winningTile=document.querySelector('#sewingGrid [data-index="'+winningIndex+'"]');
    winningTile.classList.add('sewing-winning');
    const source=winningTile.querySelector('.sewing-art');
    // Delay just enough for the completed bear to be seen before it flies away.
    setTimeout(()=>{
        if(sewingCallback)sewingCallback(source);
        source.style.visibility='hidden';
        setTimeout(()=>{
            sewingOpen=false;
            document.getElementById('sewingOverlay').hidden=true;
            movementKeys.clear();
        },850);
    },300);
}
