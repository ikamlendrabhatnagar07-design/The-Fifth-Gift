import photographURL from './walk-home/scene/photograph.webp';
﻿import { renderBurnedPage } from './burned-page-renderer.js';

export function createBurnedJournalReader({
    camera, player, story, sound
}) {
    const objective=document.querySelector('#objective');
    const crosshair=document.querySelector('#crosshair');

    let active=false;
    let completed=false;
    let page=0;
    let timer;
    let ready=false;
    let savedRotation;
    let savedPosition;
    let audioContext;

    const entries=[
        {
            lines:['12 December','Kabir still',
                'has feelings','for Tara.',
                "He won't admit it."],
            whispers:[
                'Kabir still...',
                'Has feelings... for Tara?',
                "He won't admit it..."
            ]
        },
        {
            lines:[],
            photo:true,
            whispers:['Tara...','I remember this photograph.']
        },
        {
            lines:['16 December','Dev called',
                'me again.',"Tara doesn't",
                'know about it.'],
            whispers:[
                'Dev called... me again.',
                "Tara doesn't... know?",
                'Know about what?'
            ]
        },
        {
            lines:['20 December','I think she',
                'knows something.','She barely',
                'spoke to me.'],
            whispers:[
                'I think she... knows something.',
                'She barely... spoke to me.',
                'Tara?'
            ]
        },
        {
            lines:[],
            photo:true,
            whispers:[
                'This part is completely burnt...',
                "I can't make it out."
            ]
        },
        {
            lines:['23 December','Kabir was angry.',
                'I have never','seen him',
                'like this before.'],
            whispers:[
                'Kabir was angry...',
                'I have never seen him...',
                'Like this before.'
            ]
        },
        {
            lines:[],
            photo:true,
            whispers:[
                'Wait...',
                'Why is this here?'
            ]
        },
        {
            lines:['24 December','Tara wants',
                'to talk tonight.',"I don't know",
                'what to tell her.'],
            whispers:[
                'Tara wants... to talk tonight.',
                "I don't know...",
                'What to tell her.',
                'Christmas Eve...'
            ]
        }
    ];

    const panel=document.createElement('section');

    panel.style.cssText=`
        position:fixed;inset:0;
        z-index:1200;
        display:none;
        align-items:center;
        justify-content:center;
        background:rgba(12,9,7,.65);
        backdrop-filter:blur(3px);
        perspective:1400px;
    `;

    const book=document.createElement('div');

    book.style.cssText=`
        position:relative;
        width:min(820px,90vw);
        height:min(640px,78vh);
        display:flex;
        align-items:center;
        justify-content:center;
        background:linear-gradient(110deg,
            #211711,#493124,#211711);
        border:5px solid #281b13;
        border-radius:7px 12px 12px 7px;
        box-shadow:0 25px 90px #000b;
        transform:rotateX(5deg);
        overflow:hidden;
    `;

    const sheet=document.createElement('div');

    sheet.style.cssText=`
        width:100%;height:100%;
        display:flex;
        align-items:center;
        justify-content:center;
        filter:drop-shadow(5px 8px 7px #0009);
        transform-origin:left center;
    `;

    const subtitle=document.createElement('div');

    subtitle.style.cssText=`
        position:fixed;bottom:7%;
        left:10%;width:80%;
        z-index:1300;
        color:#e9e2d7;
        font:italic 21px Georgia,serif;
        text-align:center;
        text-shadow:0 2px 7px black;
        pointer-events:none;
    `;

    const next=document.createElement('button');

    next.style.cssText=`
        position:absolute;
        bottom:15px;right:20px;
        padding:9px 17px;
        color:#d6c5aa;
        background:#211a16;
        border:1px solid #70543c;
        font:14px Georgia,serif;
        cursor:pointer;
    `;

    book.append(sheet,next);
    panel.append(book);
    document.body.append(panel,subtitle);

    const textures=new Map();
    const photos=new Map();

    const originalPhoto=new Image();

    originalPhoto.onload=()=>{
        for(const index of [1,4,6]){
            photos.set(index,originalPhoto);
            textures.delete(index);
        }
    };

    originalPhoto.src=photographURL;

    function murmur(line){
        if(!('speechSynthesis' in window))return;

        speechSynthesis.cancel();

        const voice=new SpeechSynthesisUtterance(line);
        voice.lang='en-IN';
        voice.rate=.76;
        voice.pitch=.88;
        voice.volume=.24;

        const voices=speechSynthesis.getVoices();

        const preferred=voices.find(v=>
            /female|zira|heera/i.test(v.name)
        );

        if(preferred)voice.voice=preferred;

        speechSynthesis.speak(voice);
    }

    function rustle(){
        try{
            audioContext ||= new AudioContext();
            audioContext.resume();

            const duration=.38;
            const rate=audioContext.sampleRate;
            const buffer=audioContext.createBuffer(
                1,rate*duration,rate
            );

            const data=buffer.getChannelData(0);

            for(let i=0;i<data.length;i++){
                const t=i/data.length;
                data[i]=(Math.random()*2-1)
                    *Math.sin(Math.PI*t)
                    *(.3+.7*Math.random());
            }

            const source=audioContext.createBufferSource();
            const filter=audioContext.createBiquadFilter();
            const gain=audioContext.createGain();

            source.buffer=buffer;
            filter.type='bandpass';
            filter.frequency.value=1700;
            filter.Q.value=.7;
            gain.gain.value=.065;

            source.connect(filter);
            filter.connect(gain);
            gain.connect(audioContext.destination);
            source.start();
        }catch(error){}
    }

    function sequence(lines,onDone){
        clearTimeout(timer);
        let i=0;

        function advance(){
            if(i>=lines.length){
                subtitle.textContent='';
                onDone?.();
                return;
            }

            const line=lines[i++];
            subtitle.textContent=line;
            murmur(line);

            timer=setTimeout(
                advance,
                Math.max(2600,line.length*85+900)
            );
        }

        timer=setTimeout(advance,1200);
    }

    function displayPage(){
        ready=false;
        next.disabled=true;
        next.style.opacity='.35';

        sheet.replaceChildren();

        const entry=entries[page];

        if(!textures.has(page)){
            textures.set(page,renderBurnedPage(
                page,entry.lines,photos.get(page)
            ));
        }

        const canvas=textures.get(page);

        canvas.style.cssText=`
            width:auto;height:100%;
            max-width:100%;
            object-fit:contain;
        `;

        sheet.append(canvas);

        sheet.animate([
            {transform:'rotateY(-65deg)',opacity:.35},
            {transform:'rotateY(0deg)',opacity:1}
        ],{
            duration:650,
            easing:'ease-out'
        });

        next.textContent=page===7
            ? 'Close journal'
            : 'Turn page '+(page+1)+'/8';

        sequence(entry.whispers,()=>{
            ready=true;
            next.disabled=false;
            next.style.opacity='1';
        });
    }

    function finish(){
        window.speechSynthesis?.cancel();
        sound.setJournalQuiet?.(true);
        ready=false;
        rustle();

        panel.style.display='none';
        subtitle.textContent='';

        const thoughts=[
            'Why was Tara avoiding me?',
            'What did I do to her?',
            "And why can't I remember any of this?",
            'Who tried to burn this?'
        ];

        let i=0;

        function advance(){
            if(i>=thoughts.length){
                subtitle.textContent='';
                completed=true;
                active=false;

                player.resetMovement?.();

                story.collect('post-journal-completed');

                window.dispatchEvent(
                    new CustomEvent(
                        'post-journal-completed'
                    )
                );

                camera.position.y+=.48;
                camera.rotation.copy(savedRotation);
                sound.setJournalQuiet?.(false);

                if(crosshair)crosshair.hidden=false;

                
    const resume=document.createElement('button');

    resume.textContent='Click to resume';

    resume.style.cssText=`
        position:fixed;
        bottom:12%;
        left:50%;
        transform:translateX(-50%);
        z-index:1500;
        padding:12px 24px;
        background:#211a16;
        color:#ded4c5;
        border:1px solid #79644e;
        font:16px Georgia,serif;
        cursor:pointer;
    `;

    document.body.append(resume);

    resume.addEventListener('click',()=>{
        player.resetMovement?.();
        player.controls.lock();
    });

    player.controls.addEventListener('lock',()=>{
        resume.remove();
    });
    
                return;
            }

            if(i===3){
                camera.rotation.x=-.65;
            }

            subtitle.textContent=thoughts[i++];

            timer=setTimeout(advance,4500);
        }

        timer=setTimeout(advance,4000);
    }

    next.addEventListener('click',()=>{
        if(!active || !ready)return;

        if(page===7){
            finish();
            return;
        }

        page++;
        rustle();
        displayPage();
    });

    return {
        open(){
            if(active || completed)return;

            active=true;
            page=0;

            savedRotation=camera.rotation.clone();
            savedPosition=camera.position.clone();
        savedPosition.y-=.48;
        camera.position.copy(savedPosition);
        camera.rotation.x=-.28;
        sound.setJournalQuiet?.(true);

            player.resetMovement?.();
            player.controls.unlock();

            if(objective)objective.hidden=true;
            if(crosshair)crosshair.hidden=true;

            panel.style.display='flex';

            rustle();
            displayPage();
        },

        setPhoto(index,image){
            photos.set(index,image);
            textures.delete(index);
        },

        update(){
            if(active && savedPosition){
                camera.position.copy(savedPosition);
            }
        },

        get active(){return active;},
        get completed(){return completed;}
    };
}
