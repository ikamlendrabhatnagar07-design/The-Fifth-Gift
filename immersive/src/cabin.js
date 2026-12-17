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
        0xd6c4aa, 0x493321, 1.3
    );
    scene.add(ambient);

    const ceilingLight = new THREE.PointLight(
        0xffd5a0, 45, 18, 2
    );

    ceilingLight.position.set(0, 3.3, 1);
    ceilingLight.castShadow = true;
    ceilingLight.shadow.bias = -0.0003;
    ceilingLight.shadow.normalBias = 0.035;
    scene.add(ceilingLight);

    // Cold moonlight through the window
    const moonlight = new THREE.PointLight(
        0x91bfff, 35, 12, 2
    );

    moonlight.position.set(5.5, 2.5, 0);
    // Removed staircase window light

    
    // Downstairs window opposite staircase
    const windowGlass = new THREE.MeshPhysicalMaterial({
        color:0x9cbddd,
        transparent:true,
        opacity:0.10,
        roughness:0.15,
        depthWrite:false
    });

    box(0.04,1.6,2.2,-6,2.08,4.7,
        windowGlass,true);

    for(const z of [3.6,4.7,5.8]) {
        box(0.22,1.8,0.12,
            -5.82,2.08,z,darkWood);
    }

    for(const y of [1.25,2.08,2.91]) {
        box(0.22,0.12,2.35,
            -5.82,y,4.7,darkWood);
    }

    // Window sill
    box(0.4,0.12,2.5,
        -5.7,1.2,4.7,darkWood);

    // Night sky outside
    const night=new THREE.MeshBasicMaterial({
        color:0x14283e
    });

    box(0.05,5,6,-9,2.5,4.7,night);

    const trees=new THREE.MeshBasicMaterial({
        color:0x08151d
    });

    for(let i=0;i<10;i++) {
        const h=2+Math.random()*2;

        const tree=new THREE.Mesh(
            new THREE.ConeGeometry(0.6,h,8),
            trees
        );

        tree.position.set(
            -7.8,h/2,2+i*0.6
        );
        scene.add(tree);
    }

    // Curtain rod
    box(0.07,0.07,3,
        -5.48,3.15,4.7,darkWood);

    const curtainMaterial=
        new THREE.MeshStandardMaterial({
            color:0x692c39,
            roughness:1,
            side:THREE.DoubleSide
        });

    for(const z of [3.48,5.92]) {
        const geo=new THREE.PlaneGeometry(
            0.65,2.2,32,16
        );

        const pos=geo.attributes.position;

        for(let i=0;i<pos.count;i++) {
            pos.setZ(i,
                Math.sin(pos.getX(i)*38)*0.07
            );
        }

        geo.computeVertexNormals();

        const curtain=new THREE.Mesh(
            geo,curtainMaterial
        );

        curtain.rotation.y=Math.PI/2;
        curtain.position.set(-5.5,2.05,z);
        curtain.castShadow=true;
        scene.add(curtain);
    }

    const windowLight=new THREE.PointLight(
        0x8ebaff,12,7,2
    );

    windowLight.position.set(-5.4,2.3,4.7);
    scene.add(windowLight);
    return { colliders, fireLight };
}
