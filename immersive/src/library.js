import * as THREE from 'three';

export function buildLibrary(scene) {
    const colliders = [];
    const existing = new Set(scene.children);

    const wood = new THREE.MeshStandardMaterial({
        color: 0x50301d, roughness: 0.75
    });

    const green = new THREE.MeshStandardMaterial({
        color: 0x23452b, roughness: 1
    });

    const red = new THREE.MeshStandardMaterial({
        color: 0x8e192c, roughness: 0.8
    });

    function box(w,h,d,x,y,z,mat,solid=false) {
        const m = new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),mat
        );
        m.position.set(x,y,z);
        m.castShadow=true;
        m.receiveShadow=true;
        scene.add(m);

        if(solid) {
            m.updateMatrixWorld(true);
            colliders.push(
                new THREE.Box3().setFromObject(m)
            );
        }
        return m;
    }

    const titles = [
        'Rebecca',
        'The Silent Patient',
        'Gone Girl',
        'The Secret History',
        'The Shining',
        'Jane Eyre',
        'Wuthering Heights',
        'The Bell Jar',
        'The Book Thief',
        'Little Women',
        'Crime and Punishment',
        'The Picture of Dorian Gray',
        'The Woman in White',
        'Frankenstein',
        'Dracula',
        'The Great Gatsby',
        'The Midnight Library',
        'And Then There Were None',
        'The Murder of Roger Ackroyd',
        'The Girl on the Train',
        'The Kite Runner',
        'The Stranger',
        'The Trial',
        'Pride and Prejudice'
    ];

    const colors = [
        '#652b35','#253e34','#243b56',
        '#80643c','#382a43','#6a482f'
    ];

    function bookMaterial(title,index) {
        const c=document.createElement('canvas');
        c.width=256;
        c.height=1024;

        const ctx=c.getContext('2d');

        ctx.fillStyle=colors[index%colors.length];
        ctx.fillRect(0,0,256,1024);

        ctx.strokeStyle='#c6a66c';
        ctx.lineWidth=5;
        ctx.strokeRect(12,12,232,1000);

        for(const y of [65,100,924,959]) {
            ctx.fillStyle='#c6a66c';
            ctx.fillRect(18,y,220,4);
        }

        ctx.save();
        ctx.translate(128,512);
        ctx.rotate(-Math.PI/2);
        ctx.fillStyle='#fff2d2';
        ctx.font='bold 105px Georgia';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        ctx.fillText(title,0,0,790);
        ctx.restore();

        const texture=new THREE.CanvasTexture(c);
        texture.colorSpace=THREE.SRGBColorSpace;
        texture.anisotropy=8;

        return new THREE.MeshStandardMaterial({
            map:texture,
            emissiveMap:texture,
            emissive:0xffffff,
            emissiveIntensity:0.18,
            roughness:0.85
        });
    }

    const spines=titles.map(bookMaterial);

    // Library against the empty rear wall
    const left=-2.05;
    const right=2.05;
    const width=right-left;
    const center=(left+right)/2;
    const z=6.55;

    box(width,3.5,0.12,
        center,1.75,6.78,wood);

    // Structural collision boundary
    box(width,3.5,0.5,
        center,1.75,z,
        new THREE.MeshBasicMaterial({
            visible:false
        }),true);

    for(let section=0;section<=4;section++) {
        box(0.13,3.5,0.55,
            left+section*width/4,
            1.75,z,wood);
    }

    for(let row=0;row<=6;row++) {
        box(width,0.09,0.55,
            center,0.12+row*0.55,z,wood);
    }

    let index=0;

    for(let row=0;row<6;row++) {
        for(let section=0;section<4;section++) {
            let x=left+section*width/4+0.16;

            while(x<left+(section+1)*width/4-0.19) {
                const w=0.09+Math.random()*0.065;
                const h=0.30+Math.random()*0.16;
                const spine=spines[index%spines.length];

                const book=new THREE.Mesh(
                    new THREE.BoxGeometry(w,h,0.30),
                    [wood,wood,wood,wood,wood,spine]
                );

                book.position.set(
                    x+w/2,
                    0.17+row*0.55+h/2,
                    6.36
                );

                book.castShadow=true;
                book.receiveShadow=true;
                scene.add(book);

                x+=w+0.025;
                index++;
            }
        }
    }

    // Decorative crown moulding
    box(width+0.2,0.18,0.68,
        center,3.55,z,wood);

    // Christmas garland above shelves
    const bulbs=[];

    for(let i=0;i<100;i++) {
        const x=left+i*width/99;
        const y=3.55-Math.abs(
            Math.sin(i/99*Math.PI*5)
        )*0.26;

        const leaves=new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.12,1),
            green
        );

        leaves.position.set(x,y,6.12);
        scene.add(leaves);

        if(i%5===0) {
            const mat=new THREE.MeshStandardMaterial({
                color:0xffd498,
                emissive:0xffb84d,
                emissiveIntensity:2
            });

            const bulb=new THREE.Mesh(
                new THREE.SphereGeometry(0.035,8,8),
                mat
            );

            bulb.position.set(x,y-0.05,6.01);
            scene.add(bulb);
            bulbs.push(mat);
        }

        if(i%12===0) {
            const ornament=new THREE.Mesh(
                new THREE.SphereGeometry(0.075,12,12),
                red
            );
            ornament.position.set(x,y-0.1,6.04);
            scene.add(ornament);
        }
    }

    // Relocate library
    const group = new THREE.Group();
    const objects = scene.children.filter(
        obj => !existing.has(obj)
    );

    for(const obj of objects) group.add(obj);

    group.rotation.y = Math.PI/2;
    group.position.set(-1.05,0,-4.35);
    scene.add(group);
    group.updateMatrixWorld(true);

    const transform = group.matrixWorld;
    for(const collider of colliders) {
        collider.applyMatrix4(transform);
    }

    // Christmas wreath
    const wreath=new THREE.Mesh(
        new THREE.TorusGeometry(0.43,0.12,10,48),
        green
    );

    wreath.position.set(-5.78,2.65,-3.1);
    wreath.rotation.y=Math.PI/2;
    scene.add(wreath);

    for(let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        const berry=new THREE.Mesh(
            new THREE.SphereGeometry(0.055,10,10),
            red
        );

        berry.position.set(
            -5.62,
            2.65+Math.cos(a)*0.43,
            -3.1+Math.sin(a)*0.43
        );

        scene.add(berry);
    }

    function update(time) {
        bulbs.forEach((b,i)=>{
            b.emissiveIntensity=
                2+Math.sin(time*0.0015+i)*0.5;
        });
    }

    return {colliders,update,spines};
}
