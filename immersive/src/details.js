import * as THREE from 'three';

export function addDetails(scene) {
    const colliders = [];

    const mat = (color, roughness = 0.8) =>
        new THREE.MeshStandardMaterial({ color, roughness });

    const wood = mat(0x493022);
    const fabric = mat(0x612b35);
    const green = mat(0x173e29);
    const gold = mat(0xc7a04d, 0.35);
    const cream = mat(0xd8c4a1);
    const black = mat(0x171311);

    function mesh(geometry, material, x, y, z) {
        const m = new THREE.Mesh(geometry, material);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        scene.add(m);
        return m;
    }

    function box(w,h,d,x,y,z,m,solid=false) {
        const obj = mesh(
            new THREE.BoxGeometry(w,h,d),m,x,y,z
        );
        if (solid) {
            obj.updateMatrixWorld(true);
            colliders.push(
                new THREE.Box3().setFromObject(obj)
            );
        }
        return obj;
    }

    // Fireplace interior
    box(1.8,1.65,0.12,0,1.05,-6.65,black);

    // Burning logs
    for (let i=0;i<5;i++) {
        const log = mesh(
            new THREE.CylinderGeometry(0.09,0.12,1.1,12),
            wood,
            (i-2)*0.16,0.36+i%2*0.09,-6
        );
        log.rotation.z = Math.PI/2;
        log.rotation.y = i*0.6;
    }

    // Procedural flame particles
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createRadialGradient(
        64,64,0,64,64,64
    );
    gradient.addColorStop(0,'rgba(255,255,200,1)');
    gradient.addColorStop(0.25,'rgba(255,190,40,0.95)');
    gradient.addColorStop(0.55,'rgba(255,65,0,0.5)');
    gradient.addColorStop(1,'rgba(255,0,0,0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,128,128);

    const fireTexture = new THREE.CanvasTexture(canvas);
    const flames = [];

    for(let i=0;i<85;i++) {
        const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map:fireTexture,
                transparent:true,
                depthWrite:false,
                blending:THREE.AdditiveBlending
            })
        );

        scene.add(sprite);

        flames.push({
            sprite,
            phase:Math.random(),
            x:(Math.random()-0.5)*1.2,
            z:-6+(Math.random()-0.5)*0.35,
            speed:0.5+Math.random()
        });
    }

    // Large burgundy sofa
    box(3.2,0.35,1.15,-3,0.42,-2,fabric,true);
    box(3.2,0.85,0.25,-3,0.95,-2.48,fabric);
    box(0.3,0.65,1.15,-4.55,0.65,-2,fabric);
    box(0.3,0.65,1.15,-1.45,0.65,-2,fabric);

    for(let i=0;i<3;i++) {
        box(0.92,0.18,0.85,-4+i,0.68,-1.98,fabric);
        const pillow=box(
            0.48,0.48,0.18,-4+i,1.03,-2.27,cream
        );
        pillow.rotation.z=(i-1)*0.16;
    }

    // Second sofa facing the coffee table
    box(1.1,0.4,2.8,2.7,0.42,0.5,fabric,true);
    box(0.25,0.85,2.8,3.18,0.95,0.5,fabric,true);

    // Armrests
    box(1.1,0.65,0.25,2.7,0.65,-0.8,fabric);
    box(1.1,0.65,0.25,2.7,0.65,1.8,fabric);

    // Seat cushions
    for(let i=0;i<3;i++) {
        box(0.85,0.18,0.78,
            2.6,0.7,-0.3+i*0.8,fabric);

        const pillow = box(
            0.18,0.48,0.48,
            2.98,1.02,-0.3+i*0.8,cream
        );

        pillow.rotation.x = (i-1)*0.12;
    }

    // Coffee table
    box(2.4,0.13,1.25,0,0.65,0,wood,true);

    for(const x of [-1,1]) {
        for(const z of [-0.48,0.48]) {
            box(0.13,0.6,0.13,x,0.3,z,wood);
        }
    }

    // Carpet
    box(5.5,0.025,4.2,0,0.018,0,mat(0x743f36));
    box(5.1,0.028,3.8,0,0.02,0,mat(0x9d7454));

    // Christmas tree
    const tx=-4.2, tz=-4.9;

    mesh(
        new THREE.CylinderGeometry(0.15,0.22,0.8,12),
        wood,tx,0.4,tz
    );

    for(let i=0;i<5;i++) {
        mesh(
            new THREE.ConeGeometry(
                1.15-i*0.18,1.25,32
            ),
            green,tx,0.9+i*0.47,tz
        );
    }

    const ornaments = [
        mat(0xb32135,0.25),
        gold,
        mat(0xe1d9cc,0.25)
    ];

    for(let i=0;i<48;i++) {
        const y=0.65+Math.random()*2.4;
        const r=1.05*(1-(y-0.65)/3);
        const a=Math.random()*Math.PI*2;

        mesh(
            new THREE.SphereGeometry(0.075,12,12),
            ornaments[i%3],
            tx+Math.cos(a)*r,
            y,
            tz+Math.sin(a)*r
        );
    }

    const bulbs=[];

    for(let i=0;i<65;i++) {
        const y=0.6+i/65*2.5;
        const a=i*0.62;
        const r=1.1*(1-(y-0.6)/3);

        const material=new THREE.MeshStandardMaterial({
            color:0xffcf85,
            emissive:0xffb64a,
            emissiveIntensity:2
        });

        mesh(
            new THREE.SphereGeometry(0.035,8,8),
            material,
            tx+Math.cos(a)*r,y,tz+Math.sin(a)*r
        );

        bulbs.push(material);
    }

    // Five Christmas gifts
    for(let i=0;i<5;i++) {
        const x=-5.1+i*0.44;
        const z=-3.8+(i%2)*0.38;
        const h=0.24+(i%3)*0.08;

        box(0.39,h,0.42,x,h/2,z,
            ornaments[i%3],true);

        box(0.065,h+0.01,0.43,x,h/2,z,gold);
        box(0.40,h+0.012,0.065,x,h/2,z,gold);
    }

    // Bookshelf
    box(1.8,2.5,0.18,3.9,1.25,-6.65,wood,true);

    for(let i=0;i<5;i++) {
        const y=0.2+i*0.5;
        box(1.8,0.08,0.5,3.9,y,-6.4,wood);

        for(let j=0;j<8;j++) {
            const h=0.22+Math.random()*0.16;
            const book = box(
                0.15,h,0.29,
                3.18+j*0.19,y+h/2+0.04,-6.4,
                ornaments[j%3]
            );

            book.userData.libraryBook = i*8+j;
        }
    }

    function update(dt,time) {
        for(const f of flames) {
            f.phase=(f.phase+dt*f.speed)%1;
            const p=f.phase;

            f.sprite.position.set(
                f.x*(1-p*0.5)+Math.sin(time*0.004+p*8)*0.07,
                0.38+p*1.25,
                f.z
            );

            f.sprite.scale.set(
                0.35*(1-p)+0.05,
                0.65*(1-p)+0.1,
                1
            );

            f.sprite.material.opacity=1-p;
        }

        bulbs.forEach((b,i)=>{
            b.emissiveIntensity =
                1.5+Math.sin(time*0.002+i)*0.7;
        });
    }

    return {colliders,update};
}
