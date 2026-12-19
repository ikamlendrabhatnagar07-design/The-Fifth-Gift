import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import bookURL from './assets/journal/old-book.glb?url';

export function loadLeatherJournal(holder) {

    new GLTFLoader().load(bookURL, gltf => {

        const model = gltf.scene;
        const remove = [];

        model.traverse(obj => {

            if (obj.isLight || obj.isCamera) {
                remove.push(obj);
                return;
            }

            if (!obj.isMesh) return;

            if (!/^(cover|pages)(_\d+)?$/i.test(obj.name)) {
                remove.push(obj);
                return;
            }

            obj.castShadow = true;
            obj.receiveShadow = true;

            const damage = material => {
                const m = material.clone();

                m.color.multiply(
                    new THREE.Color(
                        /cover/i.test(obj.name)
                        ? '#584238'
                        : '#927653'
                    )
                );

                m.roughness = .98;
                m.metalness = 0;

                return m;
            };

            obj.material = Array.isArray(obj.material)
                ? obj.material.map(damage)
                : damage(obj.material);
        });

        remove.forEach(obj => obj.removeFromParent());

        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());

        if (bounds.isEmpty()) {
            console.error('No usable journal meshes');
            return;
        }

        const scale = .32 / Math.max(size.x,size.z);

        model.scale.multiplyScalar(scale);
        model.updateMatrixWorld(true);

        bounds.setFromObject(model);

        const center = bounds.getCenter(new THREE.Vector3());

        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= bounds.min.y;

        holder.clear();
        holder.add(model);

        console.log('[JOURNAL] Leather model loaded');

    }, undefined, error => {
        console.error('[JOURNAL] Model loading failed',error);
    });
}
