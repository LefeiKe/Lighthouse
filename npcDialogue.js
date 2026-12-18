// In-world conversations are separate from challenge interfaces.
let npcConversation=null;
let npcDialogueReady=false;
const pausedNPCConversations=new Map();

function npcDialogueActive(){return npcConversation!==null;}

// A line types at 30 characters per second, then stays for reading.
const npcCharacterMs=1000/30;
function setupNPCDialogue(){
    if(npcDialogueReady)return;
    npcDialogueReady=true;

}

function showNPCDialogue(lines,onComplete=()=>{},proximity=null){
    if(npcDialogueActive() || !lines.length)return false;
    setupNPCDialogue();
    document.getElementById('storyMessage').hidden=true;
    if(proximity)pausedNPCConversations.delete(proximity.id);
    npcConversation={lines,index:0,onComplete,proximity,started:millis(),shown:0};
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
    const text=document.getElementById('npcLine');
    text.textContent='';
    document.getElementById('npcLineWrap').setAttribute('data-full',line[2]);
    text.classList.add('npc-typing');
}

function npcConversationDistance(position,proximity){
    return Math.hypot(position.x-proximity.anchor.x,position.y-proximity.anchor.y,position.z-proximity.anchor.z);
}

function hideNPCDialogue(){
    npcConversation=null;
    document.getElementById('npcDialogue').hidden=true;
    document.body.classList.remove('npc-speaking');
}

function updateNPCDialogue(now=millis(),position=null,allowResume=true){
    if(!npcConversation && position && allowResume){
        for(const [id,paused] of pausedNPCConversations){
            const proximity=paused.proximity;
            if(proximity.valid && !proximity.valid()){
                pausedNPCConversations.delete(id);
                continue;
            }
            if(npcConversationDistance(position,proximity)<=proximity.resumeRange){
                showNPCDialogue(paused.lines,paused.onComplete,proximity);
                break;
            }
        }
    }
    const conversation=npcConversation;
    if(!conversation)return;
    const proximity=conversation.proximity;
    if(proximity && position && npcConversationDistance(position,proximity)>proximity.range){
        if(!proximity.valid || proximity.valid())pausedNPCConversations.set(proximity.id,conversation);
        hideNPCDialogue();
        return;
    }
    const text=conversation.lines[conversation.index][2];
    const elapsed=Math.max(0,now-conversation.started);
    const count=Math.min(text.length,Math.floor(elapsed/npcCharacterMs));
    const line=document.getElementById('npcLine');
    if(count!==conversation.shown){
        line.textContent=text.slice(0,count);
        conversation.shown=count;
    }
    if(count===text.length)line.classList.remove('npc-typing');
    const hold=Math.max(1000,Math.min(2000,text.length*25));
    if(elapsed>=text.length*npcCharacterMs+hold)advanceNPCDialogue();
}

function advanceNPCDialogue(){
    if(!npcConversation)return;
    if(++npcConversation.index<npcConversation.lines.length){renderNPCDialogue();return;}
    const complete=npcConversation.onComplete;
    hideNPCDialogue();
    complete();
}

