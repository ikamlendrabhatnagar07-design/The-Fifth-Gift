import { avaniLine, watchAvani, watchAvaniOnce, avaniAfter, stopAvani } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
import * as THREE from 'three';

import devVoice from '../../web/assets/dev-voice.m4a';

import kabirVoice from '../../web/assets/kabir-voice.m4a';
import answerVoice from '../../web/assets/answer-voice.m4a';

import ishaImage from '../../web/assets/isha.webp';
import kabirImage from '../../web/assets/kabir.webp';

export function createInvestigation(camera, player, cast, story, journal, scene, childhood) {
    const prompt = document.querySelector('#interaction');
    const objective = document.querySelector('#objective');
    const scenes = window.GIFT_STORY.scenes;

    let active = false;
    let nearby = null;
    let speaker = null;
    let voice = null;
    let phase = 0;
    let scarfConversation = false;
    let conversationTimer = null;

    const characters = [
        {
            id:'dev', name:'Dev',
            audio:devVoice
        },
        {
            id:'isha', name:'Isha',
            image:ishaImage,
            position:new THREE.Vector3(-1.5,0,-3.3)
        },
        {
            id:'kabir', name:'Kabir',
            audio:kabirVoice, clue:'asked',
            image:kabirImage,
            position:new THREE.Vector3(-3.8,0,.45)
        }
    ];

    const panel = document.createElement('section');
    panel.hidden = true;

    panel.style.cssText = `
        position:fixed;
        bottom:6%;
        left:50%;
        transform:translateX(-50%);
        width:min(720px,85vw);
        padding:24px;
        background:rgba(12,10,9,.96);
        border:1px solid #8e7657;
        border-radius:8px;
        color:#f5eee4;
        text-align:center;
        z-index:180;
        pointer-events:none;
    `;

    document.body.appendChild(panel);
    watchVoice(panel, true);

    function playAudio(file) {
        if(voice) voice.pause();
        voice = new Audio(file);
        voice.muted = true;
        voice.play().catch(console.warn);
    }

    function show(text, audio, instruction) {
        cast.setAttention(speaker.id,'avani');
        panel.innerHTML = `
            ${speaker.image && !cast.characters[speaker.id] ? `<img src="${speaker.image}"
                style="height:150px;max-width:90%;
                object-fit:contain;border-radius:5px">` : ''}
            <p style="letter-spacing:5px;color:#d5b58b">
                ${speaker.name.toUpperCase()}
            </p>
            <p style="font-size:21px;line-height:1.6">
                ${text}
            </p>
            <small>${instruction}</small>
        `;

        if(speaker?.id === 'kabir') {
            cast.playKabir('Idle Talking');
        }

        // Subtitle-only dialogue.

        if(speaker?.id === 'kabir' && voice) {
            voice.addEventListener('ended', () => {
                if(active && speaker?.id === 'kabir') {
                    cast.playKabir('Anrico Standing 11');
                }
            }, {once:true});
        } else if(speaker?.id === 'kabir') {
            cast.playKabir('Anrico Standing 11');
        }
    }


    function scarfScene() {
        active=true;
        scarfConversation=true;
        speaker=characters.find(n=>n.id==='kabir');
        panel.hidden=false;
        prompt.hidden=true;
        player.resetMovement?.();

        const seated=cast.characters.isha?.position.y>.2;

        const lines=[
            ['Avani',"Kabir, look! Remember this scarf?",2300],
            ['Kabir',"Where did you find that, Isha?",2700],
            ['Isha',"In that old box with Avani's childhood things.",3500],
            ['Kabir',"Right... I see.",1700],
            ['thought',"Hmm... he's acting a little strange. What's the matter with him?",3500],
            ['Isha',"Wait, I found something else in there too. Here, look.",3500]
        ];

        let index=0;

        function next() {
            if(!active || !scarfConversation) return;

            cast.playKabir('Anrico Standing 11');
            cast.playIsha(
                seated?'Sitting Idle 02':'Anrico Standing 11'
            );

            if(index>=lines.length) {
                scarfConversation=false;
                finish(false);
                childhood.begin(true);
                return;
            }

            const [name,text,duration]=lines[index++];

            if(name==='thought'){
                cast.clearAttention();
            }else{
                cast.setAttention(
                    name.toLowerCase(),
                    name==='Kabir'?'isha':
                    name==='Avani'?'kabir':'avani'
                );
            }

            if(name==='Kabir')
                cast.playKabir('Idle Talking');

            if(name==='Isha')
                cast.playIsha(
                    seated?'Sitting Talking':'Idle Talking'
                );

            if(name==='thought') {
                panel.style.background='transparent';
                panel.style.borderColor='transparent';
                panel.innerHTML=`
                    <p style="font:italic 22px Georgia;
                    text-shadow:0 2px 8px black">
                    ${text}</p>`;
            } else {
                panel.style.background='rgba(12,10,9,.96)';
                panel.style.borderColor='#8e7657';

                panel.innerHTML=`
                    <p style="letter-spacing:5px;color:#d5b58b">
                    ${name.toUpperCase()}</p>
                    <p style="font-size:21px;line-height:1.6">
                    ${text}</p>`;
            }

            avaniLine('scarf',name,text);
            conversationTimer=avaniAfter('scarf',duration,next);
        }

        conversationTimer=avaniAfter('gift',0,next);
    }

    function begin(npc) {
        if(story.hasEvidence('photo')) return;
        if(npc.id === 'dev') return;
        if(!story.hasEvidence('photo') &&
           story.hasEvidence('scarf')) {
            if(npc.id==='kabir') {
                scarfScene();
                return;
            }
            if(npc.id==='isha') {
                objective.textContent='Show the scarf to Kabir';
                return;
            }
        }
        if(npc.id === 'isha' && !story.hasEvidence('photo')) {
            prompt.hidden = panel.hidden = true;
            nearby = null;
            childhood.begin();
            return;
        }
        active = true;
        speaker = npc;
        phase = 0;
        panel.hidden = false;
        prompt.hidden = true;

        if(npc.id === 'dev') {
            cast.playDev('Idle Talking');
        }

        show(
            npc.id === 'isha' ? 'It was in the same box as the scarf.' : scenes[npc.id].text,
            npc.audio,
            npc.id === 'kabir' && story.hasEvidence('photo')
                ? 'E - Show the photograph'
                : 'E - Continue'
        );
    }

    function updateObjective() {
        const count = ['scarf','photo','asked']
            .filter(id=>story.hasEvidence(id)).length;

        if(!story.hasEvidence('photo')) {
            objective.textContent = 'Show the scarf to Kabir';
            return;
        }
        if(story.hasEvidence('photo')) {
            prompt.hidden=true;
            objective.textContent='Something feels wrong...';
            return;
        }
        if(!story.hasEvidence('asked')) {
            objective.textContent = 'Show the photograph to Kabir  ·  Tab to open the journal';
            return;
        }
        objective.textContent = count === 3
            ? 'Investigation complete | TAB: Review evidence'
            : `Investigate Tara's disappearance (${count}/3) | TAB: Journal`;
    }

    function finish(collect = true) {
        cast.clearAttention();
        conversationTimer?.();
        conversationTimer=null;
        stopAvani('scarf');

        if(scarfConversation) {
            cast.playIsha(
                cast.characters.isha?.position.y>.2
                ?'Sitting Idle 02':'Anrico Standing 11'
            );
        }

        scarfConversation=false;
        panel.style.background='rgba(12,10,9,.96)';
        panel.style.borderColor='#8e7657';
        if(voice) voice.pause();

        if(speaker?.id === 'dev') {
            cast.playDev('Standing 02');
        }

        if(speaker?.id === 'kabir') {
            cast.playKabir('Anrico Standing 11');
        }

        if(collect && speaker) {
            if(speaker.clue && (speaker.id !== 'kabir' || phase === 1)) {
                story.collect(speaker.clue);
            }

            updateObjective();
        }

        active = false;
        panel.hidden = true;
        speaker = null;
    }

    window.addEventListener('keydown', e => {
        if(e.code !== 'KeyE' || e.repeat) return;
        if(!player.controls.isLocked || journal.active || childhood.active) return;
        if(story.stage !== 'investigation') return;

        if(active) {
            if(scarfConversation) return;
            if(speaker.id === 'kabir' &&
               phase === 0 &&
               story.hasEvidence('photo')) {

                phase = 1;

                show(
                    scenes.answer.text,
                    answerVoice,
                    'E - Continue'
                );

                return;
            }

            finish();
        } else if(nearby) {
            begin(nearby);
        }
    });

    player.controls.addEventListener('unlock',()=>{
        if(active) finish(false);
    });

    return {
        refreshObjective: updateObjective,
        get active() { return active; },

        update() {
            const investigating =
                story.stage === 'investigation';



            if(!investigating || childhood.active ||
               story.hasEvidence('photo')) {
                nearby = null;
                return;
            }

            nearby = null;
            let closest = 2.2;

            if(player.controls.isLocked && !journal.active && !active) {
                for(const npc of characters) {
                    // Prevent completed Kabir dialogue from repeating.
                    if(npc.id === 'kabir' &&
                       story.hasEvidence('asked')) continue;

                    const pos = cast.characters[npc.id]?.position
                        || npc.position;

                    if(!pos) continue;

                    const distance = Math.hypot(
                        camera.position.x-pos.x,
                        camera.position.z-pos.z
                    );

                    if(distance < closest &&
                       Math.abs(camera.position.y-pos.y-1.7)<.8) {
                        closest = distance;
                        nearby = npc;
                    }
                }
            }

            prompt.hidden = !nearby || active;

            if(nearby && !active) {
                prompt.textContent = `[E] Speak to ${nearby.name}`;
            }
        }
    };
}



