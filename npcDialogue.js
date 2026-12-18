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
        ['Child','softly','I lived here a long, long time ago.'],
        ['Child','wistfully','My mum made me a teddy bear, Henry. I took him everywhere.'],
        ['Child','sadly','One night, I took him to the dock to see the moon but the wind swept him into the sea.'],
        ['Child','voice trembling','I dove in but the current was too strong...I’ve been here ever since.'],
        ['Child','quietly','Orville promised to make me another Henry.'],
        ['Child','sadly','He set up the sewing station, but he never returned from the lantern room.'],
        ['Child','whispering','I heard frightening noises so I hid...'],
        ['Child','hopeful','Could you, maybe, finish my teddy? I don’t want to be alone any longer.']
    ],
    scarf:[
        ['Old keeper','wearily','Ah...another visitor.'],
        ['Old keeper','fondly','I thought you were Orville. He always brought me a cup of tea.'],
        ['Old keeper','with a sad smile','He reckoned it may soothe the perpetual chill of my ghostly form.'],
        ['Old keeper','quietly','One winter, the snow kept supplies from reaching the island.'],
        ['Old keeper','shivering','I burned through any that might catch a flame...until there was no more flame to speak of. I never felt warm again.'],
        ['Old keeper','shivering','I never felt warm again.'],
        ['Old keeper','uneasily','How strange that Orville has yet to visit this evening.'],
        ['Old keeper','sadly','He promised that I would never freeze again.'],
        ['Old keeper','pleading','That’s why he sent you, right? You are here to kindle my fire?']
    ],
    blanket:[
        ['Seal','despondent','Oh...I hoped it was blanket man.'],
        ['Seal','despondent','You know him? Orville? Decent guy.'],
        ['Seal','wistfully','He left me a blanket on the rocks.'],
        ['Seal','wistfully','I have always been a sucker for human stuff.'],
        ['Seal','wistfully','Orville’s blanket put me out like a light. It was bliss.'],
        ['Seal','sadly','Until one morning...when my family swam away without me.'],
        ['Seal','quietly','I honked and shooed until the tide rose.'],
        ['Seal','sadly','And when I awoke...I never heard their calls again.'],
        ['Seal','whispering','Something came out of the water that night...'],
        ['Seal','frightened','No. I don’t want to remember that part.'],
        ['Seal','frightened','I just want to hear my family once more.'],
        ['Seal','pleading','Can you help me remember my family’s calls?'],
        ['Seal','softly','There are five bells by the stairs.']
    ]
};

const friendlyFarewells={
    teddy:[
        ['Child','delighted','Oh! Henry! You saved him.'],
        ['Child','softly','I wish he and Orville could meet.'],
        ['Child','with a little smile','You know what?'],
        ['Child','with a little smile','I’m starting to feel a bit braver. You can take my teddy.'],
        ['Child','with a little smile','Bring him to meet Orville.'],
        ['Child','whispering','Maybe he can even keep you feeling brave up there.']
    ],
    scarf:[
        ['Old keeper','relieved','Ah...warmth at last.'],
        ['Old keeper','gently','Orville would have done the same.'],
        ['Old keeper','softly','Take my scarf. It will keep you warmer than it will me.']
    ],
    blanket:[
        ['Seal','joyfully','I remember! My family! Their calls!'],
        ['Seal','gratefully','Here. Take the blanket Orville left me.'],
        ['Seal','quietly','And, mister? Be careful.'],
        ['Seal','quietly','Remember: not everyone wants to hurt you.']
    ]
};

// The hostile encounters are fragmentary accusations, not conversations.
const guardianIntroductions=[
    [['Vengeful spirit','furious','Who goes there?']],
    [['Vengeful spirit','hoarse','Back again? No. Please no.']],
    [['Vengeful spirit','desperate','Halt! Not another step.']]
];

const guardianDepartureLines=[
    ['Vengeful spirit','startled','Leave here! Vacate this place!'],
    ['Vengeful spirit','panicked','I’m warning you!'],
    ['Vengeful spirit','demanding','LEAVE!']
];

const guardianFinalConversation=[
    ['Vengeful spirit','hesitating','Wait...those gifts...'],
    ['Vengeful spirit','voice trembling','You aren’t the one from that night.'],
    ['Vengeful spirit','ashamed','There was an awful shadow...I thought you were it.'],
    ['Vengeful spirit','sorrowfully','Orville...he was so good to us.'],
    ['Vengeful spirit','quietly','I couldn’t save him. Dear sir, it’s not safe up there.'],
    ['Vengeful spirit','fearfully','I heard the sound of glass cracking...then nothing.'],
    ['Vengeful spirit','warning','Tread carefully.'],
    ['Vengeful spirit','warning','Don’t let its anger become yours.'],
    ['Vengeful spirit','panicked','I must go!']
];

const finalIntroduction=[
    ['Orville','relieved','My love. You came.'],
    ['Orville','voice breaking','I heard something climbing the stairs and I charged it with my spear.'],
    ['Orville','quietly','I was thrown through the glass and robbed of my mortal body.'],
    ['Orville','whispering','It is your turn to face it. I trust you will know what to do.'],
    ['Orville','whispering','However you choose to handle that creature...'],
    ['Orville','whispering','do it for me.'],
    ['Creature','exhausted','That light...every single night.'],
    ['Creature','wearily','It pierces the water. I haven’t slept in years.'],
    ['Creature','quietly','I wanted peace. Nothing more.'],
    ['Creature','remorsefully','I never meant for this to happen.'],
    ['Creature','sadly','I wanted peace.']
];
