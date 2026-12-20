import { avaniLine, watchAvani, watchAvaniOnce, avaniStep } from './avani-voice.js';
import * as THREE from 'three';

export function createPostMedication({
    camera, player, sound, onComplete = () => {}
}) {
    let active = false;
    let elapsed = 0;

    const seated = new THREE.Vector3(-2.88, 5.12, -5.1);
    const standing = new THREE.Vector3(-2.30, 5.55, -5.1);

    const overlay = document.createElement('div');
    overlay.hidden = true;

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        z-index:90;
        pointer-events:none;
        background:rgba(0,0,0,1);
    `;

    const subtitle = document.createElement('div');
    subtitle.hidden = true;
    subtitle.style.cssText = `
        position:fixed;
        bottom:12%;
        left:10%;
        width:80%;
        text-align:center;
        color:#fff0df;
        font:19px Georgia,serif;
        text-shadow:0 2px 8px black;
        z-index:91;
        pointer-events:none;
    `;

    document.body.append(overlay, subtitle);

    const smooth = x => {
        x = THREE.MathUtils.clamp(x, 0, 1);
        return x*x*(3-2*x);
    };

    function begin() {
        if (active) return;

        active = true;
        elapsed = 0;
        player.resetMovement();

        camera.position.copy(seated);
        camera.lookAt(-1.8, 4.3, -5.1);

        overlay.hidden = false;
        overlay.style.background = 'rgba(0,0,0,1)';
        subtitle.hidden = true;

        sound.setMemoryMix(0);

        document.querySelector('#crosshair').hidden = true;
        document.querySelector('#objective').hidden = true;
    }

    function update(dt) {
        if (!active) return;

        document.querySelector('#objective').hidden = true;
        document.querySelector('#crosshair').hidden = true;
        document.querySelector('#interaction').hidden = true;

        elapsed += avaniStep('recovery', elapsed, dt, [13]);
        const t = elapsed;

        const recovery = smooth(t / 5);
        const darkness = 1 - smooth(t / 3);

        overlay.style.background =
            `rgba(0,0,0,${darkness})`;

        overlay.style.backdropFilter =
            `blur(${(1-recovery)*7}px)`;

        sound.setMemoryMix(smooth((t-13)/4));

        const gaze = new THREE.Vector3(
            -1.8, 4.3, -5.1
        );

        gaze.lerp(
            new THREE.Vector3(0, 5.65, -6.8),
            smooth((t-4)/4)
        );

        camera.position.copy(seated);

        camera.position.y +=
            Math.sin(t*2.2)*.018*(1-recovery);

        if (t >= 13) {
            camera.position.lerp(
                standing,
                smooth((t-13)/3)
            );

            gaze.lerp(
                new THREE.Vector3(-2.3,5.55,-2.1),
                smooth((t-13)/3)
            );
        }

        camera.lookAt(gaze);

        if (t >= 8 && t < 13) {
            if (subtitle.hidden) {
                const line = 'I feel a little better now. I should probably go back downstairs.';
                subtitle.textContent='Avani: '+line;
                subtitle.hidden=false;
                avaniLine('recovery','Avani',line);
            }
        } else {
            subtitle.hidden=true;
        }

        if (t >= 17) {
            active = false;
            overlay.hidden = true;
            subtitle.hidden = true;

            player.placeUpstairs(
                standing.x, standing.z
            );

            player.resetMovement();
            sound.setMemoryMix(1);

            const objective =
                document.querySelector('#objective');

            objective.textContent = 'Return downstairs';
            objective.hidden = false;

            document.querySelector('#crosshair').hidden = false;

            onComplete();
        }
    }

    return {
        begin,
        update,
        get active() { return active; }
    };
}
