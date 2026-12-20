import { avaniPlay, avaniStep, stopAvani } from './avani-voice.js';
import * as THREE from 'three';

export function createSilenceCinematic({
    camera, player, avani, sound
}) {
    const view = camera.clone();
    view.layers.enable(1);

    let active = false;
    let startedAt = 0, storyTime = 0;
    let onComplete;

    const music = new Audio(
        '/assets/original/audio/bgm/childhood.mp3'
    );

    const voice = new Audio(
        new URL('./audio/voices/avani/silence-avani.wav',import.meta.url).href
    );

    music.volume = .12;
    voice.volume = 1.0;

    const overlay = document.createElement('div');

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        z-index:900;
        pointer-events:none;
        display:none;
    `;

    overlay.innerHTML = `
        <div style="position:absolute;top:0;
            width:100%;height:9%;background:black">
        </div>

        <div style="position:absolute;bottom:0;
            width:100%;height:9%;background:black">
        </div>

        <div class="silence-fade" style="
            position:absolute;inset:0;
            background:black;opacity:1">
        </div>

        <div class="silence-subtitle" style="
            position:absolute;bottom:14%;
            left:15%;width:70%;
            text-align:center;
            color:#eee5da;
            font:22px Georgia,serif;
            text-shadow:0 2px 12px black">
        </div>
    `;

    document.body.append(overlay);

    const fade = overlay.querySelector('.silence-fade');
    const subtitle = overlay.querySelector('.silence-subtitle');

    function begin(callback) {
        if(active) return;

        active = true;
        startedAt = performance.now();
        storyTime=0;
        onComplete = callback;

        player.resetMovement();
        player.controls.enabled = false;

        avani.sitAt(
            -2.48,4.40,-5.1,Math.PI/2
        );

        sound.setMemoryMix?.(0);

        overlay.style.display = 'block';
        fade.style.opacity = 1;

        music.currentTime = 0;
        music.play().catch(()=>{});

        subtitle.textContent="I'm sorry, Tara.";
        voice.currentTime = 0;
        avaniPlay('silence','silence-avani.wav',voice);
    }

    function update(dt) {
        if(!active) return camera;

        const now=performance.now();
        const delta=Math.min(.15,Math.max(0,(now-startedAt)/1000));
        startedAt=now;
        storyTime+=avaniStep('silence',storyTime,delta,[12]);
        const t=storyTime;

        const p = THREE.MathUtils.smoothstep(
            t,0,12
        );

        view.position.set(
            -1.25, 5.25, -3.65
        );

        view.lookAt(-2.48,5.40,-5.1);

        view.fov = 65;
        view.aspect = camera.aspect;
        view.updateProjectionMatrix();

        if(t<4){
            subtitle.textContent =
                "I'm sorry, Tara.";
        } else if(t<9){
            subtitle.textContent =
                "I don't know how to carry on with what I've done.";
        } else if(t<12){
            subtitle.textContent =
                "I wish I could take it all back.";
        } else {
            subtitle.textContent = '';
        }

        fade.style.opacity = Math.max(
            1-THREE.MathUtils.smoothstep(t,0,1),
            THREE.MathUtils.smoothstep(t,12,16)
        );

        music.volume = .12 *
            (1-THREE.MathUtils.smoothstep(t,15,17));

        if(t>=17) finish();

        return view;
    }

    function finish(){
        if(!active) return;

        active=false;
        music.pause();
        stopAvani('silence');
        voice.pause();

        overlay.style.display='none';
        subtitle.textContent='';

        onComplete?.();
    }

    return {
        begin,
        update,
        finish,
        get active(){return active;}
    };
}
