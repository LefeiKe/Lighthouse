// In-world conversations are separate from challenge interfaces.
let npcConversation=null;
let npcDialogueReady=false;

function npcDialogueActive(){return npcConversation!==null;}

function setupNPCDialogue(){
    if(npcDialogueReady)return;
    npcDialogueReady=true;
    document.getElementById('npcContinue').addEventListener('click',advanceNPCDialogue);
    window.addEventListener('keydown',event=>{
        if(!npcDialogueActive())return;
        if(['Enter','Space'].includes(event.code)){
            event.preventDefault();event.stopImmediatePropagation();
            if(!event.repeat)advanceNPCDialogue();
        }else if(navigationKeys.has(event.code)){
            event.preventDefault();event.stopImmediatePropagation();
        }
    },true);
}

function showNPCDialogue(lines,onComplete=()=>{}){
    if(npcDialogueActive() || !lines.length)return false;
    setupNPCDialogue();
    movementKeys.clear();
    if(document.pointerLockElement && document.exitPointerLock)document.exitPointerLock();
    document.getElementById('storyMessage').hidden=true;
    npcConversation={lines,index:0,onComplete};
    document.body.classList.add('npc-speaking');
    document.getElementById('npcDialogue').hidden=false;
    renderNPCDialogue();
    document.getElementById('npcContinue').focus();
    return true;
}

function renderNPCDialogue(){
    const line=npcConversation.lines[npcConversation.index];
    document.getElementById('npcSpeaker').textContent=line[0];
    document.getElementById('npcEmotion').textContent=line[1]?'('+line[1]+')':'';
    document.getElementById('npcLine').textContent=line[2];
    document.getElementById('npcContinue').textContent=npcConversation.index===npcConversation.lines.length-1?'Continue':'Next';
    document.getElementById('npcDialogueCount').textContent=(npcConversation.index+1)+' / '+npcConversation.lines.length;
}

function advanceNPCDialogue(){
    if(!npcConversation)return;
    if(++npcConversation.index<npcConversation.lines.length){renderNPCDialogue();return;}
    const complete=npcConversation.onComplete;
    npcConversation=null;
    document.getElementById('npcDialogue').hidden=true;
    document.body.classList.remove('npc-speaking');
    movementKeys.clear();
    complete();
}

const friendlyIntroductions={
    teddy:[
        ['Child','shyly','Are you looking for Orville? He used to let me sit beside his lantern while he worked.'],
        ['Child','softly','My teddy had a torn ear. He promised to mend it for me. He was always so kind.'],
        ['Child','voice trembling','I lost my bear by the rocks one night. I went looking for it in the water... and the sea pulled me under.'],
        ['Wharfman','','Did you see what happened to Orville?'],
        ['Child','whispering','I heard something wet dragging itself up the stairs. Please... don’t make me talk about it. It might still be listening.'],
        ['Child','hopeful','Could you make me a new bear? Perhaps then I can remember something other than the cold.']
    ],
    scarf:[
        ['Old keeper','wearily','Another visitor? Orville used to leave a cup of tea on this table, even after he learned I was a ghost.'],
        ['Old keeper','with a sad smile','He said a lighthouse should be a place of warmth, not merely light. A good man, that one.'],
        ['Old keeper','quietly','I kept the light burning through the worst winter of my life. The boats could not reach us. When my fire went out, the cold took me.'],
        ['Wharfman','','His body is outside. Do you know who did it?'],
        ['Old keeper','whispering','The night the glass shattered, something passed this room. I dare not speak of what I saw.'],
        ['Old keeper','shivering','Would you kindle my fire? I have been cold for so very long.']
    ],
    blanket:[
        ['Seal','softly','You smell of the sea, just like Orville. He always spoke to me gently.'],
        ['Seal','wistfully','He left a blanket on the rocks so I could rest in the sun. But one morning my family swam on without me.'],
        ['Seal','sadly','I waited for their calls until the tide rose. I never found them again.'],
        ['Wharfman','','Did anything unusual come ashore?'],
        ['Seal','frightened whisper','Something rose from beneath the waves. I hid when it passed. Please... do not ask me to describe it.'],
        ['Seal','pleading','Help me remember the calls of my family. There are four bells by the stairs.']
    ]
};

const friendlyFarewells={
    teddy:[
        ['Child','delighted','You made me a new bear! It looks just like the one Orville promised to mend.'],
        ['Child','whispering','Take it with you. Perhaps someone else up there needs a little comfort, too.']
    ],
    scarf:[
        ['Old keeper','relieved','Ah... I had almost forgotten what warmth felt like.'],
        ['Old keeper','gently','Orville would have done the same. Take my scarf. It may yet bring comfort to another troubled soul.']
    ],
    blanket:[
        ['Seal','joyfully','I remember! I can almost hear them calling from the sea.'],
        ['Seal','gratefully','Take the blanket Orville left me. Be careful above us. Not all who are frightened wish to hurt you.']
    ]
};

const guardianIntroductions=[
    [
        ['Vengeful spirit','furious','You! You came back! Stay away from the stairs!'],
        ['Wharfman','','I’m not here to hurt you. I came for Orville.'],
        ['Vengeful spirit','hesitating','Orville... he was the only living man who ever listened to us.'],
        ['Vengeful spirit','whispering','Your shadow reminded me of something that climbed past us. No... I cannot say more. Go, before it hears.']
    ],
    [
        ['Vengeful spirit','shaking','That light in your hand... I saw it moving in the darkness the night Orville disappeared.'],
        ['Vengeful spirit','grief-stricken','He brought me fresh flowers and spoke my name. No one else remembered me.'],
        ['Wharfman','','I am his friend. What did this to you?'],
        ['Vengeful spirit','panic rising','Do not ask! I cannot let that thing return! Stay back!']
    ],
    [
        ['Vengeful spirit','hoarse','Stop! I heard the glass break. Orville was calling for help.'],
        ['Vengeful spirit','bitterly','He never abandoned a ship in a storm. Yet we could do nothing to help him.'],
        ['Vengeful spirit','whispering','There were marks on the wall... long, curling marks. I won’t speak of the rest.'],
        ['Vengeful spirit','terrified','You could be wearing its face for all I know! Leave me alone!']
    ]
];

const finalIntroduction=[
    ['Orville','relieved','You came. I feared you would be caught in the same nightmare.'],
    ['Orville','voice breaking','I heard something climbing. When I reached for the lantern, it threw me through the glass.'],
    ['Orville','whispering','It is still here. I cannot bear to look at it. Please... avenge me.'],
    ['Creature','exhausted','That dreadful light. Every night, for years, it has pierced the water where I sleep.'],
    ['Creature','quietly','I wanted only silence. I never meant for any of this to happen.'],
    ['Wharfman','','Then there is a choice. I can avenge Orville... or end this without any more suffering.']
];
