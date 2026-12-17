import * as THREE from 'three';
import { PointerLockControls } from
    'three/addons/controls/PointerLockControls.js';

export function createPlayer(camera, colliders) {
    const controls = new PointerLockControls(
        camera, document.body
    );

    const keys = new Set();
    const velocity = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();

    camera.position.set(0, 1.7, 4);

    window.addEventListener('keydown', e => {
        keys.add(e.code);
    });

    window.addEventListener('keyup', e => {
        keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
        keys.clear();
        velocity.set(0, 0, 0);
    });

    controls.addEventListener('unlock', () => {
        keys.clear();
        velocity.set(0, 0, 0);
    });

    function canMove(x, z) {
        const body = new THREE.Box3(
            new THREE.Vector3(x - 0.3, 0.1, z - 0.3),
            new THREE.Vector3(x + 0.3, 1.85, z + 0.3)
        );

        return !colliders.some(
            collider => collider.intersectsBox(body)
        );
    }

    function update(dt) {
        if (!controls.isLocked) return;

        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();

        right.crossVectors(forward, camera.up).normalize();

        const direction = new THREE.Vector3();

        if (keys.has('KeyW')) direction.add(forward);
        if (keys.has('KeyS')) direction.sub(forward);
        if (keys.has('KeyD')) direction.add(right);
        if (keys.has('KeyA')) direction.sub(right);

        const sprint =
            keys.has('ShiftLeft') || keys.has('ShiftRight');

        const speed = sprint ? 4.2 : 2.6;

        direction.normalize().multiplyScalar(speed);

        velocity.lerp(
            direction, 1 - Math.exp(-12 * dt)
        );

        const x = camera.position.x + velocity.x * dt;
        const z = camera.position.z + velocity.z * dt;

        if (canMove(x, camera.position.z)) {
            camera.position.x = x;
        }

        if (canMove(camera.position.x, z)) {
            camera.position.z = z;
        }

        camera.position.y = 1.7 +
            Math.sin(performance.now() * 0.009) *
            Math.min(velocity.length() / 4, 1) * 0.018;
    }

    return { controls, update };
}
