import { avaniLine, watchAvani, watchAvaniOnce, avaniAfter } from './avani-voice.js';
import * as THREE from 'three';
import {createClothGift} from './cloth-gift.js';


export function createGiftInteraction(scene, camera, player, story, childhood) {
    const gift = scene.getObjectByName('FifthGift');
    const prompt = document.querySelector('#interaction');
    const raycaster = new THREE.Raycaster();


    let nearby = false;
    let active = false;
    let cloth=null;
    let lifted=false;
    let oldEnabled=true;

    const panel = document.createElement('div');
    panel.hidden = true;
    panel.style.cssText = `
        position:fixed;
        inset:0;
        background:rgba(8,6,7,.94);
        color:#eee5d7;
        display:none;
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
        childhood.prime();
        childhood.unlockAudio();
        panel.style.display='flex';
        story.advance('gift');
        prompt.hidden = true;
        panel.hidden = false;

        panel.innerHTML = `
            <small style="letter-spacing:6px">
                THE FIFTH GIFT
            </small>
            <h2>Tara's burgundy scarf</h2>
            <div id="cloth-view"></div>
            <p id="cloth-hint">[E] Lift scarf</p>
        `;

        lifted=false;
        oldEnabled=player.controls.enabled;
        player.controls.enabled=false;
        player.resetMovement?.();

        cloth=createClothGift(
            panel.querySelector('#cloth-view')
        );

        panel.style.pointerEvents='auto';
        player.controls.unlock();

    }

    function visible(show) {
        panel.hidden = !show;
        panel.style.display = show ? 'flex' : 'none';
    }
    window.addEventListener('keydown', e => {
        if (e.code !== 'KeyE' || e.repeat || (!player.controls.isLocked && !active)) return;
        if (story.stage === 'gift' && nearby) {
            e.stopImmediatePropagation();
            showScarf();
        } else if (active && story.stage === 'scarf') {
            e.stopImmediatePropagation();
            if(!lifted) {
                lifted=true;
                cloth.lift();
                panel.querySelector('#cloth-hint').textContent=
                    'Drag to rotate · Scroll to zoom · E to collect';
                return;
            }

            cloth?.dispose();
            cloth=null;
            panel.style.pointerEvents='none';
            player.controls.enabled=oldEnabled;
            player.resetMovement?.();
            story.collect('scarf');
            story.advance('scarf');
            // Keep the chapter IDs used by the ending and memory previews.
            story.advance('memory');
            document.querySelector('#objective').textContent='Show the scarf to Kabir';
            active=false;
            visible(false);
            player.controls.lock();

            const reaction=document.createElement('div');
    watchAvani(reaction,'gift');
            reaction.style.cssText=`
                position:fixed;
                bottom:12%;
                left:10%;
                width:80%;
                text-align:center;
                font:italic 23px Georgia,serif;
                color:#f5eee4;
                text-shadow:0 2px 8px black;
                pointer-events:none;
                z-index:190;
                transition:opacity .8s;
            `;
            reaction.textContent=
                "Tara's scarf! I can't believe Isha found it!";
            document.body.appendChild(reaction);

            avaniAfter('gift',3500,()=>{
                reaction.style.opacity='0';
                setTimeout(()=>reaction.remove(),800);
            });
        }
    });
    player.controls.addEventListener('unlock', () => { if(!active) visible(false); });
    player.controls.addEventListener('lock', () => visible(active));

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
