import * as THREE from 'three';

export function buildCabin(scene) {
    const colliders = [];

    const wood = new THREE.MeshStandardMaterial({
        color: 0x62432d,
        roughness: 0.85
    });

    const darkWood = new THREE.MeshStandardMaterial({
        color: 0x302019,
        roughness: 0.9
    });

    const floorWood = new THREE.MeshStandardMaterial({
        color: 0x806047,
        roughness: 0.75
    });

    const stone = new THREE.MeshStandardMaterial({
        color: 0x68615a,
        roughness: 1
    });

    function box(w, h, d, x, y, z, material, solid = false) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            material
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        if (solid) {
            mesh.updateMatrixWorld(true);
            colliders.push(
                new THREE.Box3().setFromObject(mesh)
            );
        }

        return mesh;
    }

    // Wooden floorboards
    for (let i = 0; i < 40; i++) {
        box(
            0.295, 0.15, 14,
            -5.85 + i * 0.3, -0.075, 0,
            floorWood
        );
    }

    // Horizontal timber walls
    for (let i = 0; i < 12; i++) {
        const y = 0.16 + i * 0.32;

        box(12, 0.31, 0.3, 0, y, -7, wood, true);
        box(12, 0.31, 0.3, 0, y, 7, wood, true);
        box(0.3, 0.31, 14, -6, y, 0, wood, true);

        // Leave an opening for the window
        if (i >= 4 && i <= 8) {
            box(0.3, 0.31, 5, 6, y, -4.5, wood, true);
            box(0.3, 0.31, 5, 6, y, 4.5, wood, true);
        } else {
            box(0.3, 0.31, 14, 6, y, 0, wood, true);
        }
    }

    // Ceiling and exposed beams
    box(12, 0.2, 14, 0, 3.95, 0, darkWood);

    for (let z = -6; z <= 6; z += 2) {
        box(12, 0.28, 0.28, 0, 3.65, z, darkWood);
    }

    // Winter window
    const winterGlass = new THREE.MeshStandardMaterial({
        color: 0x7294b0,
        emissive: 0x365875,
        emissiveIntensity: 0.7,
        roughness: 0.3
    });

    box(0.08, 1.6, 4, 6, 2.08, 0, winterGlass, true);

    for (const z of [-2, 0, 2]) {
        box(0.25, 1.8, 0.12, 5.85, 2.08, z, darkWood);
    }

    for (const y of [1.23, 2.08, 2.93]) {
        box(0.25, 0.12, 4.1, 5.85, y, 0, darkWood);
    }

    // Stone fireplace
    box(3.2, 0.25, 1.5, 0, 0.125, -5.9, stone, true);
    box(0.65, 2.2, 1, -1.25, 1.1, -6.25, stone, true);
    box(0.65, 2.2, 1, 1.25, 1.1, -6.25, stone, true);
    box(3.2, 0.5, 1.1, 0, 2.1, -6.25, stone, true);
    box(2.1, 1.5, 0.65, 0, 3.05, -6.55, stone);
    box(3.5, 0.18, 1.3, 0, 2.45, -6.15, darkWood);

    const fireLight = new THREE.PointLight(
        0xff8a35, 35, 12, 2
    );

    fireLight.position.set(0, 0.85, -5.5);
    fireLight.castShadow = true;
    fireLight.shadow.mapSize.set(1024, 1024);
    scene.add(fireLight);

    // Warm interior lighting
    const ambient = new THREE.HemisphereLight(
        0xd6c4aa, 0x493321, 1.3
    );
    scene.add(ambient);

    const ceilingLight = new THREE.PointLight(
        0xffd5a0, 45, 18, 2
    );

    ceilingLight.position.set(0, 3.3, 1);
    ceilingLight.castShadow = true;
    scene.add(ceilingLight);

    // Cold moonlight through the window
    const moonlight = new THREE.PointLight(
        0x91bfff, 35, 12, 2
    );

    moonlight.position.set(5.5, 2.5, 0);
    scene.add(moonlight);

    return { colliders, fireLight };
}
