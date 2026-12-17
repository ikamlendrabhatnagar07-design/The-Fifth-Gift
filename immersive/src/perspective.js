import * as THREE from 'three';

export function createPerspective(camera, player, avani, colliders) {
    const view = camera.clone();
    camera.layers.disable(1);
    view.layers.enable(1);

    let enabled = false;

    const offset = new THREE.Vector3();
    const target = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const ray = new THREE.Ray();
    const hit = new THREE.Vector3();

    window.addEventListener('keydown', e => {
        if (e.code !== 'KeyV' || e.repeat) return;
        if (!player.controls.isLocked) return;

        enabled = !enabled;
        avani.setThirdPerson(enabled);

        view.position.copy(camera.position);
        view.quaternion.copy(camera.quaternion);
    });

    function update(dt) {
        if (!enabled) return camera;

        camera.updateMatrixWorld(true);

        offset.set(0.55, 0.45, 2.8);
        offset.applyQuaternion(camera.quaternion);

        target.copy(camera.position).add(offset);

        direction.subVectors(target, camera.position);
        let distance = direction.length();
        direction.normalize();

        ray.set(camera.position, direction);

        for (const collider of colliders) {
            if (ray.intersectBox(collider, hit)) {
                const d = hit.distanceTo(camera.position);
                distance = Math.min(
                    distance,
                    Math.max(0, d - 0.18)
                );
            }
        }

        target.copy(camera.position)
            .addScaledVector(direction, distance);

        view.position.copy(target);
        view.quaternion.copy(camera.quaternion);

        view.aspect = camera.aspect;
        view.fov = camera.fov;
        view.far = camera.far;
        view.updateProjectionMatrix();
        view.updateMatrixWorld(true);

        if (distance > 0.8) {
            view.layers.enable(1);
        } else {
            view.layers.disable(1);
        }

        return view;
    }

    return {
        update,
        get enabled() {
            return enabled;
        }
    };
}
