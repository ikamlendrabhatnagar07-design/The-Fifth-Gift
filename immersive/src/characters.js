import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import devFile from './characters/dev-animated.glb?url';

import ishaFile from './characters/isha-animated.glb?url';

export function createCharacters(scene, camera) {
    const loader = new GLTFLoader();
    const mixers = [];
    const characters = {};
    const devActions = {};
    let currentAction = null;
    const ishaActions = {};
    let currentIshaAction = null;

    loader.load(devFile, (gltf) => {
        const model = gltf.scene;
        const group = new THREE.Group();

        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());

        // Normalise Dev to 183 cm.
        model.scale.multiplyScalar(1.83 / size.y);
        model.updateMatrixWorld(true);

        bounds.setFromObject(model);

        const center = bounds.getCenter(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= bounds.min.y;

        model.traverse(obj => {
            if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        });

        group.add(model);
        group.name = 'Dev';

        // Temporary standing position for testing.
        group.position.set(2.3, 0.02, -3.3);
        group.rotation.y = -Math.PI / 6;

        scene.add(group);

        characters.dev = group;

        console.log('Dev loaded successfully');
        console.log('Dev animations:',
            gltf.animations.map(a => a.name));

        if (gltf.animations.length) {
            const mixer = new THREE.AnimationMixer(model);

            gltf.animations.forEach(clip => {
                devActions[clip.name] = mixer.clipAction(clip);
            });

            currentAction = devActions['Standing 02'];

            if (currentAction) currentAction.play();

            mixers.push(mixer);
        }

        model.traverse(obj => {
            if (obj.isMesh) {
                console.log('Dev mesh:', obj.name,
                    obj.material);
            }
        });

    }, undefined, error => {
        console.error('Dev loading failed:', error);
    });


    loader.load(ishaFile, (gltf) => {
        const model = gltf.scene;
        const group = new THREE.Group();

        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());

        model.scale.multiplyScalar(1.67 / size.y);
        model.updateMatrixWorld(true);

        bounds.setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= bounds.min.y;

        model.traverse(obj => {
            if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        });

        group.add(model);
        group.name = 'Isha';
        group.position.set(-1.5, 0.02, -3.3);
        group.rotation.y = Math.PI / 6;

        scene.add(group);
        characters.isha = group;

        const mixer = new THREE.AnimationMixer(model);

        gltf.animations.forEach(clip => {
            ishaActions[clip.name] = mixer.clipAction(clip);
        });

        currentIshaAction = ishaActions['Anrico Standing 11'];

        if (currentIshaAction) {
            currentIshaAction.play();
        }

        mixers.push(mixer);

        console.log('Isha loaded successfully');
        console.log('Isha animations:', Object.keys(ishaActions));

    }, undefined, error => {
        console.error('Isha loading failed:', error);
    });

    return {
        characters,

        playDev(name) {
            const next = devActions[name];

            if (!next || next === currentAction) return;

            next.reset().setEffectiveWeight(1).play();

            if (currentAction) {
                currentAction.crossFadeTo(next, 0.4, false);
            }

            currentAction = next;
        },
        playIsha(name) {
            const next = ishaActions[name];

            if (!next || next === currentIshaAction) return;

            next.reset().setEffectiveWeight(1).play();

            if (currentIshaAction) {
                currentIshaAction.crossFadeTo(next, 0.4, false);
            }

            currentIshaAction = next;
        },

        update(dt) {
            mixers.forEach(mixer => mixer.update(dt));

            const isha = characters.isha;

            if (isha && camera) {
                const dx = camera.position.x - isha.position.x;
                const dz = camera.position.z - isha.position.z;
                const distance = Math.hypot(dx, dz);

                if (distance < 2.5 &&
                    Math.abs(camera.position.y - isha.position.y) < 2.5) {

                    const target = Math.atan2(dx, dz);

                    const difference = Math.atan2(
                        Math.sin(target - isha.rotation.y),
                        Math.cos(target - isha.rotation.y)
                    );

                    isha.rotation.y += difference *
                        (1 - Math.exp(-3 * dt));
                }
            }


            const dev = characters.dev;

            if (dev && camera) {
                const dx = camera.position.x - dev.position.x;
                const dz = camera.position.z - dev.position.z;
                const distance = Math.hypot(dx, dz);

                if (distance < 2.5 &&
                    Math.abs(camera.position.y - dev.position.y) < 2.5) {

                    const target = Math.atan2(dx, dz);

                    const difference = Math.atan2(
                        Math.sin(target - dev.rotation.y),
                        Math.cos(target - dev.rotation.y)
                    );

                    dev.rotation.y += difference *
                        (1 - Math.exp(-3 * dt));
                }
            }
        }
    };
}
