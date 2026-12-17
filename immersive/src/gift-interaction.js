import * as THREE from 'three';
import scarfImage from '../../web/assets/scarf.svg';
import childhoodVoice from '../../web/assets/childhood-voice.m4a';

export function createGiftInteraction(scene, camera, player, story) {
    const gift = scene.getObjectByName('FifthGift');
    const prompt = document.querySelector('#interaction');
    const raycaster = new THREE.Raycaster();
    const voice = new Audio(childhoodVoice);

    let nearby = false;
    let active = false;

    const panel = document.createElement('div');
    panel.hidden = true;
    panel.style.cssText = `
        position:fixed;
        inset:0;
        background:rgba(8,6,7,.94);
        color:#eee5d7;
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        text-align:center;
        padding:40px;
        z-index:200;
        pointer-events:none;
    `;

    document.body.appendChild(panel);

    function showScarf() {
        active = true;
        story.advance('gift');
        prompt.hidden = true;
        panel.hidden = false;

        panel.innerHTML = `
            <small style="letter-spacing:6px">EVIDENCE 01</small>
            <h2>Tara's burgundy scarf</h2>
            <img src="${scarfImage}"
                 style="width:min(320px,70vw);max-height:35vh">
            <p>Why does this feel so familiar?</p>
            <small>Press E to inspect</small>
        `;
    }

    function showMemory() {
        story.collect('scarf');
        story.advance('scarf');

        const memory = window.GIFT_STORY.scenes.childhood;

        panel.innerHTML = `
            <small style="letter-spacing:6px">CHILDHOOD MEMORY</small>
            <h2>${memory.title}</h2>
            <p style="max-width:650px;font-size:22px;line-height:1.8">
                ${memory.text}
            </p>
            <small>Press E to return to the cabin</small>
        `;

        voice.currentTime = 0;
        voice.play().catch(console.warn);
    }

    function finishMemory() {
        voice.pause();
        panel.hidden = true;
        active = false;
        story.advance('memory');
    }

    window.addEventListener('keydown', e => {
        if(e.code !== 'KeyE' || e.repeat) return;
        if(!player.controls.isLocked) return;

        if(story.stage === 'gift' && nearby) {
            showScarf();
        } else if(active && story.stage === 'scarf') {
            showMemory();
        } else if(active && story.stage === 'memory') {
            finishMemory();
        }
    });

    player.controls.addEventListener('unlock', () => {
        if(active) {
            panel.hidden = true;
            voice.pause();
        }
    });

    player.controls.addEventListener('lock', () => {
        if(active) {
            panel.hidden = false;
            if(story.stage === 'memory') {
                voice.play().catch(console.warn);
            }
        }
    });

    return {
        get active() { return active; },

        update() {
            if(story.stage !== 'gift' || !gift) {
                nearby = false;
                return;
            }

            raycaster.setFromCamera(
                new THREE.Vector2(0,0), camera
            );

            const hit = raycaster.intersectObject(gift);

            nearby = player.controls.isLocked &&
                hit.length > 0 &&
                hit[0].distance < 2.8;

            prompt.hidden = !nearby;

            if(nearby) {
                prompt.textContent = '[E] Open the fifth gift';
            }
        }
    };
}
