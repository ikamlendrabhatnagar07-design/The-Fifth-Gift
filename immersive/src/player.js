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

    let level = 0;

    function floorHeight(x,z) {
        if(x >= 4.05 && x <= 5.75 &&
           z <= 5.2 && z >= -2.0) {
            return Math.min(3.85,
                Math.max(0,
                    (5.2-z)/7.2*3.85
                )
            );
        }
        if(level > 3.5 && z <= -2) return 3.85;
        return 0;
    }

    function canMove(x, z) {
        const h = floorHeight(x,z);

        if(Math.abs(h-level)>0.35) return false;
        if(x < -5.5 || x > 5.5 ||
           z < -6.5 || z > 6.5) return false;
        const body = new THREE.Box3(
            new THREE.Vector3(x - 0.3, h + 0.1, z - 0.3),
            new THREE.Vector3(x + 0.3, h + 1.85, z + 0.3)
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

        level = floorHeight(
            camera.position.x,
            camera.position.z
        );

        camera.position.y += (
            level + 1.7 - camera.position.y
        ) * Math.min(dt * 9,1);

        camera.position.y +=
            Math.sin(performance.now() * 0.009) *
            Math.min(velocity.length() / 4, 1) * 0.002;
    }

    return { controls, update };
}
