import * as THREE from 'three';

import devVoice from '../../web/assets/dev-voice.m4a';
import ishaVoice from '../../web/assets/isha-warm.m4a';
import kabirVoice from '../../web/assets/kabir-voice.m4a';
import answerVoice from '../../web/assets/answer-voice.m4a';

import ishaImage from '../../web/assets/isha.webp';
import kabirImage from '../../web/assets/kabir.webp';

export function createInvestigation(camera, player, cast, story, journal, scene) {
    const prompt = document.querySelector('#interaction');
    const objective = document.querySelector('#objective');
    const scenes = window.GIFT_STORY.scenes;

    let active = false;
    let nearby = null;
    let speaker = null;
    let voice = null;
    let phase = 0;

    const characters = [
        {
            id:'dev', name:'Dev',
            audio:devVoice, clue:'time'
        },
        {
            id:'isha', name:'Isha',
            audio:ishaVoice, clue:'photo',
            image:ishaImage,
            position:new THREE.Vector3(-1.8,0,-1.8)
        },
        {
            id:'kabir', name:'Kabir',
            audio:kabirVoice, clue:'asked',
            image:kabirImage,
            position:new THREE.Vector3(-3.8,0,.45)
        }
    ];

    const markers = [];

    for(const npc of characters.filter(n=>n.position && n.id !== 'kabir')) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 128;

        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#211b15';
        ctx.fillRect(0,0,512,128);
        ctx.strokeStyle = '#bda078';
        ctx.lineWidth = 5;
        ctx.strokeRect(3,3,506,122);

        ctx.fillStyle = '#eee1cc';
        ctx.font = '42px Georgia';
        ctx.textAlign = 'center';
        ctx.fillText(npc.name,256,78);

        const texture = new THREE.CanvasTexture(canvas);
        const marker = new THREE.Sprite(
            new THREE.SpriteMaterial({map:texture})
        );

        marker.position.copy(npc.position);
        marker.position.y = 1.65;
        marker.scale.set(1.2,.3,1);
        marker.visible = false;

        scene.add(marker);
        markers.push(marker);
    }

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

    function playAudio(file) {
        if(voice) voice.pause();
        voice = new Audio(file);
        voice.play().catch(console.warn);
    }

    function show(text, audio, instruction) {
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

        playAudio(audio);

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

    function begin(npc) {
        active = true;
        speaker = npc;
        phase = 0;
        panel.hidden = false;
        prompt.hidden = true;

        if(npc.id === 'dev') {
            cast.playDev('Idle Talking');
        }

        show(
            scenes[npc.id].text,
            npc.audio,
            npc.id === 'kabir' && story.hasEvidence('photo')
                ? 'E - Show the photograph'
                : 'E - Continue'
        );
    }

    function updateObjective() {
        const count = ['scarf','photo','time','asked']
            .filter(id=>story.hasEvidence(id)).length;

        objective.textContent = count === 4
            ? 'Investigation complete | TAB: Review evidence'
            : `Investigate Tara's disappearance (${count}/4) | TAB: Journal`;
    }

    function finish(collect = true) {
        if(voice) voice.pause();

        if(speaker?.id === 'dev') {
            cast.playDev('Standing 02');
        }

        if(speaker?.id === 'kabir') {
            cast.playKabir('Anrico Standing 11');
        }

        if(collect && speaker) {
            if(speaker.id !== 'kabir' || phase === 1) {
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
        if(!player.controls.isLocked || journal.active) return;
        if(story.stage !== 'investigation') return;

        if(active) {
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
        get active() { return active; },

        update() {
            const investigating =
                story.stage === 'investigation';

            markers.forEach(m=>m.visible=investigating);

            if(!investigating) {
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



