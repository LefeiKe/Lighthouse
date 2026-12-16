// In-world conversations are separate from challenge interfaces.
let npcConversation=null;
let npcDialogueReady=false;

function npcDialogueActive(){return npcConversation!==null;}

// A line types at 38 characters per second, then stays long enough to read.
const npcCharacterMs=26;
function setupNPCDialogue(){
    if(npcDialogueReady)return;
    npcDialogueReady=true;
    window.addEventListener('keydown',event=>{
        if(npcDialogueActive() && navigationKeys.has(event.code)){
            event.preventDefault();event.stopImmediatePropagation();
        }
    },true);
}

function showNPCDialogue(lines,onComplete=()=>{}){
    if(npcDialogueActive() || !lines.length)return false;
    setupNPCDialogue();
    movementKeys.clear();
    document.getElementById('storyMessage').hidden=true;
    npcConversation={lines,index:0,onComplete,started:millis(),shown:0};
    document.body.classList.add('npc-speaking');
    document.getElementById('npcDialogue').hidden=false;
    renderNPCDialogue();
    return true;
}

function renderNPCDialogue(){
    const line=npcConversation.lines[npcConversation.index];
    npcConversation.started=millis();
    npcConversation.shown=0;
    document.getElementById('npcSpeaker').textContent=line[0];
    document.getElementById('npcEmotion').textContent=line[1]?'('+line[1]+')':'';
    const text=document.getElementById('npcLine');
    text.textContent='';
    text.classList.add('npc-typing');
}

function updateNPCDialogue(now=millis()){
    const conversation=npcConversation;
    if(!conversation)return;
    const text=conversation.lines[conversation.index][2];
    const elapsed=Math.max(0,now-conversation.started);
    const count=Math.min(text.length,Math.floor(elapsed/npcCharacterMs));
    const line=document.getElementById('npcLine');
    if(count!==conversation.shown){
        line.textContent=text.slice(0,count);
        conversation.shown=count;
    }
    if(count===text.length)line.classList.remove('npc-typing');
    const hold=Math.max(1700,Math.min(3600,text.length*15));
    if(elapsed>=text.length*npcCharacterMs+hold)advanceNPCDialogue();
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
        ['Child','whispering','I heard something wet dragging itself up the stairs. Please... don’t make me talk about it. It might still be listening.'],
        ['Child','hopeful','Could you make me a new bear? Perhaps then I can remember something other than the cold.']
    ],
    scarf:[
        ['Old keeper','wearily','Another visitor? Orville used to leave a cup of tea on this table, even after he learned I was a ghost.'],
        ['Old keeper','with a sad smile','He said a lighthouse should be a place of warmth, not merely light. A good man, that one.'],
        ['Old keeper','quietly','I kept the light burning through the worst winter of my life. The boats could not reach us. When my fire went out, the cold took me.'],
        ['Old keeper','whispering','The night the glass shattered, something passed this room. I dare not speak of what I saw.'],
        ['Old keeper','shivering','Would you kindle my fire? I have been cold for so very long.']
    ],
    blanket:[
        ['Seal','softly','You smell of the sea, just like Orville. He always spoke to me gently.'],
        ['Seal','wistfully','He left a blanket on the rocks so I could rest in the sun. But one morning my family swam on without me.'],
        ['Seal','sadly','I waited for their calls until the tide rose. I never found them again.'],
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

// The hostile encounters are accusations, not conversations.
const guardianIntroductions=[
    [['Vengeful spirit','furious','How dare you come back! Get away from these stairs!']],
    [['Vengeful spirit','shouting','You will not get past me again! Turn back!']],
    [['Vengeful spirit','desperate','No! Not another step! We will stop you, even if it takes all of us!']]
];

const guardianFinalConversation=[
    ['Vengeful spirit','voice trembling','Wait... you carry the child’s bear, the old keeper’s scarf, and the seal’s blanket.'],
    ['Vengeful spirit','ashamed','You are not that thing. In the darkness, I mistook you for the intruder who came from the sea.'],
    ['Vengeful spirit','sorrowfully','Orville was kind to us when no one else remembered we were here. We could not save him. I cannot watch another soul suffer his fate.'],
    ['Vengeful spirit','whispering','It is waiting above. I heard something enormous dragging itself up the stairs, and the glass shattered. The light went dark.'],
    ['Vengeful spirit','fearfully','It has arms that curl around the lantern itself. Please... do not let its anger become yours.'],
    ['Vengeful spirit','quietly','If you must go, be careful. May the light guide you home.']
];

const finalIntroduction=[
    ['Orville','relieved','You came. I feared you would be caught in the same nightmare.'],
    ['Orville','voice breaking','I heard something climbing. When I reached for the lantern, it threw me through the glass.'],
    ['Orville','whispering','It is still here. I cannot bear to look at it. Please... avenge me.'],
    ['Creature','exhausted','That dreadful light. Every night, for years, it has pierced the water where I sleep.'],
    ['Creature','quietly','I wanted only silence. I never meant for any of this to happen.'],
];
