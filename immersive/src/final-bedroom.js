import { avaniLine, watchAvani, watchAvaniOnce, avaniStep } from './avani-voice.js';
import * as THREE from 'three';

export function createFinalBedroom({
    camera, player, avani, sound, opening
}) {
    const view = camera.clone();
    view.layers.enable(1);

    let active = false;
    let elapsed = 0;
    let completed = false;
    let onComplete;
    let entryView = null;
    const originalFov = view.fov;

    function setEntryView(source) {
        entryView = source.clone(false);
    }

    const overlay = document.createElement('div');

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        z-index:230;
        pointer-events:none;
        display:none;
    `;

    overlay.innerHTML = `
        <div class="final-fade" style="
            position:absolute;
            inset:0;
            background:black;
            opacity:1;
        "></div>
        <div class="final-subtitle" style="
            position:absolute;
            bottom:10%;
            left:15%;
            width:70%;
            text-align:center;
            color:#eee5da;
            font:21px Georgia,serif;
            text-shadow:0 2px 12px black;
        "></div>
    `;

    document.body.append(overlay);

    const fade = overlay.querySelector('.final-fade');
    const subtitle = overlay.querySelector('.final-subtitle');
    watchAvani(subtitle,'final');

    const lines = [
        [7, 11, "All this time, I wanted to know what happened to her."],
        [11, 16, "And now I wish I'd never remembered."],
        [16, 20, "I'm sorry, Tara."]
    ];

    function begin(callback) {
        if (active) return;

        active = true;
        completed = false;
        elapsed = 0;
        onComplete = callback;

        player.resetMovement();
        player.controls.enabled = false;

        player.placeUpstairs(-2.1, -5.1);

        avani.setDistress(0);
        avani.sitAt(-2.48, 4.40, -5.1, Math.PI / 2);
        avani.body.visible = true;
        avani.update(0);

        sound.setMemoryMix(.08);
        opening.setMemoryMix(.08);
        sound.setCabinLevel(.3);

        document.querySelector('#objective').hidden = true;
        document.querySelector('#crosshair').hidden = true;
        document.querySelector('#interaction').hidden = true;

        overlay.style.display = 'block';
        fade.style.opacity = entryView ? 0 :
            1 - THREE.MathUtils.smoothstep(elapsed, 0, 3);
    }

    function update(dt) {
        if (!active) return camera;

        elapsed += avaniStep('final', elapsed, Math.min(dt, .05), lines.map(l=>l[1]));

        player.resetMovement();

        const p = THREE.MathUtils.smoothstep(
            elapsed, 0, 20
        );

        view.position.set(
            -1.25 - p * .35,
            5.25 + p * .12,
            -3.65 - p * .35
        );

        view.lookAt(-2.48, 5.40, -5.1);
        avani.body.visible = true;
        avani.update(dt);
        view.layers.enable(1);

        if (entryView) {
            const blend = THREE.MathUtils.smoothstep(
                elapsed, 0, 1.4
            );

            view.position.lerp(
                entryView.position, 1 - blend
            );

            view.quaternion.slerp(
                entryView.quaternion, 1 - blend
            );

            view.fov = THREE.MathUtils.lerp(
                entryView.fov, originalFov, blend
            );
        }

        view.aspect = camera.aspect;
        view.updateProjectionMatrix();

        fade.style.opacity = 1 -
            THREE.MathUtils.smoothstep(elapsed, 0, 3);

        const line = lines.find(
            l => elapsed >= l[0] && elapsed < l[1]
        );

        subtitle.textContent = line ? line[2] : '';

        if (elapsed >= 25 && !completed) {
            completed = true;
            subtitle.textContent = '';
            onComplete?.();
        }

        return view;
    }

    return {
        begin,
        update,
        setEntryView,
        get active() { return active; },
        get completed() { return completed; }
    };
}
