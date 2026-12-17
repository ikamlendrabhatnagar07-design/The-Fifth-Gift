import { LAYOUT } from './layout-config.js';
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

    // Renovation seating (LAYOUT defines all positions and rotations).
    function placed(cfg, builder) {
        const group=new THREE.Group(); scene.add(group);
        const part=(w,h,d,x,y,z,m)=>{const o=box(w,h,d,x,y,z,m);group.add(o);return o;};
        builder(group,part);
        group.position.set(cfg.x,0,cfg.z);
        group.rotation.y=cfg.yaw||0;
        group.updateMatrixWorld(true);
        colliders.push(new THREE.Box3().setFromObject(group));
        return group;
    }
    function seat(cfg,n) {
        return placed(cfg,(g,p)=>{
            const w=cfg.width,d=cfg.depth;
            p(w,.35,d,0,.42,0,fabric);
            p(w,.85,.24,0,.95,d/2-.12,fabric);
            for(const side of [-1,1]){
                p(.24,.61,d,side*(w/2-.12),.65,0,fabric);
                for(const z of [-d/2+.12,d/2-.12]) p(.12,.25,.12,side*(w/2-.17),.125,z,wood);
            }
            const cw=(w-.51)/n;
            for(let i=0;i<n;i++){
                const x=(i-(n-1)/2)*cw;
                p(cw-.018,.18,d-.29,x,.68,-.05,fabric);
                const pillow=p(Math.min(.42,cw-.035),.42,.16,x,1.01,d/2-.28,cream);
                pillow.rotation.z=(i-(n-1)/2)*.10;
            }
        });
    }
    seat(LAYOUT.sofa,3);
    seat(LAYOUT.chair,1);

    const t=LAYOUT.table;
    box(t.width,.13,t.depth,t.x,t.height,t.z,wood,true);
    for(const x of [-t.width/2+.18,t.width/2-.18])
        for(const z of [-t.depth/2+.12,t.depth/2-.12])
            box(.12,.6,.12,t.x+x,.3,t.z+z,wood);

    // Original rug markers let materials.js install the woven surface.
    const r=LAYOUT.rug;
    box(r.width,.025,r.depth,r.x,.018,r.z,mat(0x743f36));
    box(r.width-.4,.028,r.depth-.4,r.x,.02,r.z,mat(0x9d7454));

    // Wooden rocker with curved runners, spindle back and padded seat.

    placed({ ...LAYOUT.readingLamp,yaw:0 },(g,p)=>{
        p(.46,.10,.46,0,.05,0,wood);
        const stem=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,1.10,12),gold);
        stem.position.y=.65;g.add(stem);
        const shade=new THREE.Mesh(new THREE.CylinderGeometry(.17,.30,.30,24),
            new THREE.MeshStandardMaterial({color:0xe4c8a1,emissive:0xe2a763,emissiveIntensity:.5,roughness:1}));
        shade.position.y=1.35;g.add(shade);
    });
    const readGlow=new THREE.PointLight(0xffc991,9,4.5,2);
    readGlow.position.set(LAYOUT.readingLamp.x,1.35,LAYOUT.readingLamp.z);
    scene.add(readGlow);

    placed({...LAYOUT.console,yaw:Math.PI/2},(g,p)=>{
        const c=LAYOUT.console;
        p(c.width,.09,c.depth,0,.78,0,wood);
        for(const x of [-.72,.72])for(const z of [-.13,.13])p(.07,.72,.07,x,.36,z,wood);
        p(c.width-.12,.13,c.depth-.07,0,.65,0,wood);
    });

    // Christmas tree
    const tx=LAYOUT.tree.x, tz=LAYOUT.tree.z;

    mesh(
        new THREE.CylinderGeometry(0.15,0.22,0.8,12),
        wood,tx,0.4,tz
    );

    for(let i=0;i<5;i++) {
        mesh(
            new THREE.ConeGeometry(
                0.87-i*0.13,1.06,32
            ),
            green,tx,0.78+i*0.42,tz
        );
    }

    const ornaments = [
        mat(0xb32135,0.25),
        gold,
        mat(0xe1d9cc,0.25)
    ];

    for(let i=0;i<48;i++) {
        const y=0.55+Math.random()*2.1;
        const r=0.83*(1-(y-0.55)/2.6);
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
        const y=0.52+i/65*2.2;
        const a=i*0.62;
        const r=0.86*(1-(y-0.52)/2.6);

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

    // Five Christmas gifts spread across the front of the tree.
    colliders.push(new THREE.Box3(
        new THREE.Vector3(tx-.72,0,tz-.72),
        new THREE.Vector3(tx+.72,2.8,tz+.72)
    ));
    for(let i=0;i<5;i++){
        const a=-1.28+i*.64;
        const x=tx+Math.sin(a)*.86;
        const z=tz+Math.cos(a)*.94;
        const h=.23+(i%3)*.065;
        const gift = box(.35,h,.36,x,h/2,z,i===4 ? mat(0x641b35) : ornaments[i%3],true);
        if(i===4){
            gift.name = 'FifthGift';
            gift.userData.storyItem = 'fifth-gift';
        }
        box(.055,h+.01,.37,x,h/2,z,gold);
        box(.36,h+.012,.055,x,h/2,z,gold);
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

