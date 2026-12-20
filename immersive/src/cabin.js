import * as THREE from 'three';

export function buildCabin(scene) {
    const colliders = [];

    const wood = new THREE.MeshStandardMaterial({
        color: 0xc58d50,
        roughness: 0.85
    });

    const darkWood = new THREE.MeshStandardMaterial({
        color: 0x302019,
        roughness: 0.9
    });

    const floorWood = new THREE.MeshStandardMaterial({
        color: 0x795033,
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

    // Ground floor built by floors.js.

    // Horizontal timber walls
    for (let i = 0; i < 12; i++) {
        const y = 0.16 + i * 0.32;

        box(12, 0.31, 0.3, 0, y, -7, wood, true);
        box(12, 0.31, 0.3, 0, y, 7, wood, true);
        if(i>=4 && i<=8) {
            box(0.3,0.31,10.6,-6,y,-1.7,wood,true);
            box(0.3,0.31,1.2,-6,y,6.4,wood,true);
        } else {
            box(0.3,0.31,14,-6,y,0,wood,true);
        }

        box(0.3,0.31,14,6,y,0,wood,true);
    }

    // Ceiling and exposed beams
    // Replaced by upstairs architecture

    for (let z = -6; z <= 6; z += 2) {
        // Removed to allow double-height interior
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
    fireLight.shadow.bias = -0.0003;
    fireLight.shadow.normalBias = 0.035;
    fireLight.shadow.mapSize.set(1024, 1024);
    scene.add(fireLight);

    // Warm interior lighting
    const ambient = new THREE.HemisphereLight(
        0xffe2c3, 0x9b8068, 1.8
    );
    scene.add(ambient);

    const ceilingLight = new THREE.PointLight(
        0xffd5a0, 25, 18, 2
    );

    ceilingLight.position.set(0, 3.3, 1);
    ceilingLight.castShadow = true;
    ceilingLight.shadow.bias = -0.0003;
    ceilingLight.shadow.normalBias = 0.035;
    scene.add(ceilingLight);

    // Soft local fill keeps the timber walls readable without extra shadow passes.
    for (const [x, y, z] of [[-3.5, 2.6, -3.5], [3.5, 2.6, -3.5], [0, 2.8, 3.5]]) {
        const fill = new THREE.PointLight(0xffd9b0, 18, 9, 2);
        fill.position.set(x, y, z);
        scene.add(fill);
    }

    // Cold moonlight through the window
    const moonlight = new THREE.PointLight(
        0x91bfff, 35, 12, 2
    );

    moonlight.position.set(5.5, 2.5, 0);
    // Removed staircase window light

    
    // Downstairs window built by windows.js.

    return { colliders, fireLight };
}
