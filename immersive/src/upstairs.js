import { aroundHatch } from './attic-layout.js';
import * as THREE from 'three';

export function buildUpstairs(scene) {
    const colliders = [];
    const pine = new THREE.MeshStandardMaterial({
        color: 0xc58d50, roughness: 0.65
    });
    const dark = new THREE.MeshStandardMaterial({
        color: 0x56321c, roughness: 0.6
    });
    const metal = new THREE.MeshStandardMaterial({
        color: 0x191919, metalness: 0.7,
        roughness: 0.4
    });
    const quilt = new THREE.MeshStandardMaterial({
        color: 0x722e40, roughness: 1
    });
    const linen = new THREE.MeshStandardMaterial({
        color: 0xe9dfcf, roughness: 1
    });

    function box(w,h,d,x,y,z,mat,solid=false) {
        const m = new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),mat
        );
        m.position.set(x,y,z);
        m.castShadow = true;
        m.receiveShadow = true;
        scene.add(m);

        if(solid) {
            m.updateMatrixWorld(true);
            colliders.push(
                new THREE.Box3().setFromObject(m)
            );
        }
        return m;
    }

    // Upstairs exterior walls
    for(let i=0;i<12;i++) {
        const y=4+i*0.32;
        if(i >= 3 && i <= 8) {
            box(5.1,0.31,0.3,-3.45,y,-7,pine,true);
            box(4.1,0.31,0.3,3.95,y,-7,pine,true);
        } else {
            box(12,0.31,0.3,0,y,-7,pine,true);
        }
        box(12,0.31,0.3,0,y,7,pine,true);
        box(0.3,0.31,14,-6,y,0,pine,true);
        box(0.3,0.31,14,6,y,0,pine,true);
    }

    // Upper ceiling
    aroundHatch(-6,6,-7,7,(x0,x1,z0,z1)=>{
        box(
            x1-x0,.2,z1-z0,
            (x0+x1)/2,7.9,(z0+z1)/2,dark
        );
    });

    // Loft boards built by floors.js.

    // Staircase along the right wall
    const steps=20;
    const rise=3.85/steps;
    const run=0.36;

    for(let i=0;i<steps;i++) {
        const h=(i+1)*rise;
        const z=5.02-i*run;

        box(1.65,h-0.06,run,
            4.85,(h-0.06)/2,z,pine);

        box(1.75,0.055,run+0.02,
            4.85,h-0.0275,z,dark);

        // Stair balusters terminate INSIDE the sloping rail, not through its top.
        const railCenter=2.875-(z-1.6)*rise/run;
        const postBottom=h-.008;
        const postHeight=railCenter-postBottom;
        box(0.045,postHeight,0.045,
            4.02,postBottom+postHeight/2,z,metal,true);
    }

    // Sloped wooden handrail
    const rail=box(
        0.12,0.12,Math.hypot(7.2,3.85),
        4.02,2.875,1.6,dark
    );
    rail.rotation.x=Math.atan2(3.85,7.2);

    // Upstairs balcony railing
    for(let x=-5.7;x<3.9;x+=0.25) {
        box(0.045,1,0.045,
            x,4.35,-2.05,metal,true);
    }
    box(9.7,0.12,0.15,
        -0.9,4.85,-2.05,dark);

    // Two new room partitions and doorways are built by rooms.js.
    // Seal the original upper wall/ceiling gaps on west and south.
    box(.30,.16,14,-6,7.74,0,pine,true);
    box(12,.16,.30,0,7.74,7,pine,true);

    // Double bed
    box(2.8,0.35,2.2,-4.15,4.1,-5.1,dark,true);
    box(2.7,0.24,2.1,-4.15,4.39,-5.1,linen);
    box(1.9,0.16,2.12,-3.8,4.57,-5.1,quilt);
    box(0.18,1.15,2.3,-5.65,4.45,-5.1,dark);

    // Pillows
    for(const z of [-5.65,-4.55]) {
        box(0.48,0.2,0.85,-5.1,4.58,z,linen);
    }

    // Bedside tables and lamps
    for(const z of [-6.48,-3.75]) {
        const x = -5.15;
        box(0.65,0.7,0.65,x,4.2,z,dark,true);
        box(0.08,0.35,0.08,x,4.72,z,metal);

        const shade=new THREE.Mesh(
            new THREE.CylinderGeometry(0.16,0.3,0.32,24),
            new THREE.MeshStandardMaterial({
                color:0xffdeb0,
                emissive:0xffb85c,
                emissiveIntensity:0.6
            })
        );
        shade.position.set(x,4.98,z);
        scene.add(shade);

        const light=new THREE.PointLight(
            0xffc184,5,6,2
        );
        light.position.set(x,4.9,z);
        scene.add(light);
    }

    // Wardrobe built by interior-upgrade.js.

    // Character photo frames deliberately omitted until new artwork is ready.

    const upperLight=new THREE.PointLight(
        0xffd4a0,15,12,2
    );
    upperLight.position.set(0,7,-4.5);
    scene.add(upperLight);

    
    // Bedroom window built by windows.js.
    return {colliders,update:()=>{}};
}
