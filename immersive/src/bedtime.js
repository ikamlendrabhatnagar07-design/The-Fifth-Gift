import * as THREE from 'three';

export function createBedtime({camera, player, story, journal, sound}) {
    let active = false;
    let elapsed = 0;
    let completed = false;

    const startPosition = new THREE.Vector3();
    const startRotation = new THREE.Quaternion();

    const pillow = new THREE.Vector3(-5.05, 4.91, -4.55);
    const targetRotation = new THREE.Quaternion()
        .setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));

    const overlay = document.createElement('div');

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        background:black;
        opacity:0;
        z-index:200;
        pointer-events:none;
    `;

    const hint = document.createElement('div');

    hint.style.cssText = `
        position:fixed;
        bottom:22%;
        left:0;
        right:0;
        text-align:center;
        color:#eadbc4;
        font:16px Georgia,serif;
        text-shadow:0 2px 6px black;
        z-index:85;
        pointer-events:none;
        display:none;
    `;

    hint.textContent = 'E · Lie down';

    document.body.append(overlay, hint);

    function nearBed() {
        const p = camera.position;

        return p.y > 4.5 &&
            p.y < 6.5 &&
            Math.abs(p.x + 3.85) < 2.5 &&
            Math.abs(p.z + 5.1) < 1.9;
    }

    function ready() {
        return story.hasEvidence('journal-written') &&
            !journal.active &&
            player.controls.isLocked &&
            !active &&
            !completed &&
            nearBed();
    }

    window.addEventListener('keydown', e => {
        if (e.code !== 'KeyE' || e.repeat || !ready()) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        active = true;
        elapsed = 0;

        startPosition.copy(camera.position);
        startRotation.copy(camera.quaternion);

        player.resetMovement();

        hint.style.display = 'none';
        document.querySelector('#objective').hidden = true;
        document.querySelector('#crosshair').hidden = true;

    }, true);

    function smooth(x) {
        x = THREE.MathUtils.clamp(x, 0, 1);
        return x * x * (3 - 2 * x);
    }

    function update(dt) {
        hint.style.display = ready() ? 'block' : 'none';

        if (!active) return;

        elapsed += dt;
        player.resetMovement();

        const motion = smooth(elapsed / 3.5);

        camera.position.lerpVectors(
            startPosition, pillow, motion
        );

        camera.quaternion.slerpQuaternions(
            startRotation, targetRotation, motion
        );

        overlay.style.opacity = smooth((elapsed - 2.5) / 3);

        if (elapsed >= 5.5 && !completed) {
            completed = true;
            story.collect('bedtime-complete');

            window.dispatchEvent(
                new CustomEvent('bedtime-complete')
            );
        }
    }

    return {
        update,
        get active() { return active; },
        get completed() { return completed; }
    };
}

