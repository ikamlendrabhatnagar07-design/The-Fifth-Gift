import { avaniLine, watchAvani, watchAvaniOnce, avaniStep } from './avani-voice.js';
import * as THREE from 'three';

export function createPostDiaryCinematic(
    camera, player, avani, sound, objective, tearEffect
) {
    const view = camera.clone();
    view.layers.enable(1);

    let active = false;
    let finished = false;
    let elapsed = 0;
    let previousLine = null;
    let tearsStarted = false;
    let previousControls = true;

    const reducedMotion = matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    const overlay = document.createElement('div');
    overlay.id = 'post-diary-tears';

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        pointer-events:none;
        z-index:80;
        display:none;
        overflow:hidden;
    `;

    overlay.innerHTML = `
        <div class="tear-film" style="
            position:absolute;
            inset:0;
            backdrop-filter:blur(3px);
            -webkit-backdrop-filter:blur(3px);
            mask-image:linear-gradient(
                transparent 30%, black 100%
            );
            opacity:0;
        "></div>

        <div class="tear-water" style="
            position:absolute;
            bottom:-8%;
            left:-5%;
            width:110%;
            height:35%;
            border-radius:45% 55% 0 0;
            background:linear-gradient(
                0deg,
                rgba(200,220,240,.12),
                rgba(255,255,255,.02)
            );
            box-shadow:0 -2px 12px
                rgba(255,230,200,.15);
            backdrop-filter:blur(7px);
            opacity:0;
        "></div>

        <div class="tear-blink" style="
            position:absolute;
            inset:0;
            background:black;
            opacity:0;
        "></div>

        <div class="argument-subtitle" style="
            position:absolute;
            bottom:9%;
            left:10%;
            width:80%;
            text-align:center;
            color:#eee5da;
            font:19px Georgia,serif;
            text-shadow:0 2px 8px black;
        "></div>
    `;

    document.body.appendChild(overlay);

    const film = overlay.querySelector('.tear-film');
    const water = overlay.querySelector('.tear-water');
    const blink = overlay.querySelector('.tear-blink');
    const subtitle = overlay.querySelector(
        '.argument-subtitle'
    );
    watchAvani(subtitle,'argument');

    const lines = [
        [8, 11, "Kabir: Don't pretend you cared about her."],
        [11, 13, "Dev: Kabir, not tonight."],
        [13, 17, "Kabir: You had everything. She loved you, and you still managed to hurt her."],
        [17, 20, "Dev: You think you know everything that happened?"],
        [20, 23, "Kabir: She deserved better than you."],
        [23, 27, "Dev: And what? You think she would've been happier with you?", {tears:true}],
        [28, 30, "Kabir: Don't you dare."],
        [31, 34, "Avani: What are they talking about?"]
    ];

    function begin() {
        if (active || finished) return;

        active = true;
        elapsed = 0;

        previousControls = player.controls.enabled;
        player.controls.enabled = false;
        player.resetMovement();

        player.placeUpstairs(-2.1, -5.1);

        avani.sitAt(-2.48, 4.40, -5.1, Math.PI/2);

        sound.setMemoryMix(.18);
        sound.setCabinLevel(.4);

        objective.hidden = true;
        objective.style.display = 'none';
        overlay.style.display = 'block';
    }

    function finish() {
        tearEffect.stopTearEffect();
        active = false;
        finished = true;

        overlay.style.display = 'none';
        avani.leaveDinner();

        player.placeUpstairs(-2.1, -5.1);
        camera.lookAt(-1, 5.55, -3.4);

        player.resetMovement();
        player.controls.enabled = previousControls;

        sound.setMemoryMix(1);
        sound.setCabinLevel(1);

        objective.hidden = false;
        objective.style.display = '';
        objective.textContent =
            "Investigate the voices";
    }

    function update(dt) {
        if (!active) return camera;

        elapsed += avaniStep('argument', elapsed, Math.min(dt, .05), [9]);

        if(elapsed >= 2 && !tearsStarted){

            tearsStarted = true;

            tearEffect.startTearEffect({
                intensity:1,
                duration:7
            });
        }


        avani.update(dt);

        if (elapsed < 6) {
            const p = elapsed / 6;

            view.position.set(
                -1.25 - p * .35,
                5.25 + p * .12,
                -3.65 - p * .35
            );

            view.lookAt(-2.48, 5.54, -5.1);
            view.layers.enable(1);
        } else {
            view.layers.disable(1);

            view.position.set(-2.48, 5.57, -5.1);

            view.lookAt(
                -1.1,
                4.9 + Math.min(elapsed - 6, 20) * .025,
                -4.2
            );
        }

        view.aspect = camera.aspect;
        view.updateProjectionMatrix();

        const tears = THREE.MathUtils.clamp(
            (elapsed - 6) / 10, 0, 1
        );

        const clear = elapsed > 31
            ? Math.max(0, 1 - (elapsed - 31) / 4)
            : 1;

        film.style.opacity = 0;
        water.style.opacity = 0;

        if (!reducedMotion.matches) {
            water.style.transform =
                `translateY(${Math.sin(elapsed * 1.3) * 3}px)`;
        }

        const blinkAmount = Math.max(
            0,
            1 - Math.abs(elapsed - 30.7) / .18
        );

        blink.style.opacity = 0;

        const line = lines.find(
            l => elapsed >= l[0] && elapsed < l[1]
        );

        subtitle.textContent = elapsed >= 6
        ? "Avani: What's going on down there?"
        : '';

        if(line !== previousLine){
            if(line?.[3]?.tears && !tearsStarted){
                tearEffect.startTearEffect({
                    intensity:1,
                    duration:8
                });
            }
            previousLine = line;
        }


        if (elapsed >= 9) {
            finish();
            return camera;
        }

        return view;
    }

    return {
        begin,
        update,
        get active() { return active; },
        get finished() { return finished; }
    };
}
