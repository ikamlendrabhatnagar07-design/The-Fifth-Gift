
const scripts = {
    "dev": [
        "Hey, Avani. I'm glad you came.",
        "I know. Christmas hasn't been the same without Tara.",
        "But you're not alone. We're all here for you.",
        "Finally! I've been waiting all evening.",
        "What's wrong?",
        "Finally! I've been waiting for that cake all evening.",
        "Merry Christmas!",
        "Kabir, not tonight.",
        "And what? You think she would've been happier with you?",
        "Stop acting like you knew everything about us.",
        "Coming.",
        "This is all your fault!",
        "Avani! Are you okay? What happened?!",
        "Don't you remember?",
        "Avani... I don't know if you remember, but the woman I was cheating with was you.",
        "Yes, Avani. Tara was heartbroken. She divorced me when she found out I was cheating.",
        "I kept thinking that if you hadn't come into my life, Tara would still be with me.",
        "I was furious, and I blamed you.",
        "I cheated on her. I hurt her feelings.",
        "But physically? No, Avani. I could never hurt her like that.",
        "What? I'm not complaining.",
        "Come here, love.",
        "No, not really. What's up?",
        "We should do this more often.",
        "The last time I saw Tara was just before dinner on Christmas Eve."
    ],
    "kabir": [
        "Hey, little sister. How are you holding up?",
        "You don't have to pretend with me.",
        "Try to enjoy tonight, okay?",
        "Someone's impatient.",
        "Where did you find that, Isha?",
        "Right... I see.",
        "Avani, what happened?",
        "You feeling better now, Avani?",
        "Merry Christmas, everyone.",
        "Merry Christmas!",
        "What are you doing up here?",
        "Avani, leave it. There's nothing up here you need.",
        "It's late. Come downstairs.",
        "Don't pretend you cared about her.",
        "You had everything. She loved you, and you still managed to hurt her.",
        "At least I wouldn't have treated her the way you did.",
        "Yes. I did.",
        "She only loved Dev.",
        "Of course not, Avani!",
        "I even helped her pick her wedding dress.",
        "I felt sad, but I would never hurt her.",
        "I know. But I still love you.",
        "Leave them alone, Isha.",
        "TARA! NO!",
        "Avani! What did you do?!",
        "WHY?!",
        "I'll bring the car.",
        "Tara...",
        "Don't panic. We can't take her to the hospital now. She's dead.",
        "And we can't just bury her here.",
        "I'll get the floor cleaner.",
        "What are you doing?",
        "Avani, that's evidence! If anyone finds it, you're done.",
        "I've already lost Tara. I can't lose you too. You're all I have left.",
        "What is it you want to show me?",
        "Where did Isha find this photograph? Which box?"
    ]
};

scripts.isha = [
    "Avani! I'm so happy you're here.",
    "Me too. I know tonight isn't easy.",
    "But we can still make some good memories.",
    "Come on, everyone! Let's open our Christmas presents.",
    "Merry Christmas, Avani!",
    "In that old box with Avani's childhood things.",
    "Wait, I found something else in there too. Here, look.",
    "Are you okay?",
    "Come on, guys. It's Christmas! Let's celebrate.",
    "Patience, Dev. It's coming!",
    "Merry Christmas!",
    "Hey, it's just me!",
    "In the attic.",
    "You know that, silly. You probably just forgot.",
    "Guys, enough. Please.",
    "Dev, could you come and give me a hand in the kitchen?",
    "You two are practically inseparable now.",
    "It was in the same box as the scarf.",
    "I found something that belonged to you. I thought you might want it back."
];

const assets = import.meta.glob(
    './audio/voices/*/*.{m4a,aac}',
    { eager:true, query:'?url', import:'default' }
);

const normalize = value => String(value)
    .toLowerCase()
    .replace(/[’‘]/g,"'")
    .replace(/[^a-z0-9]/g,'');

const mapping = new Map();

for(const [actor,lines] of Object.entries(scripts)){
    lines.forEach((line,i)=>{
        const name = actor + '_' +
            String(i+1).padStart(3,'0') + (actor === 'isha' ? '.aac' : '.m4a');

        const url = assets[
            './audio/voices/'+actor+'/'+name
        ];

        if(url){
            mapping.set(actor+':'+normalize(line),{
                name,url
            });
        }
    });
}

const DEBUG = import.meta.env.DEV;

let current = [];
let owner = null;

function stopVoice(){
    for(const audio of current){
        if(DEBUG && !audio.ended &&
            Number.isFinite(audio.duration) &&
            audio.duration-audio.currentTime>.35){
            console.log('[Voice] Interrupted:',audio.src);
        }

        audio.pause();
    }

    current=[];
    owner=null;
}

function speak(element,speaker,line){
    const actor=speaker.toLowerCase().trim();
    const text=normalize(line);

    const muffled=actor.includes('muffled');
    const name=actor.replace(/\s*\(.*?\)/g,'');

    const speakers=name==='everyone'
        ? ['dev','kabir','isha']
        : [name];

    const clips=speakers
        .map(character=>mapping.get(character+':'+text))
        .filter(Boolean);

    if(owner===element || clips.length){
        stopVoice();
    }

    if(!clips.length)return;

    owner=element;

    for(const clip of clips){
        const audio=new Audio(clip.url);

        audio.volume=muffled?.48:
            speakers.length>1?.55:.90;

        current.push(audio);

        if(DEBUG){
            console.log('[Voice]',clip.name,line);
        }

        audio.addEventListener('loadedmetadata',()=>{
            if(DEBUG)console.log(
                '[Voice duration]',
                clip.name,
                audio.duration.toFixed(2)+'s'
            );
        },{once:true});

        audio.play().catch(error=>{
            console.warn(
                '[Voice playback failed]',
                clip.name,error
            );
        });
    }
}

export function watchVoice(element,isPanel=false){

    let last='';

    const update=()=>{

        if(element.hidden ||
            element.style.display==='none'){

            last='';

            if(owner===element)stopVoice();

            return;
        }

        let speaker='',line='';

        if(isPanel){
            const children=[...element.children]
                .filter(node=>node.tagName!=='IMG');

            if(children.length>=2){
                speaker=children[0].textContent.trim();
                line=children[1].textContent.trim();
            }
        }else{
            const raw=element.textContent.trim();
            const colon=raw.indexOf(':');

            if(colon>=0){
                speaker=raw.slice(0,colon).trim();
                line=raw.slice(colon+1).trim();
            }
        }

        const key=normalize(speaker)+':'+normalize(line);

        if(key===last)return;

        last=key;

        speak(element,speaker,line);
    };

    const observer=new MutationObserver(update);

    observer.observe(element,{
        childList:true,
        subtree:true,
        characterData:true,
        attributes:true,
        attributeFilter:['hidden','style']
    });

    update();
}

window.addEventListener('pagehide',stopVoice);

console.log('[Fifth Gift] Voice recordings loaded:',mapping.size);
