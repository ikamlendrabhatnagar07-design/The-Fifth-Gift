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
    box(12,0.2,14,0,7.9,0,dark);

    // Bedroom floor and landing
    for(let i=0;i<40;i++) {
        box(0.295,0.2,5,
            -5.85+i*0.3,3.75,-4.5,dark);
    }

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

        // Black metal balusters
        box(0.045,0.95,0.045,
            3.98,h+0.475,z,metal,true);
    }

    // Sloped wooden handrail
    const rail=box(
        0.12,0.12,Math.hypot(7.2,3.85),
        3.98,2.875,1.6,dark
    );
    rail.rotation.x=Math.atan2(3.85,7.2);

    // Upstairs balcony railing
    for(let x=-5.7;x<3.9;x+=0.25) {
        box(0.045,1,0.045,
            x,4.35,-2.05,metal,true);
    }
    box(9.7,0.12,0.15,
        -0.9,4.85,-2.05,dark);

    // Bedroom partition with doorway
    box(7.8,3.7,0.16,-1.95,5.7,-3.3,pine,true);
    box(2.1,3.7,0.16,4.8,5.7,-3.3,pine,true);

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

    // Wardrobe
    box(1.8,2.6,0.65,4.4,5.15,-6.35,dark,true);

    for(const x of [3.95,4.85]) {
        box(0.86,2.45,0.07,x,5.15,-5.99,pine);
        box(0.05,0.18,0.08,x+0.25,5.1,-5.92,metal);
    }

    // Framed character portraits
    const loader=new THREE.TextureLoader();

    function portrait(name,x,y,z,rotation) {
        const group=new THREE.Group();

        const frame=new THREE.Mesh(
            new THREE.BoxGeometry(0.85,1.05,0.08),
            dark
        );
        group.add(frame);

        const texture=loader.load(
            '/assets/original/'+name+'.webp'
        );

        texture.colorSpace=THREE.SRGBColorSpace;

        // Select calm, mouth-closed portrait
        texture.repeat.set(0.5,0.5);
        texture.offset.set(0,0.5);

        const photo=new THREE.Mesh(
            new THREE.PlaneGeometry(0.72,0.92),
            new THREE.MeshStandardMaterial({
                map:texture,
                roughness:0.9
            })
        );

        photo.position.z=0.045;
        group.add(photo);
        group.position.set(x,y,z);
        group.rotation.y=rotation;
        scene.add(group);
    }

    portrait('kabir',-5.8,2.3,2,Math.PI/2);
    portrait('isha',-5.8,2.3,0.7,Math.PI/2);
    portrait('dev',-5.8,2.3,-0.6,Math.PI/2);

    const upperLight=new THREE.PointLight(
        0xffd4a0,15,12,2
    );
    upperLight.position.set(0,7,-4.5);
    scene.add(upperLight);

    
    // Bedroom window
    const wx = 0.5;
    const wy = 5.76;

    const sky = new THREE.MeshBasicMaterial({
        color: 0x142c49
    });

    box(8,5,0.08,wx,wy,-10,sky);

    const glass = new THREE.MeshPhysicalMaterial({
        color: 0x9abbd8,
        transparent: true,
        opacity: 0.12,
        roughness: 0.15,
        depthWrite: false
    });

    box(2.8,1.92,0.04,wx,wy,-7,glass,true);

    // Wooden window frame
    for(const x of [-0.9,0.5,1.9]) {
        box(0.13,2.05,0.2,x,wy,-6.78,dark);
    }

    for(const y of [4.8,5.76,6.72]) {
        box(2.95,0.13,0.2,wx,y,-6.78,dark);
    }

    box(3.1,0.12,0.4,wx,4.75,-6.68,pine);

    // Curtain rod
    box(3.65,0.065,0.065,wx,6.95,-6.45,metal);

    const curtainMat = new THREE.MeshStandardMaterial({
        color: 0x652535,
        roughness: 1,
        side: THREE.DoubleSide
    });

    // Folded curtain fabric
    for(const side of [-1,1]) {
        const geometry = new THREE.PlaneGeometry(
            0.85,2.4,40,24
        );

        const pos = geometry.attributes.position;

        for(let i=0;i<pos.count;i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);

            pos.setZ(i,
                Math.sin(x*36)*0.075 +
                Math.sin(y*3)*0.025
            );
        }

        geometry.computeVertexNormals();

        const curtain = new THREE.Mesh(
            geometry,curtainMat
        );

        curtain.position.set(
            wx+side*1.45,5.7,-6.43
        );

        curtain.castShadow = true;
        scene.add(curtain);
    }

    // Cold moonlight
    const bedroomMoon = new THREE.PointLight(
        0x8ebaff,9,7,2
    );

    bedroomMoon.position.set(wx,wy,-6.4);
    scene.add(bedroomMoon);

    // Snowy pine silhouettes outside
    const treeMat = new THREE.MeshBasicMaterial({
        color:0x0b1926
    });

    for(let i=0;i<12;i++) {
        const x=-3+i*0.65;
        const height=1.8+Math.random()*1.8;

        const tree=new THREE.Mesh(
            new THREE.ConeGeometry(0.65,height,7),
            treeMat
        );

        tree.position.set(
            x,4.3+height/2,-8.8-Math.random()*0.6
        );

        scene.add(tree);
    }

    // Animated outdoor snowfall
    const snowPositions = new Float32Array(450*3);

    for(let i=0;i<450;i++) {
        snowPositions[i*3] = -3+Math.random()*7;
        snowPositions[i*3+1] = 4+Math.random()*4;
        snowPositions[i*3+2] = -7.3-Math.random()*2;
    }

    const snowGeometry=new THREE.BufferGeometry();

    snowGeometry.setAttribute(
        'position',
        new THREE.BufferAttribute(snowPositions,3)
    );

    const snow=new THREE.Points(
        snowGeometry,
        new THREE.PointsMaterial({
            color:0xe6f0ff,
            size:0.035,
            transparent:true,
            opacity:0.85
        })
    );

    scene.add(snow);

    function update(dt) {
        for(let i=0;i<450;i++) {
            snowPositions[i*3+1] -= dt*0.45;
            snowPositions[i*3] += dt*0.08;

            if(snowPositions[i*3+1]<4)
                snowPositions[i*3+1]=8;

            if(snowPositions[i*3]>4)
                snowPositions[i*3]=-3;
        }

        snowGeometry.attributes.position.needsUpdate=true;
    }

    return {colliders,update};
}