const friendlyIntroductions={
    teddy:[
        ['Child','shyly','Are you looking for Orville?'],
        ['Child','with a little smile','He always saved me a seat by the fire.'],
        ['Child','fondly','When I got scared, he’d tell me stories.'],
        ['Child','softly','I used to help here, a long, long time ago.'],
        ['Child','wistfully','My mum made me a teddy. I took him everywhere.'],
        ['Child','sadly','One night he fell into the sea. I went after him.'],
        ['Child','voice trembling','I couldn’t swim back... I’ve been here ever since.'],
        ['Child','quietly','Orville promised to make me another teddy.'],
        ['Child','sadly','He left some cloth, but he hasn’t come back yet.'],
        ['Child','whispering','Something came up the stairs. I hid...'],
        ['Child','frightened','Please don’t ask me what it was.'],
        ['Child','hopeful','Could you finish my teddy? I don’t like being alone.']
    ],
    scarf:[
        ['Old keeper','wearily','Ah... another visitor.'],
        ['Old keeper','fondly','Orville always left me a cup of tea.'],
        ['Old keeper','with a sad smile','Even after he knew I was a ghost.'],
        ['Old keeper','quietly','One winter, the ships couldn’t reach the island.'],
        ['Old keeper','shivering','My fire went out. I never felt warm again.'],
        ['Old keeper','whispering','That night... I heard glass shatter.'],
        ['Old keeper','uneasily','Something passed this room. I dare not say more.'],
        ['Old keeper','pleading','Would you kindle my fire?']
    ],
    blanket:[
        ['Seal','softly','You smell of the sea, just like Orville.'],
        ['Seal','wistfully','He left me a blanket on the rocks.'],
        ['Seal','sadly','One morning my family swam away without me.'],
        ['Seal','quietly','I waited and waited... until the tide rose.'],
        ['Seal','sadly','I never heard their calls again.'],
        ['Seal','whispering','Something came out of the water...'],
        ['Seal','frightened','No. I don’t want to remember.'],
        ['Seal','pleading','Can you help me remember my family’s calls?'],
        ['Seal','softly','There are five bells by the stairs.']
    ]
};

const friendlyFarewells={
    teddy:[
        ['Child','delighted','Oh! He looks just like Mum’s teddy!'],
        ['Child','softly','I wish Orville could see him.'],
        ['Child','with a little smile','You can take him. I feel a little braver now.'],
        ['Child','whispering','Maybe he can keep you company up there.']
    ],
    scarf:[
        ['Old keeper','relieved','Ah... warmth at last.'],
        ['Old keeper','gently','Orville would have done the same.'],
        ['Old keeper','softly','Take my scarf. It may help someone else.']
    ],
    blanket:[
        ['Seal','joyfully','I remember their voices now!'],
        ['Seal','gratefully','Take the blanket Orville left me.'],
        ['Seal','quietly','Be careful... not everyone wants to hurt you.']
    ]
};

// The hostile encounters are fragmentary accusations, not conversations.
const guardianIntroductions=[
    [['Vengeful spirit','furious','You... how dare you...']],
    [['Vengeful spirit','hoarse','Back again...? No. Not again.']],
    [['Vengeful spirit','desperate','No... not one step more.']]
];

const guardianDepartureLines=[
    ['Vengeful spirit','startled','Wait... no. I must go!'],
    ['Vengeful spirit','panicked','No time... I cannot stay here!'],
    ['Vengeful spirit','whispering','It’s stirring... we must go!']
];

const guardianFinalConversation=[
    ['Vengeful spirit','hesitating','Wait... those gifts...'],
    ['Vengeful spirit','voice trembling','You aren’t the one from that night.'],
    ['Vengeful spirit','ashamed','I saw a shadow... I thought you were it.'],
    ['Vengeful spirit','sorrowfully','Orville... he was good to us.'],
    ['Vengeful spirit','quietly','We couldn’t save him. I couldn’t let you go up.'],
    ['Vengeful spirit','whispering','Something is wrapped around the light.'],
    ['Vengeful spirit','fearfully','I heard the glass... then nothing.'],
    ['Vengeful spirit','warning','Go carefully. Don’t let its anger become yours.'],
    ['Vengeful spirit','panicked','Shh... I hear it. I must go!']
];

const finalIntroduction=[
    ['Orville','relieved','You came. I was afraid you might not.'],
    ['Orville','voice breaking','I heard something climbing the stairs.'],
    ['Orville','quietly','Then it threw me through the glass.'],
    ['Orville','quietly','I was trying to keep it away from the light.'],
    ['Orville','softly',"I don't think it knew what it was doing."],
    ['Orville','gently',"I was angry at first. But I've made my peace with it."],
    ['Orville','gently',"I don't want you to suffer the same fate."],
    ['Orville','gently','Whatever happens, please find your own way home.'],
    ['Creature','exhausted','That light... every single night.'],
    ['Creature','wearily','It pierces the water. I haven’t slept in years.'],
    ['Creature','quietly','I wanted silence. Nothing more.'],
    ['Creature','remorsefully','I never meant for this to happen.']
];
