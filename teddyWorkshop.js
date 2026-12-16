// A sewing-themed directional merge puzzle and shared visual inventory.
const sewingSize = 5;
const sewingGoal = 6;
const inventoryNames = {key:'Lighthouse key', teddy:'Teddy bear', scarf:'Scarf', blanket:'Blanket'};
const sewingDirections = {ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
let sewingBoard = [], sewingMoves = 0, sewingOpen = false, sewingFinished = false, sewingCallback = null;
let sewingReady = false;

function inventoryAcquire(item, source=null) {
    const slot=document.getElementById('inventory-'+item);
    if(!slot || slot.classList.contains('owned')) return;
    const reveal=()=>{
        slot.classList.add('owned','inventory-pop');
        slot.setAttribute('aria-label',inventoryNames[item]+' acquired');
        setTimeout(()=>slot.classList.remove('inventory-pop'),350);
    };
    if(!source || !source.getBoundingClientRect || typeof source.animate!=='function'){
        reveal();
        return;
    }
    const from=source.getBoundingClientRect(), to=slot.getBoundingClientRect();
    if(!from.width || !to.width){reveal();return;}
    const flight=document.createElement('span');
    flight.className='item-sprite teddy-sprite inventory-flight';
    flight.style.cssText='left:'+from.left+'px;top:'+from.top+'px;width:'+from.width+'px;height:'+from.height+'px';
    flight.style.backgroundPosition='100% 100%';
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
    if(slot)slot.setAttribute('aria-label','Lighthouse key (used)');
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
    // Higher-stage parts appear naturally, keeping this a short story challenge.
    const level=r<.36?1:r<.68?2:r<.92?3:4;
    board[empty[Math.floor(rng()*empty.length)]]=level;
}

function sewingCanMove(board){
    return ['left','right','up','down'].some(d=>sewingSlide(board,d).some((v,i)=>v!==board[i]));
}

function sewingReset(){
    sewingBoard=Array(sewingSize*sewingSize).fill(0);
    sewingMoves=0;sewingFinished=false;
    for(let i=0;i<6;i++)sewingSpawn(sewingBoard);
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
